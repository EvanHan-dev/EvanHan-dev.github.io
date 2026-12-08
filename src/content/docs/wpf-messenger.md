---
title: "Messenger — 화면 사이의 의존성을 줄이는 메시지"
description: "WeakReferenceMessenger, 메시지 계약, 구독 수명과 UI 실행 경계를 학습합니다."
---
## 이 내용을 공부하는 이유

장비 선택 화면에서 선택이 변경될 때 상세 화면도 갱신해야 한다면, 한 ViewModel이 다른 ViewModel을 직접 참조하는 방식부터 생각할 수 있습니다. 그러나 화면 수가 증가할수록 참조 관계가 복잡해질 수 있습니다.

Messenger를 공부하는 목적은 모든 동작을 메시지로 바꾸는 것이 아니라, 직접 참조가 필요하지 않은 알림을 별도의 계약으로 전달하는 방법을 이해하는 데 있습니다.

## 실무 적용: 선택 변경 메시지

.NET 8과 CommunityToolkit.Mvvm 기반 예제입니다. 동일한 Messenger 인스턴스를 사용하며, 다음 예제는 UI 스레드에서 메시지를 발행하고 수신한다는 계약을 전제로 합니다.

```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Messaging;
using CommunityToolkit.Mvvm.Messaging.Messages;

public sealed class DeviceSelectedMessage(string id)
    : ValueChangedMessage<string>(id)
{
}

public sealed class SelectionPublisher(IMessenger messenger)
{
    public void Select(string id)
    {
        messenger.Send(new DeviceSelectedMessage(id));
    }
}

public partial class DetailViewModel :
    ObservableRecipient,
    IRecipient<DeviceSelectedMessage>
{
    public DetailViewModel(IMessenger messenger)
        : base(messenger)
    {
    }

    [ObservableProperty]
    private string selectedId = "";

    public void Receive(DeviceSelectedMessage message)
    {
        SelectedId = message.Value;
    }
}
```

구성 단계에서 IMessenger 구현으로 WeakReferenceMessenger.Default 또는 독립 인스턴스를 주입할 수 있습니다. ObservableRecipient의 IsActive를 true로 설정하면 기본 활성화 동작이 IRecipient 등록을 수행하고, false로 바꾸면 등록을 해제합니다. 화면 수명에 맞춰 활성 상태를 관리합니다.

## 어디에 적용할 수 있을까?

장비 선택 변경, 화면 새로고침 알림, 로그인 상태 변경처럼 여러 화면에 전달되는 알림에 활용할 수 있습니다. 반면 반드시 응답을 받아야 하는 저장·조회·제어 업무는 명시적인 서비스 호출이 더 이해하기 쉬운 경우가 많습니다.

Messenger는 UI Dispatcher로 자동 전환하지 않습니다. 백그라운드에서 발행할 수 있는 메시지는 수신부에서 UI 접근 경계를 마련합니다. 약한 참조를 사용한다고 해서 불필요한 메시지 수신이나 화면 수명 문제가 모두 해결되는 것은 아닙니다.

## 직접 확인해 볼 내용

독립 WeakReferenceMessenger 인스턴스를 이용해 활성화 전, 활성화 후, 비활성화 후의 메시지 전달을 비교합니다. 여러 수신자가 있을 때 예상하지 못한 부수 효과가 생기지 않는지도 확인합니다.

## 관련 학습

[Event](/portal/docs/csharp-event/) · [MVVM](/portal/docs/wpf-mvvm/) · [Dispatcher](/portal/docs/wpf-dispatcher/)
