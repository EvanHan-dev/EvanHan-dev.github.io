---
title: "SQL JOIN — 서로 다른 데이터의 관계를 이해하기"
description: "INNER, LEFT, RIGHT, FULL JOIN을 조회 목적과 결과 행의 의미에 연결합니다."
---
## 이 내용을 공부하는 이유

장비 정보와 알람 이력이 서로 다른 테이블에 저장되어 있을 때, 화면에서는 두 정보를 함께 보여줘야 하는 경우가 있습니다. 이때 단순히 JOIN 문법을 아는 것보다 어떤 데이터를 기준으로 조회하고, 연관 데이터가 없을 때 어떻게 표현할지 판단하는 것이 중요하다고 생각합니다.

## 무엇을 배울 수 있을까?

| 종류 | 결과의 기준 |
|---|---|
| INNER JOIN | 양쪽에서 조건이 일치하는 모든 행의 조합 |
| LEFT JOIN | 왼쪽 행 전체와 일치하는 오른쪽 행 |
| RIGHT JOIN | 오른쪽 행 전체와 일치하는 왼쪽 행 |
| FULL OUTER JOIN | 양쪽의 일치하는 행과 일치하지 않는 행 전체 |

외부 조인에서 일치하지 않는 쪽의 열은 NULL로 표시됩니다. 양쪽에 동일 키가 여러 번 존재하면 일치하는 조합만큼 결과 행이 증가할 수 있습니다.

## 실무 적용: 장비 목록과 상태 조회

가상의 SQL Server 테이블 Devices(Id, Name)와 DeviceStatus(DeviceId, Status)를 사용하겠습니다. 장비 목록 화면에서 상태가 아직 수신되지 않은 장비까지 표시하려면 Devices를 기준으로 LEFT JOIN을 사용하는 것이 좋겠습니다.

```sql
SELECT d.Id, d.Name, s.Status
FROM Devices AS d
LEFT JOIN DeviceStatus AS s
    ON d.Id = s.DeviceId
ORDER BY d.Id;
```

장비 상태 테이블에 여러 이력이 존재한다면 결과가 장비당 한 행이 아닐 수 있습니다. 최신 상태만 필요하다면 별도 상태 테이블의 고유 키를 보장하거나 시각과 고유 식별자를 기준으로 최신 이력을 선정해야 합니다.

## 조건을 어디에 작성할까?

```sql
SELECT d.Id, d.Name, s.Status
FROM Devices AS d
LEFT JOIN DeviceStatus AS s
    ON d.Id = s.DeviceId
   AND s.Status = 'Alarm';
```

위 쿼리는 전체 장비를 유지합니다. 반면 WHERE s.Status = 'Alarm'으로 조건을 이동하면 NULL인 행이 제외되어 알람이 없는 장비가 사라집니다. 필요한 화면의 목적에 따라 조건의 위치를 결정해야 합니다.

## 직접 확인해 볼 내용

[SQL JOIN Explorer](/portal/tools/#join)에서 JOIN 유형을 바꾸어 결과를 비교해 보겠습니다. 양쪽에 없는 키와 중복 상태 행을 포함한 가상 데이터로 행이 늘어나는 이유를 확인할 수 있습니다. 이 실습은 SQL 엔진이 아니라 등가 조인의 결과를 모사하는 교육용 기능입니다.

## 관련 학습

[정규화](/portal/docs/database-normalization/) · [Index](/portal/docs/database-index/) · [Dapper](/portal/docs/database-dapper/)
