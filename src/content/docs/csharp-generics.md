---
title: "Generics — 같은 구조를 타입에 맞게 재사용하기"
description: "제네릭 클래스, 메서드와 타입 제약을 공통 처리 구조에 활용합니다."
---
## 이 내용을 공부하는 이유

장비 정보, 사용자 정보, 알람 정보처럼 데이터의 타입은 다르지만 조회 결과를 처리하는 흐름은 유사한 경우가 있습니다. 이때 타입마다 비슷한 클래스를 계속 작성하면 수정할 부분도 그만큼 늘어납니다.

제네릭을 공부하는 이유는 공통 구조를 재사용하면서도 각 데이터의 타입을 컴파일 시점에 확인할 수 있기 때문입니다.

## 이 문서에서 배울 내용

- T가 구체적인 타입으로 결정되는 방식
- object를 사용하는 코드와 제네릭의 차이
- 제네릭으로 공통 결과 모델을 구성하는 방법

## 실무 적용: 조회 결과와 실패 상태 구분

조회 결과가 없거나 통신에 실패했을 때 무조건 null을 반환한다면 호출자는 어떤 이유인지 판단하기 어렵습니다. 결과의 형태를 통일하되 실제 데이터의 타입을 유지하는 예제를 만들어 보겠습니다.

```csharp
public enum ReadError { NotFound, Unavailable }

public abstract record ReadResult<T>;
public sealed record Found<T>(T Value) : ReadResult<T>;
public sealed record Failed<T>(ReadError Error) : ReadResult<T>;

public sealed record DeviceInfo(string Id, string Name);

ReadResult<DeviceInfo> result =
    new Found<DeviceInfo>(new("D01", "Virtual device"));
```

위 타입 선언과 사용 코드는 별도 파일 또는 메서드 내부의 사용 코드로 구분합니다. Found와 Failed는 결과 상태를 표현하며 실패 사유를 호출자에게 전달합니다. 예외 처리 정책을 이 타입으로 무조건 대체하는 것은 아닙니다.

```csharp
string message = result switch
{
    Found<DeviceInfo> found => found.Value.Name,
    Failed<DeviceInfo> failed => failed.Error.ToString(),
    _ => "Unknown result"
};
```

## 어디에 적용할 수 있을까?

List<T>는 동일한 타입의 목록에, Dictionary<TKey,TValue>는 키 기반 조회에 활용할 수 있습니다. Repository에서 여러 모델의 공통 조회를 처리할 때에도 제네릭이 도움이 될 수 있습니다. 다만 모든 모델의 업무 규칙이 같다고 가정하면 오히려 유지보수가 어려워질 수 있습니다.

타입 제약인 where T : class, where T : struct, where T : IComparable<T> 등은 제네릭에서 사용할 수 있는 기능이나 타입의 범위를 제한합니다.

## 직접 확인해 볼 내용

DeviceInfo 대신 AlarmInfo라는 별도의 모델을 정의하고 같은 결과 타입을 사용해 보겠습니다. 타입이 맞지 않는 값을 대입했을 때 컴파일러가 오류를 표시하는지 확인합니다.

## 관련 학습

[인터페이스](/portal/docs/csharp-interface/) · [컬렉션과 LINQ](/portal/docs/csharp-linq/) · [Database & SQL](/portal/docs/database/)
