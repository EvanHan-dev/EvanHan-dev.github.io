---
title: "MVVM — 화면과 업무의 책임을 구분하기"
description: "View, ViewModel, Service의 경계와 의존성 주입, 상태 관리 방법을 학습합니다."
---
## 이 내용을 공부하는 이유

화면에서 장비 통신이나 데이터베이스 접근을 직접 처리하면 기능을 변경할 때 영향 범위가 커집니다. 화면을 실행하지 않아도 업무 판단을 검증할 수 있는 구조를 만들기 위해 MVVM을 이해하고 싶습니다.

## 무엇을 배울 수 있을까?

```text
View
  ⇅ Binding / Command
ViewModel
  ↓ interface
Application Service
  ↓ interface
Device / Repository implementation
```

ViewModel은 화면에서 필요한 상태와 명령을 노출하고, 서비스는 업무를 수행합니다. 화면 표시용 상태와 실제 장비 상태를 구별하고, 연결 장애나 데이터 수신 실패를 정상 상태로 표시하지 않습니다.

## 실무 적용: 조회 서비스와 ViewModel

.NET 8, CommunityToolkit.Mvvm 및 Microsoft.Extensions.Logging.Abstractions의 독립 학습 예제입니다. 명령은 UI 스레드에서 시작한다고 가정합니다.

```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Microsoft.Extensions.Logging;

public interface IStatusService
{
    Task<string> ReadAsync(CancellationToken token);
}

public partial class StatusViewModel(
    IStatusService service,
    ILogger<StatusViewModel> logger) : ObservableObject
{
    [ObservableProperty]
    private string status = "Unknown";

    [RelayCommand(IncludeCancelCommand = true)]
    private async Task RefreshAsync(CancellationToken token)
    {
        try
        {
            Status = await service.ReadAsync(token);
        }
        catch (OperationCanceledException)
            when (token.IsCancellationRequested)
        {
            logger.LogDebug("Status refresh canceled");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Status refresh failed");
            Status = "Unavailable";
        }
    }
}
```

DI를 사용하는 경우 View 구성 단계에서 서비스와 ViewModel을 생성하고 DataContext로 전달합니다. 비동기 명령을 UI 스레드에서 시작하고 UI 컨텍스트를 유지하면 await 이후 화면 상태를 갱신할 수 있습니다. 다른 스레드에서 발생한 알림에는 별도의 Dispatcher 경계가 필요합니다.

## 어디에 적용할 수 있을까?

알람 조회, 작업 목록, 설정 화면 등 여러 화면에서 동일한 구조를 사용할 수 있습니다. 업무 서비스에는 WPF 타입이나 ViewModel에 대한 참조를 넣지 않는 것이 좋겠습니다. 코드 비하인드는 화면 포커스나 레이아웃처럼 View에 속하는 동작에 사용할 수 있습니다.

## 직접 확인해 볼 내용

가상 IStatusService를 만들어 정상 응답, 취소 및 예외를 검증합니다. 실제 장비 연결 없이도 상태 변화와 명령의 결과를 확인할 수 있는지 테스트해 보겠습니다. ViewModel을 종료할 때 실행 중인 작업 취소와 이벤트 구독 해제 정책도 함께 검토합니다.

## 관련 학습

[Dependency Injection](/portal/docs/design-di/) · [Command](/portal/docs/wpf-command/) · [Dispatcher](/portal/docs/wpf-dispatcher/)
