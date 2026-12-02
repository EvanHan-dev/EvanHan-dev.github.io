---
title: "SOLID — 변경의 영향 범위를 줄이는 설계"
description: "다섯 가지 설계 원칙을 기능 추가, 책임 분리와 테스트 관점에서 이해합니다."
---
## 이 내용을 공부하는 이유

프로그램에 기능을 추가할 때 기존 기능까지 계속 수정해야 한다면 단순히 구현 속도의 문제로 보기 어렵습니다. 어떤 클래스가 너무 많은 책임을 가지고 있는지, 변경되어야 할 부분이 다른 코드와 얼마나 연결되어 있는지 확인할 필요가 있습니다.

SOLID를 정리하면서 중요하게 보고 싶은 부분은 원칙의 이름을 외우는 것이 아니라, 수정하기 어려운 코드를 보고 어떤 부분부터 개선할지 판단하는 능력입니다.

## 무엇을 배울 수 있을까?

| 원칙 | 설계할 때 생각할 질문 |
|---|---|
| SRP — 단일 책임 | 이 클래스가 변경되는 이유는 무엇인가? |
| OCP — 개방 폐쇄 | 새로운 처리 방식을 추가할 때 기존 정책을 계속 수정해야 하는가? |
| LSP — 리스코프 치환 | 구현체를 교체해도 호출자가 기대하는 계약이 유지되는가? |
| ISP — 인터페이스 분리 | 사용하지 않는 기능까지 구현하도록 요구하고 있지 않은가? |
| DIP — 의존성 역전 | 업무 정책이 특정 DB, 통신 SDK, UI에 종속되어 있지 않은가? |

SRP는 클래스에 메서드가 하나만 있어야 한다는 뜻이 아닙니다. 같은 책임에 속하는 여러 메서드는 함께 존재할 수 있습니다. OCP 역시 기존 코드를 절대로 수정하지 않는다는 의미가 아니라 예상되는 변화에 적절한 확장 지점을 마련하는 원칙입니다.

## 실무 적용: 알림 기능의 변경 범위

알람을 기록하고 사용자에게 전달하는 가상 서비스를 생각해 보겠습니다. 알람 생성, 파일 저장, 이메일 전송, 화면 갱신을 하나의 클래스에 넣으면 저장 형식이나 알림 방식만 바뀌어도 동일한 클래스를 수정하게 됩니다.

업무 규칙과 전달 방식을 나눠보겠습니다. 아래는 .NET 8 학습 예제이며 Microsoft.Extensions.Logging.Abstractions 패키지를 사용합니다.

```csharp
using Microsoft.Extensions.Logging;

public sealed record Alert(string Id, string Message);

public interface IAlertSink
{
    Task PublishAsync(Alert alert, CancellationToken token);
}

public sealed class AlertService(
    IAlertSink sink, ILogger<AlertService> logger)
{
    public async Task ReportAsync(Alert alert, CancellationToken token)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(alert.Id);
        try
        {
            await sink.PublishAsync(alert, token);
        }
        catch (OperationCanceledException) when (token.IsCancellationRequested)
        {
            throw;
        }
        catch (IOException ex)
        {
            logger.LogWarning(ex, "Alert delivery failed: {AlertId}", alert.Id);
            throw;
        }
    }
}
```

AlertService는 알림 전달 계약에 의존하고 저장소나 UI를 직접 참조하지 않습니다. 실제 파일, 메시지 큐, 가상 구현을 별도로 작성할 수 있습니다. 여러 전달 채널이 필요하다면 복합 구현체를 검토할 수 있지만, 실패한 채널의 재시도와 중복 전달 정책도 함께 정해야 합니다.

## 원칙을 실제 코드에서 확인하는 방법

SRP는 로그 전달 방식과 업무 규칙의 변경 이유를 구분하면서 확인할 수 있습니다. OCP와 DIP는 IAlertSink 경계에서 적용할 수 있습니다. ISP는 알림 전달자에게 조회나 삭제 기능까지 요구하지 않는 설계입니다. LSP는 실제 구현과 테스트 구현이 취소, 실패, 완료 의미를 일관되게 지키는지 확인해야 합니다.

인터페이스를 추가했다고 SOLID가 자동으로 만족되는 것은 아닙니다. 추상화가 실제로 어떤 변화에 대응하는지 확인하고 필요하지 않은 계층은 늘리지 않는 것이 좋겠습니다.

## 어디에 적용할 수 있을까?

장비별 통신 어댑터, DB 접근, 외부 API, 알람 전달, 스케줄링 정책처럼 변경 가능성이 높은 경계에 적용할 수 있습니다. 작은 데이터 모델이나 단순 계산 함수에는 굳이 복잡한 구조를 만들지 않아도 됩니다.

## 직접 확인해 볼 내용

가상의 IAlertSink를 만들어 성공, IOException, 취소를 각각 반환해 보겠습니다. 서비스의 업무 코드 변경 없이 전달 구현을 교체할 수 있는지 확인하고, 구현체마다 계약이 달라질 경우 어떤 문제가 생기는지 생각해 보겠습니다.

## 관련 학습

[객체지향](/portal/docs/csharp-oop/) · [Interface](/portal/docs/csharp-interface/) · [디자인 패턴](/portal/docs/design-patterns/) · [의존성 주입](/portal/docs/design-di/)
