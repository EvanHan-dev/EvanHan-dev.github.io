---
title: "컬렉션과 LINQ — 필요한 데이터를 찾아 활용하기"
description: "List, Dictionary, LINQ의 선택 기준과 지연 실행 및 스냅샷을 학습합니다."
---
## 이 내용을 공부하는 이유

프로그램에서는 장비 목록, 작업 목록, 사용자 권한, 알람 이력처럼 여러 데이터를 다루게 됩니다. 단순히 데이터를 저장하는 것뿐 아니라 특정 장비를 찾거나 조건에 맞는 작업만 조회하고, 상태별 개수를 집계하는 기능도 필요합니다.

컬렉션과 LINQ를 공부하는 목적은 원하는 데이터를 찾는 코드를 간결하게 작성하는 것뿐 아니라 데이터의 구조와 조회 목적에 맞는 방식을 선택할 수 있게 되는 것입니다.

## 이 문서에서 배울 내용

- List와 Dictionary의 사용 기준
- Where, Select, FirstOrDefault, GroupBy의 활용
- 지연 실행과 ToList의 차이 및 공유 컬렉션 접근 시 주의 사항

## 어떤 자료구조를 선택할까?

| 컬렉션 | 적용 상황 |
|---|---|
| List<T> | 순서대로 데이터를 보관하고 여러 항목을 순회 |
| Dictionary<TKey,TValue> | 장비 ID 등 고유 키로 빠르게 조회 |
| HashSet<T> | 중복 제거 및 포함 여부 확인 |

Dictionary의 키 조회는 일반적으로 평균 O(1)이지만, 모든 데이터를 조건별로 조회할 때까지 자동으로 빠른 것은 아닙니다. 조회 방식에 맞춰 구조를 선택해야 합니다.

## 실무 적용: 장비 상태 조회 및 집계

가상 장비 데이터에서 알람이 있는 장비를 조회하고 상태별 개수를 집계하는 예제입니다.

```csharp
public sealed record DeviceInfo(string Id, string Status);
```

```csharp
var devices = new List<DeviceInfo>
{
    new("D01", "Idle"),
    new("D02", "Alarm"),
    new("D03", "Busy"),
    new("D04", "Alarm")
};

var alarmIds = devices
    .Where(d => d.Status == "Alarm")
    .Select(d => d.Id)
    .ToList();

var summary = devices
    .GroupBy(d => d.Status)
    .Select(g => new { Status = g.Key, Count = g.Count() })
    .ToList();

var byId = devices.ToDictionary(d => d.Id);

if (byId.TryGetValue("D02", out var device))
    Console.WriteLine(device.Status);
```

Where는 조건을 만족하는 항목을 선택하고, Select는 필요한 형태로 변환합니다. GroupBy는 특정 기준으로 데이터를 묶어 집계할 때 활용할 수 있습니다. ToDictionary는 키가 중복되면 예외가 발생하므로 실제 데이터의 고유성부터 확인해야 합니다.

## 주의할 부분: 지연 실행과 스레드

Where 또는 Select는 일반적으로 실제 열거 시점에 실행됩니다. 쿼리를 선언한 이후 원본 컬렉션이 변경되면 조회 결과가 달라질 수 있습니다. ToList를 호출하면 그 시점에 열거하여 목록을 만들지만, 원본 항목이 가변 참조 객체라면 깊은 복사가 되지는 않습니다.

여러 스레드에서 동일한 List를 수정하고 조회한다면 ToList만으로 안전해지지 않습니다. 모든 읽기 및 쓰기에 일관된 잠금을 사용하거나 단일 소유자와 불변 스냅샷 구조를 사용하는 것이 좋겠습니다.

## 직접 확인해 볼 내용

Where로 필터를 선언한 후 원본에 장비를 추가하고, ToList를 호출하기 전과 후의 결과를 비교해 보겠습니다. FirstOrDefault의 결과가 null일 수 있는 상황과 Dictionary 키가 중복되는 상황도 확인해 볼 수 있습니다.

다음에 장비 목록이나 사용자 목록을 구현할 때 어떤 기준으로 데이터를 조회하는지 먼저 생각해 보면 컬렉션을 선택하는 데 도움이 될 것 같습니다.

## 관련 학습

[Generics](/portal/docs/csharp-generics/) · [Delegate](/portal/docs/csharp-delegate/) · [Database & SQL](/portal/docs/database/)
