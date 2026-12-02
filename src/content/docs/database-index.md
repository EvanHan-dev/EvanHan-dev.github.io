---
title: "Index — 조회 속도와 변경 비용 사이의 선택"
description: "인덱스의 탐색 구조, 복합 키 순서와 실행 계획을 이해합니다."
---
## 이 내용을 공부하는 이유

개발 환경에서는 빠르게 조회되던 목록이 운영 환경에서 데이터가 증가하면서 느려질 수 있습니다. 단순히 인덱스를 많이 생성하기보다 어떤 조건으로 조회하는지, 정렬과 데이터 변경은 얼마나 발생하는지 함께 확인해야 한다고 생각합니다.

## 무엇을 배울 수 있을까?

인덱스는 데이터베이스가 필요한 행을 탐색할 때 활용할 수 있는 별도의 구조입니다. SQL Server의 일반적인 행 저장소 인덱스는 B-tree 계열 구조를 사용합니다. 인덱스가 있어도 옵티마이저가 전체 스캔을 선택할 수 있습니다.

## 실무 적용: 장비별 최근 로그 조회

가상 로그 테이블 DeviceEvents(EventId, DeviceId, OccurredAt, EventType)를 기준으로 살펴보겠습니다.

```sql
SELECT TOP (100) EventId, OccurredAt, EventType
FROM DeviceEvents
WHERE DeviceId = @DeviceId
ORDER BY OccurredAt DESC, EventId DESC;
```

```sql
CREATE INDEX IX_DeviceEvents_Device_Time
ON DeviceEvents (DeviceId, OccurredAt DESC, EventId DESC)
INCLUDE (EventType);
```

장비 ID로 먼저 범위를 좁히고, 시간과 이벤트 ID를 기준으로 정렬하는 패턴을 고려한 예제입니다. INCLUDE는 조회에 필요한 비키 열을 인덱스에 포함시키는 SQL Server 기능입니다. 이 인덱스가 항상 최적이라는 의미는 아닙니다.

## 어떤 비용이 발생할까?

- INSERT, UPDATE, DELETE 시 인덱스도 관리해야 합니다.
- 인덱스가 추가되면 저장 공간이 늘어납니다.
- 복합 인덱스의 키 순서가 조회 조건과 맞지 않으면 활용도가 낮아질 수 있습니다.
- 열에 함수를 적용하거나 암시적 변환이 발생하면 효율적인 탐색이 어려워질 수 있습니다.

## 직접 확인해 볼 내용

테스트 DB에서 충분한 가상 로그를 생성한 후 인덱스 생성 전후의 실제 실행 계획과 논리적 읽기 수를 비교해 보겠습니다. SQL Server의 SET STATISTICS IO, TIME을 활용할 수 있습니다. 결과는 데이터 분포와 통계, 환경에 따라 다르므로 실제 수치를 측정하기 전에 성능 개선율을 단정하지 않습니다.

## 관련 학습

[SQL JOIN](/portal/docs/database-join/) · [Logging & History](/portal/docs/database-logging/) · [동시성 제어](/portal/docs/database-concurrency/)
