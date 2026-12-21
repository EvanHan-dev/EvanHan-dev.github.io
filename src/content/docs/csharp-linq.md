---
title: "컬렉션과 LINQ — 필요한 데이터를 찾아 활용하기"
description: "Dictionary의 OrdinalIgnoreCase 키 비교와 LINQ의 지연 실행, ToList 구체화·항목 참조를 확인합니다."
---
## 컬렉션과 조회의 역할

프로그램에서는 장비 목록, 작업 목록, 사용자 권한, 알람 이력처럼 여러 데이터를 다루게 됩니다. 단순히 데이터를 저장하는 것뿐 아니라 특정 장비를 찾거나 조건에 맞는 작업만 조회하고, 상태별 개수를 집계하는 기능도 필요합니다.

컬렉션은 데이터를 보관하고 접근하는 구조이며 LINQ는 필요한 항목을 선택하거나 변환하는 방법을 제공합니다. 자료구조의 선택과 쿼리의 실행 시점을 구분하면 조회 결과를 언제 확정할지 판단하기 쉬워집니다.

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

## Dictionary의 문자열 키 비교

문자열 키의 동일성은 컬렉션 생성 시 명시할 수 있습니다. 대소문자를 무시하는 가상 명령 이름에는 다음과 같이 비교자를 전달합니다. 추가 패키지 없는 .NET 10 코드이며 [전체 실행 소스](/examples/string_keys.cs)의 두 번째 검사에서 사용하는 흐름입니다.

```csharp
var keys = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
{
    ["FILE"] = 1
};
bool found = keys.TryGetValue("file", out var value);
```

