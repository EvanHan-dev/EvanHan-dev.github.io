---
title: "Interface — 구현을 교체할 수 있는 구조"
description: "장비, API, 저장소 의존성을 분리하고 테스트 가능한 코드를 구성합니다."
---
## 이 내용을 공부하는 이유

장비와 통신하는 코드가 실제 장비에만 의존한다면 개발 환경에서 기능을 확인하기 어려울 수 있습니다. 장비의 통신 방식이 변경될 때 기존 서비스까지 수정해야 하는 문제도 생깁니다.

인터페이스를 활용하면 사용하는 쪽은 필요한 기능만 알고, 실제 구현 방식은 별도로 구성할 수 있습니다. 제가 이 내용을 정리하면서 중점적으로 보고 싶은 부분은 문법보다 변경과 테스트에 유리한 경계를 만드는 방법입니다.

## 이 문서에서 배울 내용

- 인터페이스를 사용하는 클래스와 구현하는 클래스의 관계
- 생성자 주입으로 실제 구현을 전달하는 방법
- 가상 구현으로 정상과 실패 상황을 확인하는 방법

## 실무 적용: 장비 상태 조회

.NET 8 기준의 독립 예제입니다. 실제 통신 대신 가상 데이터를 반환합니다.

```csharp
public interface IDeviceReader
{
    Task<string> ReadStatusAsync(CancellationToken token);
}

public sealed class FakeDeviceReader(bool fail) : IDeviceReader
{
    public Task<string> ReadStatusAsync(CancellationToken token)
    {
        token.ThrowIfCancellationRequested();

        return fail
            ? Task.FromException<string>(new IOException("Demo failure"))
            : Task.FromResult("Idle");
    }
}

public sealed class StatusService(IDeviceReader reader)
{
    public Task<string> ReadAsync(CancellationToken token)
        => reader.ReadStatusAsync(token);
}
```

```csharp
var service = new StatusService(new FakeDeviceReader(false));
Console.WriteLine(await service.ReadAsync(CancellationToken.None));
```

StatusService에서는 실제 장비인지 가상 장비인지 판단할 필요가 없습니다. 운영 환경에서는 실제 구현을 구성 루트에서 주입하고 테스트에서는 FakeDeviceReader를 전달하면 됩니다.

## 어떤 경우에 적용할 수 있을까?

- TCP, MQTT 또는 제조사 SDK를 사용하는 장비별 통신 구현
- DB 조회와 업무 정책의 분리
- 외부 API 및 로그 저장 방식의 교체
- 네트워크 연결 없이 ViewModel의 동작 확인

다만 모든 클래스에 인터페이스를 만드는 것이 목표는 아닙니다. 구현이 변경될 가능성이 있거나 외부 시스템과의 경계를 만들어야 하는 경우에 우선 적용하는 편이 좋겠습니다.

## 직접 확인해 볼 내용

가상 장비의 fail 값을 true로 바꾸어 예외가 서비스 호출자에게 전달되는지 확인해 보겠습니다. 실제 애플리케이션에서는 호출자가 예외를 기록하고 UI 상태를 갱신하도록 책임을 나누어야 합니다.

인터페이스를 사용했다는 사실만으로 결합도가 낮아지는 것은 아닙니다. 인터페이스가 특정 장비의 모든 내부 설정을 노출한다면 여전히 장비에 종속될 수 있습니다.

## 관련 학습

[객체지향](/portal/docs/csharp-oop/) · [제네릭](/portal/docs/csharp-generics/) · [시스템 아키텍처](/portal/docs/architecture/)
