---
title: "WPF & MVVM"
description: "바인딩, ViewModel, Dispatcher와 상태 관리"
---
## WPF와 MVVM의 역할

WPF는 XAML로 화면을 구성하고 데이터 바인딩으로 표시 상태를 연결하는 Windows UI 프레임워크입니다. MVVM은 화면과 상태 및 사용자 명령을 분리하는 설계 패턴입니다.

| 영역 | 책임 |
|---|---|
| View | 화면 구성, 스타일, 바인딩 |
| ViewModel | 화면에 표시할 상태와 명령 |
| Model / Service | 데이터 처리, 통신, 업무 규칙 |

```text
View ⇄ Binding / Command ⇄ ViewModel → Service → Device / API
                                  ← 상태 스냅샷 ←
```

ViewModel이 장비 프로토콜을 직접 해석하거나 View가 DB를 직접 호출하면 화면의 변경이 통신 코드까지 영향을 줍니다.

## 바인딩과 변경 알림

Binding은 DataContext의 속성과 UI 속성을 연결합니다. OneWay는 상태 표시, TwoWay는 입력 값의 양방향 변경에 적합합니다. 변경 알림에는 INotifyPropertyChanged가 사용되고, 컬렉션 추가·삭제 알림에는 ObservableCollection을 사용할 수 있습니다.

ObservableCollection은 스레드 안전한 컬렉션이 아니며, 항목 자체의 속성 변경에는 별도의 속성 변경 알림이 필요합니다.

## 실무 예제: 상태 스냅샷을 표시하는 ViewModel

.NET 8 WPF, CommunityToolkit.Mvvm, Microsoft.Extensions.Logging.Abstractions를 사용하는 예제입니다. DataContext는 DI 또는 View 구성 단계에서 전달합니다.

```csharp
using System.Windows.Threading;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Microsoft.Extensions.Logging;

public sealed record DeviceSnapshot(string State, DateTimeOffset UpdatedAt);

public interface IDeviceMonitor
{
    Task<DeviceSnapshot> ReadAsync(CancellationToken token);
}

public partial class MonitorViewModel(
    IDeviceMonitor monitor,
    Dispatcher dispatcher,
    ILogger<MonitorViewModel> logger) : ObservableObject
{
    [ObservableProperty]
    private string state = "Unknown";

    [ObservableProperty]
    private DateTimeOffset? updatedAt;

    [RelayCommand]
    private async Task RefreshAsync(CancellationToken token)
    {
        try
        {
            var snapshot = await monitor.ReadAsync(token);
            await dispatcher.InvokeAsync(() =>
            {
                State = snapshot.State;
                UpdatedAt = snapshot.UpdatedAt;
            }, DispatcherPriority.DataBind, token);
        }
        catch (OperationCanceledException) when (token.IsCancellationRequested)
        {
            logger.LogDebug("Refresh canceled");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Refresh failed");
            await dispatcher.InvokeAsync(() => State = "Unavailable");
        }
    }
}
```

```xml
<StackPanel>
    <TextBlock Text="{Binding State}" />
    <TextBlock Text="{Binding UpdatedAt}" />
    <Button Content="Refresh" Command="{Binding RefreshCommand}" />
</StackPanel>
```

생성된 비동기 명령은 기본적으로 중복 실행을 제한합니다. Dispatcher는 UI 접근 경계를 명시하며, 서비스 내부는 UI에 의존하지 않아야 합니다. 화면 종료 시에는 해당 ViewModel의 실행 중인 명령을 취소하고 구독을 해제하는 수명 관리가 별도로 필요합니다.

## UI 스레드와 작업 스레드

UI 요소는 생성된 Dispatcher 스레드에 소속됩니다. 작업 스레드에서 UI 요소를 직접 수정하지 않고 Dispatcher.InvokeAsync로 전달합니다. 상태 갱신이 너무 잦으면 Dispatcher 큐가 쌓이므로 최신 스냅샷을 일정 간격으로 표시하는 전략을 고려합니다.

장비 상태가 갱신되었다고 해서 모든 이벤트를 화면에 그려야 하는 것은 아닙니다. 이벤트 기록과 UI 렌더링의 주기는 서로 다른 요구사항입니다.

## 장애 사례와 대응

| 증상 | 개선 방향 |
|---|---|
| 다른 스레드에서 컬렉션 수정 예외 | UI 컬렉션 갱신을 Dispatcher로 한정 |
| Collection was modified 예외 | 공유 데이터의 일관된 잠금 또는 불변 스냅샷 사용 |
| 메모리 증가 | 이벤트 구독 및 ViewModel 수명 확인 |
| 값은 변경됐지만 표시되지 않음 | DataContext, 바인딩 경로, 속성 변경 알림 확인 |
| 화면이 과거 값을 표시 | 스냅샷 시각, 연결 상태 및 데이터 신선도 표시 |

## 검증 및 연습 문제

가짜 IDeviceMonitor를 등록하여 정상 응답, 예외, 지연, 취소를 각각 테스트합니다. UI 통합 테스트에서는 Dispatcher가 살아 있는 동안 명령을 실행하고 실제 바인딩 값이 바뀌는지 확인합니다.

연습: 연결 상태와 마지막 정상 수신 시각을 표시하는 ViewModel을 설계해 보세요. 통신이 끊겼을 때 이전 값을 지우는 것과 오래된 값임을 표시하는 것의 장단점도 비교해 보세요.

## 관련 문서

- [C# 비동기 프로그래밍](/portal/docs/csharp/)
- [System Architecture: 계층 분리](/portal/docs/architecture/)

## WPF Engineering 학습 순서

- [XAML — 화면 구조와 동작 분리](/portal/docs/wpf-xaml/) — 레이아웃과 화면 구성
- [Data Binding — 값의 전달](/portal/docs/wpf-binding/) — DataContext, BindingMode, 변경 알림
- [MVVM — 화면과 업무 책임](/portal/docs/wpf-mvvm/) — ViewModel, Service, 의존성 주입
- [Command — 실행 조건 관리](/portal/docs/wpf-command/) — ICommand, 비동기 명령과 취소
- [ObservableCollection — 화면 목록 갱신](/portal/docs/wpf-collections/) — 변경 알림, 스냅샷 및 대량 갱신
- [Messenger — 화면 사이의 메시지](/portal/docs/wpf-messenger/) — WeakReferenceMessenger와 구독 수명
- [Dispatcher — UI 스레드 경계](/portal/docs/wpf-dispatcher/) — 작업 스레드, 순서 및 갱신 빈도
- [Resource & Style — 공통 UI 디자인](/portal/docs/wpf-resources/) — 리소스 사전과 테마
- [Custom Control — UI 재사용](/portal/docs/wpf-controls/) — UserControl, 의존성 속성 및 템플릿

[Binding Explorer](/portal/tools/#binding)에서 바인딩 방향과 변경 알림의 차이를 실습할 수 있습니다.
