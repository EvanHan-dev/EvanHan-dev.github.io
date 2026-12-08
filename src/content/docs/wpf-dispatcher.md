---
title: "Dispatcher — UI 스레드와 작업 스레드의 경계"
description: "스레드 소유권, 비동기 UI 갱신과 갱신 빈도 제어를 학습합니다."
---
## 이 내용을 공부하는 이유

장비 통신이 정상적으로 이루어져도 UI 스레드에서 오래 걸리는 작업을 수행하면 화면이 멈출 수 있습니다. 반대로 작업 스레드에서 UI 요소나 바인딩 컬렉션을 직접 변경하면 스레드 접근 문제가 생길 수 있습니다.

## 무엇을 배울 수 있을까?

```text
통신 Worker → 불변 상태 스냅샷
                  ↓
             UI Dispatcher
                  ↓
           ViewModel → View
```

Dispatcher는 해당 스레드에서 처리할 작업을 큐에 넣고 실행합니다. Invoke는 호출자가 완료를 기다리는 동기 호출이며, InvokeAsync는 작업을 예약하고 비동기적으로 완료를 기다릴 수 있게 합니다. UI 스레드에서 비동기 작업을 Wait 또는 Result로 기다리면 교착이나 화면 정지가 발생할 수 있습니다.

## 실무 적용: 명시적인 UI 갱신 경계

.NET 8 WPF, CommunityToolkit.Mvvm과 Logging.Abstractions를 사용하는 예제입니다. Dispatcher는 UI 구성 단계에서 실제 화면을 소유한 Dispatcher를 주입합니다.

```csharp
using System.Windows.Threading;
using CommunityToolkit.Mvvm.ComponentModel;
using Microsoft.Extensions.Logging;

public sealed record StatusSnapshot(
    long Sequence, string State);

public partial class MonitorPresenter(
    Dispatcher dispatcher,
    ILogger<MonitorPresenter> logger) : ObservableObject
{
    private long latestSequence = -1;

    [ObservableProperty]
    private string state = "Unknown";

    public async Task PublishAsync(
        StatusSnapshot snapshot,
        CancellationToken token)
    {
        try
        {
            await dispatcher.InvokeAsync(() =>
            {
                if (snapshot.Sequence <= latestSequence)
                    return;

                latestSequence = snapshot.Sequence;
                State = snapshot.State;
            }, DispatcherPriority.DataBind, token);
        }
        catch (OperationCanceledException)
            when (token.IsCancellationRequested)
        {
            logger.LogDebug("UI update canceled");
        }
    }
}
```

Sequence는 동일한 수신 세션 내에서 증가하는 번호라고 가정합니다. 통신 재연결 시 번호가 초기화되는 구조라면 세션 식별자와 함께 관리해야 합니다. Dispatcher를 사용하더라도 수천 건의 갱신을 무조건 큐에 넣으면 화면 지연이 발생할 수 있습니다.

## 어디에 적용할 수 있을까?

연속적인 센서 값이나 장비 위치는 최신 상태를 일정한 표시 주기로 반영하는 방법을 검토합니다. 반면 알람 발생 및 작업 완료 이벤트는 UI 표시와 별개로 필요한 이력을 보존해야 합니다. 화면 수신 주기를 줄이는 것이 업무 이벤트를 버리는 근거가 되지는 않습니다.

## 직접 확인해 볼 내용

가상 서비스가 빠르게 상태를 생성하도록 구성하고 UI 반응성을 확인합니다. 화면 종료 시 갱신을 취소하고, 늦게 도착한 스냅샷으로 화면이 되돌아가지 않는지 확인해 보겠습니다.

## 관련 학습

[ObservableCollection](/portal/docs/wpf-collections/) · [비동기 프로그래밍](/portal/docs/csharp/) · [멀티스레드](/portal/docs/csharp-concurrency/)
