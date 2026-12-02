---
title: "Logging & History — 장애를 다시 이해할 수 있는 기록"
description: "운영 상태와 이력의 차이, 로그 구조와 보존 정책을 학습합니다."
---
## 이 내용을 공부하는 이유

장애가 발생했을 때 현재 상태만 확인해서는 어떤 과정으로 문제가 발생했는지 알기 어렵습니다. 반대로 모든 데이터를 기록하면 필요한 정보를 찾기 어렵고 저장 용량도 계속 증가합니다.

로그를 설계할 때는 문제가 발생한 이후 어떤 질문에 답할 수 있어야 하는지 먼저 생각하는 것이 좋겠습니다.

## 무엇을 배울 수 있을까?

| 구분 | 저장할 정보 |
|---|---|
| 운영 상태 | 현재 장비 상태 및 업무 데이터 |
| 업무 이력 | 상태 변화, 작업 식별자와 결과 |
| 진단 로그 | 오류 유형, 처리 위치, 소요 시간 |
| 감사 기록 | 권한 변경 등 승인된 추적 항목 |

## 실무 적용: 이벤트 이력 설계

아래는 실제 업무 DB와 무관한 SQL Server 학습용 스키마입니다.

```sql
CREATE TABLE DeviceEvents (
    EventId BIGINT IDENTITY PRIMARY KEY,
    DeviceId INT NOT NULL,
    CorrelationId UNIQUEIDENTIFIER NOT NULL,
    OccurredAt DATETIME2(3) NOT NULL,
    EventType NVARCHAR(50) NOT NULL,
    Result NVARCHAR(30) NOT NULL
);

CREATE INDEX IX_DeviceEvents_Correlation
ON DeviceEvents (CorrelationId, OccurredAt, EventId);
```

같은 작업에서 발생한 여러 사건을 CorrelationId로 연결하면 요청과 결과를 추적하기 편해집니다. OccurredAt은 UTC 시각으로 저장한다는 규칙을 정하고, 화면에서 필요한 시간대로 변환할 수 있습니다. 서로 다른 장비의 시계가 어긋날 수 있으므로 시각만으로 인과관계를 단정하지 않습니다.

## 운영 시 고려할 내용

로그의 보존 기간과 삭제 배치 크기는 업무 요구사항 및 저장 용량에 맞춰 결정합니다. 이력 삭제 정책은 감사 요구사항을 검토한 뒤 적용합니다. 민감한 메시지 원문, 인증 정보, 연결 문자열은 기록하지 않습니다.

진단 로그는 큐를 이용해 처리할 수 있지만 큐가 가득 찼을 때의 정책을 정해야 합니다. 업무 이력을 무조건 버려도 되는 진단 로그로 취급하면 안 됩니다. 중요한 상태와 이력을 동일한 DB에 저장하는 경우 트랜잭션으로 일관성을 보장할 수 있습니다.

## 직접 확인해 볼 내용

가상 작업 ID 하나로 요청, 응답, 실패, 재시도 기록을 조회해 보겠습니다. 로그가 없는 경우와 로그 저장 자체가 실패한 경우를 구분할 수 있도록 별도 상태와 모니터링 기준도 고민합니다.

## 관련 학습

[Index](/portal/docs/database-index/) · [Transaction](/portal/docs/database-transaction/) · [통신 장애 대응](/portal/docs/network-recovery/)
