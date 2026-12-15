---
title: "C# & .NET"
description: "Task, async/await, 취소와 비동기 서비스 설계"
---
## 왜 비동기가 필요한가

파일 읽기, 네트워크 요청, 데이터베이스 조회는 CPU 계산보다 외부 응답을 기다리는 시간이 긴 작업입니다. 동기 호출은 기다리는 동안 호출 스레드를 점유하지만, 비동기 API는 작업이 완료되기 전 호출자에게 제어권을 돌려줄 수 있습니다. UI 앱에서는 이 차이가 화면 응답성에 영향을 줍니다.

| 개념 | 의미 | 주의점 |
|---|---|---|
| Task | 진행 중이거나 완료된 작업을 표현 | 반드시 새 스레드를 만들지는 않음 |
| async | 메서드에서 await 사용을 허용 | 그 자체로 병렬 실행을 의미하지 않음 |
| await | 작업 완료 이후 나머지 실행을 이어감 | 호출 컨텍스트에 따라 이어지는 위치가 다름 |
| CancellationToken | 협력적 취소 요청 | 강제로 스레드를 종료하지 않음 |

## 동작 원리: I/O와 CPU 작업

I/O는 가능한 한 제공되는 비동기 API를 사용합니다. CPU 집약적인 계산을 UI 스레드에서 분리할 때는 Task.Run을 고려합니다. 비동기 I/O를 무조건 Task.Run으로 감싸는 것은 불필요한 스레드풀 사용을 늘릴 수 있습니다.

```text
UI 호출 → 비동기 I/O 시작 → UI가 다른 이벤트 처리
                         → I/O 완료 → await 이후 실행
```

비동기 메서드도 첫 번째 미완료 await에 도달하기 전까지는 호출 스레드에서 실행됩니다. await 대상이 이미 완료되었다면 즉시 이어질 수도 있습니다.

## 실무 예제: 취소 가능한 데이터 조회 서비스

다음 예제는 .NET 8 기준의 독립적인 HTTP 조회 서비스입니다. 프로젝트에는 Microsoft.Extensions.Logging.Abstractions가 필요하며 HttpClient와 ILogger는 DI로 전달하는 것을 전제로 합니다. 실제 주소나 인증 정보는 포함하지 않습니다.

```csharp
using System.Net.Http;
using Microsoft.Extensions.Logging;

public interface IStatusClient
{
    Task<string> ReadAsync(CancellationToken cancellationToken);
}

public sealed class StatusClient(
    HttpClient http,
    ILogger<StatusClient> logger) : IStatusClient
{
    public async Task<string> ReadAsync(CancellationToken cancellationToken)
    {
        using var timeout =
            CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(TimeSpan.FromSeconds(3));

        try
        {
            using var response = await http.GetAsync("status", timeout.Token);
            response.EnsureSuccessStatusCode();
            return await response.Content.ReadAsStringAsync(timeout.Token);
        }
        catch (OperationCanceledException)
            when (cancellationToken.IsCancellationRequested)
        {
            logger.LogDebug("Status request canceled by caller");
            throw;
        }
        catch (OperationCanceledException ex)
        {
            logger.LogWarning(ex, "Status request timed out");
            throw new TimeoutException("Status request timed out", ex);
        }
        catch (HttpRequestException ex)
        {
            logger.LogWarning(ex, "Status request failed");
            throw;
        }
    }
}
```

HttpClient에는 BaseAddress를 등록하고 재사용합니다. 위 예제의 취소와 타임아웃은 구분되어 있으며, 외부 호출자가 취소 여부를 결정합니다. 애플리케이션에서는 호출자가 오류를 처리하고 적절한 UI 상태로 변환합니다.

## WaitAsync의 대기 종료와 작업 취소

