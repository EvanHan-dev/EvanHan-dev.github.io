---
title: "멀티스레드 — 공유 상태와 실행 흐름을 관리하기"
description: "경쟁 상태, lock, SemaphoreSlim과 UI 스레드 분리를 실제 개발 문제에 연결합니다."
---
## 이 내용을 공부하는 이유

장비 통신, 상태 모니터링, 화면 표시와 로그 저장은 서로 다른 주기로 동작할 수 있습니다. 각 기능을 별도의 작업으로 실행하면 화면이 멈추는 문제를 줄일 수 있지만, 동일한 데이터에 여러 작업이 접근할 때는 또 다른 문제가 발생합니다.

멀티스레드를 공부하면서 중요하게 보고 싶은 부분은 스레드의 개수를 늘리는 것이 아니라, 어떤 객체가 상태를 소유하고 어떤 시점에 데이터를 변경할 수 있는지 판단하는 것입니다.

## 무엇을 배울 수 있을까?

| 개념 | 적용할 상황 |
|---|---|
| Thread | 별도 실행 스레드가 필요한 경우 |
| Task | 비동기 작업의 완료, 결과, 예외를 관리할 때 |
| lock | 짧은 동기 구간에서 공유 상태를 보호할 때 |
| SemaphoreSlim | 비동기 작업의 동시 실행 수를 제한할 때 |
| CancellationToken | 작업 종료 요청을 전달할 때 |
| Dispatcher | WPF의 UI 스레드에서 화면을 갱신할 때 |

Task가 반드시 별도 스레드를 생성하는 것은 아닙니다. 비동기 I/O와 CPU 연산의 병렬 실행을 구분해야 적절한 실행 방식을 선택할 수 있습니다.

## 실무 적용: 컬렉션 변경 중 조회 문제

통신 서비스에서 장비 목록을 변경하는 동안 UI가 목록을 순회하는 상황을 가정해 보겠습니다. 이때 공유 컬렉션이 변경되면 열거 과정에서 예외가 발생하거나 일관되지 않은 데이터를 읽을 수 있습니다.

아래 코드는 .NET 8 학습용 상태 저장소입니다. 외부에 공유 컬렉션을 그대로 반환하지 않고 동일한 잠금 안에서 조회용 스냅샷을 생성합니다.

```csharp
public sealed record DeviceSnapshot(string Id, string State);

public sealed class DeviceStateStore
{
    private readonly object _gate = new();
    private readonly Dictionary<string, DeviceSnapshot> _states = new();

    public void Update(DeviceSnapshot snapshot)
    {
        lock (_gate)
        {
            _states[snapshot.Id] = snapshot;
        }
    }

    public DeviceSnapshot[] ReadSnapshot()
    {
        lock (_gate)
        {
            return _states.Values.ToArray();
        }
    }
}
```

Update와 ReadSnapshot은 같은 잠금을 사용합니다. 반환된 배열은 원본 Dictionary와 분리되어 있으며, 항목도 변경 가능한 내부 객체를 포함하지 않는 레코드입니다. UI는 이 스냅샷을 받아 Dispatcher에서 화면 상태를 변경할 수 있습니다.

단순히 ToList를 추가하는 것만으로는 문제가 해결되지 않습니다. ToList 자체도 원본을 열거하기 때문에 모든 읽기와 쓰기에 일관된 동기화 정책이 필요합니다.

[LINQ 실행 예제](/portal/docs/csharp-linq/#tolist와-항목-참조의-범위)에서는 목록 복사와 항목 참조 공유를 구분하고, [관련 Blog](/blog/linq-deferred-execution/)에서는 쿼리와 결과를 전달할 때의 선택 기준을 설명합니다. 새 목록을 만드는 것과 원본을 안전하게 읽는 것은 별도의 책임입니다.

## 비동기 작업의 중복 실행을 방지하기

동일한 장치에 대한 조회가 동시에 실행되면 응답의 순서가 바뀌거나 프로토콜 처리에 문제가 생길 수 있습니다. 가상 서비스에서 한 번에 하나의 조회만 실행하도록 제한하는 예시입니다.

```csharp
public interface IStatusReader
{
    Task<string> ReadAsync(CancellationToken token);
}

public sealed class SerializedReader(
    IStatusReader reader) : IDisposable
{
    private readonly SemaphoreSlim _gate = new(1, 1);

    public async Task<string> ReadAsync(CancellationToken token)
    {
        await _gate.WaitAsync(token);
        try
        {
            return await reader.ReadAsync(token);
        }
        finally
        {
            _gate.Release();
        }
    }

    public void Dispose() => _gate.Dispose();
}
```

WaitAsync가 취소된 경우에는 잠금을 획득하지 않았으므로 Release하지 않습니다. Dispose는 새 작업의 접수를 중단하고 진행 중인 호출이 모두 종료된 이후에 실행해야 합니다. 실제 사용 시 호출 경계에서 통신 예외, 취소, 대기 시간을 기록하도록 구성합니다.

## 어디에 적용할 수 있을까?

상태 모니터링, TCP 요청의 직렬화, 로그 큐, UI 갱신 주기 제어, 주기 작업 종료 처리에 적용할 수 있습니다. 처리량이 높은 서비스에서는 제한된 크기의 Channel과 단일 소비자 구조도 고려할 수 있습니다.

잠금 안에서 외부 I/O를 호출하거나 서로 다른 순서로 여러 잠금을 획득하는 방식은 피하고, 스레드 간 상태 전달 자체를 단순하게 만드는 것이 좋겠습니다.

## 직접 확인해 볼 내용

1. 여러 작업에서 Update와 ReadSnapshot을 반복 호출하여 예외 없이 상태를 조회하는지 확인합니다.
2. 가상의 조회 서비스에서 동시 호출 개수가 1을 초과하지 않는지 측정합니다.
3. 대기 중 취소, 실행 중 예외, 종료 요청을 각각 재현해 자원이 정상적으로 해제되는지 확인합니다.

## 관련 학습

이 문서의 `SemaphoreSlim.WaitAsync()`는 잠금 획득 대기 API이며 `Task.WaitAsync()`와는 구분합니다. 잠금 대기나 결과 대기를 취소하는 것과 실행 중인 작업에 토큰을 전달하는 책임은 다릅니다. [대기 종료와 작업 취소](/portal/docs/csharp/#waitasync의-대기-종료와-작업-취소)에서 실행 예제로 확인하고, [관련 Blog](/blog/task-waitasync-timeout/)에서 작업 소유권에 따른 선택 기준을 읽을 수 있습니다.

[비동기 프로그래밍](/portal/docs/csharp/) · [컬렉션과 LINQ](/portal/docs/csharp-linq/) · [WPF & MVVM](/portal/docs/wpf/) · [의존성 주입](/portal/docs/design-di/)
