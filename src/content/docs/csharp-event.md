---
title: "Event — 상태 변화를 필요한 곳으로 전달하기"
description: "발행자와 구독자를 분리하고 구독 수명과 스레드 경계를 관리합니다."
---
## 이 내용을 공부하는 이유

통신 서비스에서 장비 상태가 변경될 때 화면, 로그 서비스, 알람 관리 기능이 각각 그 변화를 알아야 하는 상황이 있습니다. 통신 서비스에서 화면과 로그 클래스를 직접 호출하도록 구현하면 기능을 추가할 때 통신 코드까지 계속 수정하게 됩니다.

Event를 활용하면 상태가 변경되었다는 사실을 전달하고, 필요한 클래스에서 해당 상태를 처리하도록 책임을 분리할 수 있습니다.

## 이 문서에서 배울 내용

- Delegate와 Event가 어떤 관계인지
- 발행자와 구독자의 역할
- 구독 해제가 필요한 이유와 UI 스레드 처리 방법

## 실무 적용: 상태 변경 알림

가상의 상태 서비스에서 수신 상태를 전달하는 예제입니다. 실제 장비 명령을 수행하지 않습니다.

```csharp
public sealed class StateChangedEventArgs(string status) : EventArgs
{
    public string Status { get; } = status;
}

public sealed class StatusPublisher
{
    public event EventHandler<StateChangedEventArgs>? Changed;

    public void Observe(string status)
    {
        Changed?.Invoke(this, new StateChangedEventArgs(status));
    }
}

public sealed class StatusObserver : IDisposable
{
    private readonly StatusPublisher _publisher;

    public StatusObserver(StatusPublisher publisher)
    {
        _publisher = publisher;
        _publisher.Changed += OnChanged;
    }

    private void OnChanged(object? sender, StateChangedEventArgs e)
    {
        Console.WriteLine(e.Status);
    }

    public void Dispose()
    {
        _publisher.Changed -= OnChanged;
    }
}
```

```csharp
var publisher = new StatusPublisher();

using (var observer = new StatusObserver(publisher))
{
    publisher.Observe("Idle");
    publisher.Observe("Busy");
}

publisher.Observe("Unknown"); // 구독 해제 후에는 출력되지 않음
```

발행자는 구독자가 몇 명인지 또는 어떤 화면인지 알지 못합니다. 수명이 짧은 구독자가 더 오래 살아 있는 발행자를 구독하면 해제하지 않은 이벤트 참조 때문에 객체가 계속 유지될 수 있습니다.

## 어디에 적용할 수 있을까?

- 통신 연결 상태와 데이터 수신 상태를 UI에 전달하는 경우
- 작업 완료 또는 알람 발생을 별도 서비스에서 관찰하는 경우
- 화면 갱신과 로그 처리를 분리하는 경우

Event는 기본적으로 동기 호출이며 발행 스레드에서 핸들러가 실행됩니다. 구독자 하나에서 예외가 발생하면 뒤의 구독자 호출까지 영향을 받을 수 있습니다. 실제 서비스에서는 구독자 예외 처리 정책과 처리 지연에 대한 책임을 정해야 합니다.

WPF에서는 Dispatcher를 통해 화면 상태를 갱신하고, 고빈도 이벤트는 필요한 경우 큐 또는 최신 스냅샷으로 제한합니다. 메시지 버스가 필요하다면 CommunityToolkit.Mvvm의 Messenger도 고려할 수 있지만 단순한 일대다 알림에는 Event로 충분할 수 있습니다.

## 직접 확인해 볼 내용

구독자를 두 개 등록하여 각각 호출되는지 확인하고, 하나를 해제한 뒤 다시 상태를 전달해 보겠습니다. 작업 스레드에서 발생한 이벤트의 실행 스레드도 확인해 보시면 UI 갱신 오류가 왜 발생하는지 이해하는 데 도움이 됩니다.

## 관련 학습

[Delegate](/portal/docs/csharp-delegate/) · [WPF & MVVM](/portal/docs/wpf/) · [비동기 프로그래밍](/portal/docs/csharp/)
