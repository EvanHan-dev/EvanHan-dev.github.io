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

## 동시에 실행되는 작업을 다루는 법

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