이 비교자는 현재 문화권에 의존하지 않는 대소문자 무시 비교를 제공합니다. 대소문자를 구분해야 하는 식별자는 `StringComparer.Ordinal`을 사용합니다. 사람에게 표시하는 단어의 언어적 정렬·검색은 별도 요구 사항으로 봅니다. [공식 문자열 비교 지침](https://learn.microsoft.com/en-us/dotnet/standard/base-types/best-practices-strings)과 [비교자를 받는 Dictionary 생성자](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.-ctor?view=net-10.0)를 참고합니다.

| 호출 | 비교자가 같은 키로 판단할 때 |
|---|---|
| `TryGetValue` | 저장된 값을 조회하며 없으면 false 반환 |
| `TryAdd` | false 반환, 기존 값 유지 |
| `Add` | ArgumentException 발생 |
| `keys[key] = value` | 해당 키의 값 갱신 |

[TryAdd API](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.dictionary-2.tryadd?view=net-10.0)의 중복 처리는 예외 없이 결과로 분기할 때 유용합니다. 일반 Dictionary를 동시 접근에 안전하게 만드는 기능은 아닙니다. 비교자를 변경하며 데이터를 재구성할 때는 기존에 다른 키였던 값들이 충돌할 수 있습니다. 충돌을 무조건 덮어쓰지 말고 거절·병합 정책을 정합니다. 로그에는 입력 처리 단계, 충돌 건수와 선택한 정책을 남기고 민감한 원문 키를 기본 기록하지 않습니다.

### 문자열 키 예제 실행

저장소를 받은 뒤 다음 명령을 실행합니다. 프로젝트가 위 공개 파일을 직접 컴파일하며 검사 실패 시 프로세스가 실패합니다.

```sh
dotnet run --project examples/string-keys/StringKeyChecks.csproj --configuration Release
```

파일만 사용하려면 `dotnet new console --framework net10.0`으로 만든 별도 프로젝트의 Program.cs를 [공개 소스](/examples/string_keys.cs)로 교체해 실행합니다. SDK 10.0.401 / Runtime 10.0.12에서 다음 6개 검사를 통과했으며 CI에서도 실행합니다.

| 검사 | 확인한 결과 |
|---|---|
| en-US에서 소문자 저장 후 tr-TR에서 변환·조회 | FILE → file / fıle 차이로 조회 실패 |
| OrdinalIgnoreCase로 두 문화권에서 조회 | file로 같은 값 1 조회 |
| Ordinal의 FILE·file 삽입 | 두 키를 별도로 저장 |
| OrdinalIgnoreCase의 중복 TryAdd | false, 기존 값 1과 저장 표기 FILE 유지 |
| 앞뒤 공백이 있는 키 조회 | 공백을 제거하지 않으므로 찾지 못함 |
| é와 e + 결합 악센트 비교 | 직접 비교는 다름, 양쪽 Form C 정규화 후 Ordinal 비교는 같음 |

`CurrentCulture`를 변경하는 검사는 try/finally로 이전 값을 복원합니다. 공백 제거와 Unicode 정규화는 비교자가 자동 수행하는 입력 전처리가 아닙니다. 프로토콜이나 데이터 계약에서 허용한 경우에만 별도 적용하고 정규화로 발생하는 중복도 검증합니다.

실험과 선택 과정은 [C# 문자열 키 비교에서 OrdinalIgnoreCase를 선택하는 기준](/blog/string-key-comparison/)에서 설명합니다. 파일 시스템·DB Collation·WPF UI·병렬 접근·성능 측정은 이번 검사 범위 밖입니다. [Software fundamentals](/portal/learn/#path-0)에서 컬렉션 학습과 연결합니다.

## 주의할 부분: 지연 실행과 스레드

Where 또는 Select는 일반적으로 실제 열거 시점에 실행됩니다. 쿼리를 선언한 이후 원본 컬렉션이 변경되면 조회 결과가 달라질 수 있습니다. ToList를 호출하면 그 시점에 열거하여 목록을 만들지만, 원본 항목이 가변 참조 객체라면 깊은 복사가 되지는 않습니다.

여러 스레드에서 동일한 List를 수정하고 조회한다면 ToList만으로 안전해지지 않습니다. 모든 읽기 및 쓰기에 일관된 잠금을 사용하거나 단일 소유자와 불변 스냅샷 구조를 사용하는 것이 좋겠습니다.

## LINQ to Objects의 실행 시점

아래 실습은 .NET 10의 메모리 컬렉션을 대상으로 합니다. `Enumerable.Where`는 조건과 원본을 이용한 시퀀스를 구성하고, 실제 열거할 때 조건을 평가합니다. 쿼리 변수를 결과 캐시로 해석하지 않습니다. [Where 공식 API](https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.where?view=net-10.0)를 참고합니다.

```csharp
var source = new List<int> { 1, 2, 3 };
var query = source.Where(value => value >= 2);
var snapshot = query.ToList();
source.Add(4);

Console.WriteLine("query: " + string.Join(", ", query));
Console.WriteLine("snapshot: " + string.Join(", ", snapshot));
```

[전체 실행 소스](/examples/linq_materialization.cs)의 두 번째 검사는 위 흐름과 결과를 확인합니다. 출력은 `query: 2, 3, 4`, `snapshot: 2, 3`입니다. query를 열거하기 전에 원본이 바뀌었고 snapshot은 그 전에 만든 목록입니다.

반복 열거 검사에서는 입력 세 개의 Where 조건에 호출 카운터를 두고 두 번 ToArray를 실행했습니다. 조건은 총 6회 평가되었습니다. ToList로 이미 만든 결과 목록을 순회하면 원래 Where 조건이 다시 실행되지는 않습니다. 카운터는 실행 관찰용이며 조건에 부수 효과를 넣는 설계를 권장하지 않습니다.

모든 LINQ 연산을 같은 시점·같은 버퍼링 방식으로 처리한다고 가정하지 않습니다. 예를 들어 정렬을 포함한 연산은 첫 결과를 내기 전에 여러 항목을 준비할 수 있습니다. 이 실습의 횟수 검증은 사용한 Where 시퀀스의 전체 열거에 한정합니다.

## ToList와 항목 참조의 범위

[ToList](https://learn.microsoft.com/en-us/dotnet/api/system.linq.enumerable.tolist?view=net-10.0)는 입력 시퀀스의 결과로 새 List를 만듭니다. 반환된 목록은 수정 가능하며 가변 참조 타입 항목을 새 객체로 복제하는 기능은 아닙니다. 다음은 실행 소스의 참조 공유 검사 일부입니다. MutableItem은 Id와 수정 가능한 Name을 가진 예제 클래스이며 정의는 전체 소스에 포함되어 있습니다.

```csharp
var item = new MutableItem(1, "Before");
var source = new List<MutableItem> { item };
var snapshot = source.ToList();
item.Name = "After";

Require(!ReferenceEquals(source, snapshot), "List container was not copied");
Require(ReferenceEquals(source[0], snapshot[0]), "Element reference changed");
Require(snapshot[0].Name == "After", "Mutable element change was not visible");
```

원본의 일부 값만 독립적으로 보관하려면 새로운 모델로 투영할 수 있습니다. 예제의 ItemSnapshot은 정수 Id와 문자열 Name을 담는 sealed record입니다.

```csharp
var snapshot = source
    .Select(value => new ItemSnapshot(value.Id, value.Name))
    .ToList();
```

원본의 Name을 나중에 교체해도 투영한 Name은 유지되는지 확인했습니다. 이 모델은 정수와 불변 문자열을 사용하므로 해당 값들이 원본의 이후 변경과 분리됩니다. record 안에 가변 목록이나 객체를 넣으면 그 참조에 대한 복사·변경 정책은 다시 정해야 합니다.

### 열거와 동기화

ToList가 원본을 읽는 과정도 동기화 대상입니다. 모든 읽기·쓰기에서 같은 잠금을 사용하거나 단일 소유자가 상태를 전달하는 정책이 필요합니다. 공유 원본을 잠금 없이 읽으면서 ToList를 호출하는 것만으로 동시성 문제가 해결되지는 않습니다.

검사에서는 List 기반 Where 열거자를 한 번 진행한 뒤 원본에 항목을 추가하고 다음 MoveNext에서 InvalidOperationException을 관찰했습니다. [List 열거자 문서](https://learn.microsoft.com/en-us/dotnet/api/system.collections.generic.list-1.enumerator?view=net-10.0)의 변경 규칙을 함께 확인합니다. 이는 단일 스레드에서 순서를 제어한 재현이며 병렬 부하 시험은 아닙니다.

필터의 예외도 열거 경계에서 처리합니다. 실행 소스는 음수에서 오류를 내는 조건을 선언한 뒤 ToList로 구체화할 때 ArgumentOutOfRangeException을 확인합니다. 잘못된 null 인수처럼 API 호출 자체에서 검사하는 오류와는 구분합니다. 서비스의 로그에는 작업 ID, 열거·구체화 단계와 오류 종류를 남기고 전체 목록이나 민감한 항목 값을 기본 기록하지 않습니다.

## 실행 방법과 검증 결과

별도 NuGet 패키지 없이 .NET 10 SDK에서 실행합니다. 프로젝트가 공개 C# 소스를 직접 컴파일하며 Require·Throws 도우미는 예상 값이나 예외가 다르면 프로세스를 실패시킵니다.

```sh
dotnet run --project examples/linq-materialization/LinqChecks.csproj --configuration Release
```

소스 파일만 사용하는 경우 `dotnet new console --framework net10.0`으로 만든 별도 프로젝트의 Program.cs를 [공개 파일](/examples/linq_materialization.cs)로 교체한 뒤 실행할 수 있습니다.

SDK 10.0.401 / Runtime 10.0.12에서 컴파일하고 8개 검사를 통과했습니다. CI에서도 .NET 10으로 같은 소스를 실행합니다.

| 검사 | 관찰한 결과 |
|---|---|
| Where 구성 후 첫 열거 | 조건 호출 0회에서 3회, 결과 2·3 |
| 열거 전 원본에 4 추가 | query는 2·3·4, 먼저 만든 snapshot은 2·3 |
| Where 시퀀스 두 번 전체 열거 | 같은 결과, 조건 총 6회 |
| ToList 후 원본 항목 추가·제거 | 결과 목록은 2·3 유지, 조건 재실행 없음 |
| 가변 참조 항목의 속성 변경 | 다른 목록이지만 같은 항목 객체, 변경된 Name 관찰 |
| Id·Name을 새 레코드로 투영 | 원본 변경 후에도 투영된 값 유지 |
| 진행 중인 List 기반 열거에서 추가 | 다음 MoveNext에 InvalidOperationException |
| 조건 내부의 음수 검증 오류 | 선언 시 호출 없음, 구체화 중 예외 관찰 |

실제 DB·IQueryable·WPF UI, 병렬 변경 부하와 실행 시간·메모리 사용량은 검증하지 않았습니다. 기존 장비 집계 예제를 포함한 모든 문법·프로젝트가 실행 검증되었다는 의미로 확대하지 않습니다.

설계 선택은 [LINQ 지연 실행과 ToList의 차이를 코드로 확인하기](/blog/linq-deferred-execution/)에서 읽을 수 있습니다. [Software fundamentals](/portal/learn/#path-0)에서도 이 문서를 연결합니다.

## 추가로 확인할 컬렉션 경계

Where로 필터를 선언한 후 원본에 장비를 추가하고, ToList를 호출하기 전과 후의 결과를 비교해 보겠습니다. FirstOrDefault의 결과가 null일 수 있는 상황과 Dictionary 키가 중복되는 상황도 확인해 볼 수 있습니다.

## 관련 학습

[Generics](/portal/docs/csharp-generics/) · [Delegate](/portal/docs/csharp-delegate/) · [Database & SQL](/portal/docs/database/)