`Task.WaitAsync()`는 원래 Task가 완료되거나 지정한 제한 시간이 지나거나 대기 토큰이 취소되면 대기를 완료합니다. 원래 작업에 취소 요청을 자동으로 전달하지는 않습니다. 반환된 Task가 항상 별도의 새 인스턴스인 것은 아니므로, 여기서는 인스턴스 동일성보다 원래 작업과 대기의 책임을 구분합니다. [공식 API 문서](https://learn.microsoft.com/en-us/dotnet/api/system.threading.tasks.task.waitasync?view=net-10.0)를 참고합니다.

다음은 [.NET 10 실행 소스](/examples/task_waitasync.cs)의 두 번째 검사에서 발췌한 코드입니다. `Pending()`은 비동기 continuation 옵션을 사용하는 `TaskCompletionSource<int>`를 만들고, `Throws<T>()`와 `Require()`는 예외·조건 검사에 실패하면 프로그램을 실패시키는 도우미입니다. 전체 정의는 소스 파일에 포함되어 있습니다.

```csharp
var completion = Pending();
Task<int> work = completion.Task;
await Throws<TimeoutException>(
    () => work.WaitAsync(TimeSpan.FromMilliseconds(30)));
Require(!work.IsCompleted, "Original work was completed by timeout");
completion.SetResult(42);
Require(await work == 42, "Late result was lost");
```

이 검사는 대기 타임아웃 이후에도 원래 Task가 미완료이며 나중에 결과를 반환할 수 있음을 확인합니다. TaskCompletionSource는 재현을 위해 완료 시점을 직접 제어하는 도구로 사용했으며, 실제 I/O를 대체했다고 주장하는 예제는 아닙니다.

### 세 가지 제어 방식

| 코드 또는 정책 | 제어 대상 | 남는 책임 |
|---|---|---|
| `work.WaitAsync(timeout)` | 결과를 기다리는 시간 | 원래 작업의 결과·예외·자원 관리 |
| `work.WaitAsync(waitToken)` | 해당 대기의 취소 | 원래 작업에는 별도 토큰 전달 필요 |
| 작업 시작 시 `operation.Token` 전달 | 작업이 지원하는 협력적 취소 | 취소 관찰과 실제 종료 확인 |

공유 작업을 여러 호출자가 기다린다면 한 호출자의 대기 취소와 공유 작업 자체의 취소를 분리할 수 있습니다. 호출 하나를 위해 시작한 작업이라면 `CreateLinkedTokenSource(callerToken)`으로 토큰을 연결하고, 실제 작업 API에 연결된 토큰을 전달합니다.

아래는 실행 소스의 협력적 취소 검사입니다. `Task.Delay`가 해당 토큰을 관찰하므로 취소 상태로 완료됩니다.

```csharp
using var operation = new CancellationTokenSource();
Task work = Task.Delay(Timeout.InfiniteTimeSpan, operation.Token);
operation.CancelAfter(TimeSpan.FromMilliseconds(30));
await Throws<OperationCanceledException>(() => work);
Require(operation.IsCancellationRequested && work.IsCanceled,
    "Cooperative work did not observe cancellation");
```

`CancelAfter()`는 일정 시간이 지난 후 취소를 요청합니다. 토큰을 무시하는 작업을 강제로 중단하지는 않습니다. [CancelAfter API](https://learn.microsoft.com/en-us/dotnet/api/system.threading.cancellationtokensource.cancelafter?view=net-10.0)와 [.NET 취소 모델](https://learn.microsoft.com/en-us/dotnet/standard/threading/cancellation-in-managed-threads)을 함께 확인합니다.

### 예외 분류와 자원 수명

대기의 제한 시간이 먼저 지나면 `TimeoutException`을 관찰할 수 있습니다. 대기 토큰 또는 원래 작업이 취소된 경우에는 `OperationCanceledException`을 관찰할 수 있습니다. 예외 타입 하나만으로 취소의 주체나 완료 순서를 단정하지 않고, 작업 상태·소유권·토큰 계약을 함께 확인합니다. 동시에 완료·취소·타임아웃이 경합하는 경우의 우선순위를 이 예제가 보장하지는 않습니다.

대기를 취소한 뒤 원래 Task의 참조를 버리면 늦은 실패를 관찰할 책임도 놓칠 수 있습니다. 실행 소스의 마지막 검사는 대기가 취소된 후 원래 Task에 오류를 설정하고 소유자가 그 Task를 await해서 예외를 관찰합니다. 서비스에서는 작업별 추적 ID와 함께 대기 타임아웃·호출자 취소·실제 실패를 구분해 기록합니다. 인증 정보와 요청 원문은 로그에 무조건 남기지 않습니다.

작업이 쓰는 스트림·연결이나 CancellationTokenSource는 작업이 실제로 끝나는 시점까지의 수명을 고려해야 합니다. 공유 작업의 소유자는 개별 대기 호출보다 긴 수명을 가질 수 있습니다. 취소를 요청한 뒤 종료를 기다리는 정책은 협력적 취소를 전제로 하며, 무한히 대기하지 않는 종료 예산과 미완료 작업의 관찰 정책은 별도로 설계합니다.

### 실행 방법과 확인한 결과

저장소를 내려받은 뒤 .NET 10 SDK에서 실행합니다. 추가 NuGet 패키지는 사용하지 않습니다. 프로젝트가 공개 소스 파일을 직접 컴파일하므로 배포한 코드와 검사 대상이 분리되지 않습니다.

```sh
dotnet run --project examples/task-waitasync/WaitAsyncChecks.csproj --configuration Release
```

소스 파일만 사용하는 경우 `dotnet new console --framework net10.0`으로 만든 별도 프로젝트의 Program.cs를 [공개 소스](/examples/task_waitasync.cs)로 교체하고 `dotnet run`으로 실행할 수 있습니다.

SDK 10.0.401 / Runtime 10.0.12에서 컴파일과 실행을 수행했으며 다음 8개 검사가 통과했습니다. CI에서도 .NET 10으로 같은 소스를 실행합니다.

| 검사 | 확인한 결과 |
|---|---|
| 이미 완료된 작업 | 원래 결과 42 반환 |
| 미완료 작업의 대기 타임아웃 | 원래 Task는 미완료, 나중에 42 반환 |
| 대기 토큰 취소 | 원래 Task는 미완료, 나중에 7 반환 |
| 원래 작업의 예외 | 동일한 예외 객체 관찰 |
| 원래 작업의 취소 | 취소 상태 유지 |
| 작업에 전달한 토큰의 CancelAfter | Task.Delay가 취소 상태로 완료 |
| 연결한 호출자 토큰 취소 | 연결된 토큰과 작업에 취소 전달 |
| 대기 취소 후 늦은 오류 | 소유자가 원래 Task의 오류 관찰 |

30ms는 타이머 입력값이며 정확한 종료 시각이나 성능 수치로 검사하지 않았습니다. 검증은 TaskCompletionSource와 Task.Delay를 사용한 .NET 10 콘솔 코드에 한정합니다. 앞선 .NET 8 HTTP 서비스 예제나 실제 HTTP·장비 I/O, WPF UI, 경합 시 완료 순서는 이번에 실행 검증한 범위가 아닙니다.

개발 중 어떤 정책을 선택할지는 [Task.WaitAsync 타임아웃이 작업을 중단하지 않는 이유](/blog/task-waitasync-timeout/)에서 정리했습니다. [Software fundamentals](/portal/learn/#path-0) 학습 경로에서도 이 문서를 확인할 수 있습니다.

## 독립적인 비동기 작업을 함께 기다리기

서로 독립적인 작업은 Task.WhenAll을 사용할 수 있습니다. 동일 장치의 명령처럼 순서가 중요한 작업에는 임의로 적용하지 않습니다. 제한 없이 병렬 호출하면 외부 서버나 장치의 처리 한도를 넘을 수 있으므로 SemaphoreSlim이나 bounded channel을 고려합니다.

```csharp
var first = clientA.ReadAsync(token);
var second = clientB.ReadAsync(token);
string[] results = await Task.WhenAll(first, second);
```

WhenAll은 하나의 작업이 실패해도 나머지를 자동 취소하지 않습니다. 모든 실패를 관찰해야 한다면 반환된 Task의 Exception도 확인합니다.

## 자주 발생하는 장애

| 현상 | 확인할 부분 |
|---|---|
| 화면 멈춤 | UI 스레드의 .Result, .Wait(), 긴 계산 |
| 프로그램 종료 지연 | 취소 전달 여부, 실행 중 Task 종료 대기 |
| 중복 호출 | 버튼 연타, 주기 작업의 중첩 |
| 예외 누락 | await하지 않은 Task, async void 남용 |
| 과도한 재시도 | 타임아웃 원인, 재시도 간격 및 한도 |

async void는 이벤트 핸들러 등 반환 형식이 정해진 경우로 제한하고, 일반 서비스는 Task를 반환해 예외를 호출자에게 전달합니다.

## 검증 및 연습 문제

- 정상 응답, 지연 응답, HTTP 오류를 각각 가짜 HttpMessageHandler로 재현합니다.
- 외부 취소와 내부 타임아웃이 서로 다른 결과로 처리되는지 확인합니다.
- 요청 중 앱 종료를 시뮬레이션하여 취소와 종료 대기를 검증합니다.

연습: 1초마다 데이터를 조회하는 서비스를 만들 때 이전 조회가 3초 걸리면 어떻게 해야 할까요? 중첩을 허용하지 않는 순차 루프를 구성하고, 취소 및 지연 상태를 기록하는 방식부터 생각해 보세요.

## 관련 문서

- [WPF & MVVM: UI 스레드와 서비스 분리](/portal/docs/wpf/)
- [Network & Protocols: TCP 스트림과 메시지 처리](/portal/docs/network/)
- [System Architecture: 인터페이스와 책임 분리](/portal/docs/architecture/)

## C# 핵심 개념 학습 순서

- [객체지향 — 책임을 나누는 이유](/portal/docs/csharp-oop/) — 클래스의 책임, 캡슐화, 변경 범위와 객체 조합
- [Interface — 구현을 교체할 수 있는 구조](/portal/docs/csharp-interface/) — 장비·API 교체, 생성자 주입, 가상 구현 테스트
- [Generics — 타입에 맞는 공통 구조](/portal/docs/csharp-generics/) — 타입 안전성, 결과 모델 및 타입 제약
- [Delegate — 동작을 전달하는 방법](/portal/docs/csharp-delegate/) — Action, Func, Predicate와 로그 필터링
- [Event — 상태 변화 전달](/portal/docs/csharp-event/) — 이벤트 구독, 수명 관리 및 UI 스레드
- [컬렉션과 LINQ — 데이터 조회](/portal/docs/csharp-linq/) — List, Dictionary, LINQ, 지연 실행 및 스냅샷
