---
title: "Delegate — 동작을 전달하는 방법"
description: "메서드를 값처럼 전달하고, 변경 가능한 처리 방식을 구성하는 방법을 학습합니다."
---
## 이 내용을 공부하는 이유

하나의 데이터를 처리하더라도 화면에 표시할 때, 파일에 기록할 때, 특정 조건을 검사할 때 필요한 동작은 달라집니다. 매번 처리 방식에 따라 if문을 추가하는 것보다 필요한 동작을 외부에서 전달할 수 있다면 코드의 재사용 범위를 넓힐 수 있습니다.

Delegate를 공부하는 목적은 메서드를 호출하는 방법 자체보다 호출할 동작을 어떻게 분리할 수 있는지 이해하는 데 있습니다.

## 이 문서에서 배울 내용

- 메서드의 매개변수와 반환 타입을 계약으로 표현하는 방법
- Action, Func, Predicate의 차이
- 람다식을 활용해 조건이나 처리 방식을 전달하는 방법

## 실무 적용: 상태 로그 필터링

가상의 상태 로그 목록에서 필요한 항목만 추출하는 상황을 가정하겠습니다. 처리할 데이터는 동일하지만 화면이나 분석 목적에 따라 조건은 달라질 수 있습니다.

```csharp
public sealed record StateLog(string DeviceId, string Level);

public static class LogFilter
{
    public static List<StateLog> Select(
        IEnumerable<StateLog> source,
        Func<StateLog, bool> condition)
    {
        var result = new List<StateLog>();

        foreach (var log in source)
        {
            if (condition(log))
                result.Add(log);
        }

        return result;
    }
}
```

호출할 때 조건을 전달합니다.

```csharp
var logs = new[]
{
    new StateLog("D01", "Info"),
    new StateLog("D02", "Warning")
};

var warnings = LogFilter.Select(
    logs, log => log.Level == "Warning");

var deviceLogs = LogFilter.Select(
    logs, log => log.DeviceId == "D01");
```

필터 메서드에서는 어떤 조건인지 알 필요가 없습니다. 조건을 전달하는 쪽만 수정하면 되며, 새로운 장비나 로그 등급을 추가할 때 공통 처리 코드를 변경할 필요가 줄어듭니다. 실제 목록 필터링에는 이미 제공되는 LINQ Where를 사용할 수 있습니다. 위 예제는 그 동작을 이해하기 위한 것입니다.

## 어디에 적용할 수 있을까?

| 타입 | 활용 예시 |
|---|---|
| Action<T> | 값을 전달받아 화면 갱신 등의 동작 수행 |
| Func<T, TResult> | 입력을 받아 계산하거나 결과를 반환 |
| Predicate<T> | 특정 조건을 만족하는지 확인 |

처리 전략이 복잡하거나 수명과 상태를 관리해야 한다면 인터페이스로 분리하는 편이 적절할 수 있습니다. Delegate가 항상 인터페이스보다 좋은 것은 아닙니다.

## 직접 확인해 볼 내용

조건을 다른 람다식으로 변경해 같은 메서드가 다른 결과를 반환하는지 확인해 보겠습니다. 외부 변수를 캡처하는 람다식은 호출되는 시점의 변수 상태에도 영향을 받을 수 있다는 점을 확인할 필요가 있습니다.

Delegate는 호출 스레드를 자동으로 바꾸지 않습니다. UI 변경 동작을 백그라운드에서 실행한다면 Dispatcher 등의 처리가 필요합니다.

## 관련 학습

[Event](/portal/docs/csharp-event/) · [컬렉션과 LINQ](/portal/docs/csharp-linq/) · [Interface](/portal/docs/csharp-interface/)
