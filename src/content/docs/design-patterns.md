---
title: "디자인 패턴 — 문제에 맞는 구조를 선택하기"
description: "Adapter, Strategy, Factory, Observer, State를 적용 기준과 비용 중심으로 학습합니다."
---
## 이 내용을 공부하는 이유

기존 코드에서 비슷한 기능을 반복적으로 구현하거나 조건문이 계속 늘어나는 경우가 있습니다. 이런 상황에서 무작정 패턴을 적용하기보다 무엇이 반복되고 무엇이 변하는지 먼저 확인하는 것이 중요하다고 생각합니다.

디자인 패턴은 정해진 코드 형식이라기보다 반복되는 설계 문제를 해결하기 위한 공통 접근 방식입니다.

## 무엇을 배울 수 있을까?

| 패턴 | 적용할 문제 | 적용 전에 확인할 것 |
|---|---|---|
| Adapter | 서로 다른 외부 인터페이스 통합 | 데이터 의미와 오류 계약이 호환되는가 |
| Strategy | 상황에 따라 처리 정책 변경 | 실제로 교체할 정책이 존재하는가 |
| Factory | 생성 방법 및 구현체 선택 분리 | 생성 책임을 별도로 관리할 필요가 있는가 |
| Observer | 상태 변경을 여러 곳에 전달 | 구독 수명, 예외와 스레드 정책 |
| State | 상태별 허용 동작 및 전이 관리 | 상태의 소유자와 전이 조건 |

## 실무 적용: Strategy로 처리 정책 분리

가상의 모니터링 프로그램에서 로그를 표시할 때 전체 로그 또는 경고 로그만 선택해야 한다고 가정하겠습니다. 필터가 단순하다면 LINQ와 Func만 사용해도 충분합니다. 정책을 독립적으로 테스트하거나 이름과 설정을 관리할 필요가 생긴 경우에는 Strategy를 고려할 수 있습니다.

```csharp
public sealed record LogEntry(string Level, string Message);

public interface ILogSelectionPolicy
{
    bool Include(LogEntry entry);
}

public sealed class AllLogs : ILogSelectionPolicy
{
    public bool Include(LogEntry entry) => true;
}

public sealed class WarningLogs : ILogSelectionPolicy
{
    public bool Include(LogEntry entry) =>
        entry.Level is "Warning" or "Error";
}

public sealed class LogViewService(ILogSelectionPolicy policy)
{
    public IReadOnlyList<LogEntry> Select(IEnumerable<LogEntry> entries)
        => entries.Where(policy.Include).ToArray();
}
```

이 예제에서는 서비스에 필요한 정책을 생성자로 전달합니다. 정책마다 독립적인 테스트를 작성할 수 있고 새로운 정책을 도입할 때 공통 조회 메서드를 다시 작성할 필요가 줄어듭니다.

## 다른 패턴과 연결해서 생각하기

예를 들어 제조사별 장비의 API가 서로 다르다면 Adapter를 이용해 공통 계약으로 변환할 수 있습니다. 어떤 구현을 선택할지 결정하는 책임은 Factory 또는 DI 구성 루트에 둘 수 있습니다. 데이터를 수신했을 때 UI와 로그 서비스가 변경 내용을 알아야 한다면 Observer 형태의 Event를 적용할 수 있습니다.

다만 Adapter가 서로 다른 장비의 기능을 무리하게 동일한 형태로 만들면 중요한 차이가 숨겨질 수 있습니다. 공통 계약으로 표현하기 어려운 기능은 별도 인터페이스로 구분하는 편이 적절할 수 있습니다.

## 직접 확인해 볼 내용

가상의 로그 목록을 AllLogs와 WarningLogs에 전달하고 결과를 비교해 보겠습니다. 동일한 구현을 Func 기반으로 작성한 뒤 어떤 방식이 더 읽기 쉽고 변경하기 편한지도 비교해 보겠습니다.

실제 설계에서는 패턴의 개수보다 코드가 문제를 얼마나 명확하게 표현하는지가 더 중요하다고 생각합니다.

## 관련 학습

[SOLID](/portal/docs/design-solid/) · [Delegate](/portal/docs/csharp-delegate/) · [Event](/portal/docs/csharp-event/) · [상태 머신](/portal/docs/design-state-machine/)
