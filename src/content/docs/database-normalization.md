---
title: "데이터베이스 정규화 — 중복과 변경의 관계"
description: "데이터의 책임을 분리하고 키 및 제약 조건으로 일관성을 관리합니다."
---
## 이 내용을 공부하는 이유

장비 정보를 저장할 때마다 장비 유형과 유형 설명까지 함께 저장한다면, 설명이 변경될 때 여러 행을 수정해야 합니다. 일부만 수정되면 동일한 유형인데 설명이 서로 달라질 수 있습니다.

정규화를 공부하는 목적은 테이블의 개수를 늘리는 것이 아니라 데이터가 어떤 사실을 표현하는지, 그 사실을 어디에서 관리하는 것이 적절한지 판단하기 위해서입니다.

## 무엇을 배울 수 있을까?

| 단계 | 설계 관점 |
|---|---|
| 1NF | 반복되는 그룹을 별도 행으로 관리하고 각 열의 값이 정의된 도메인에 맞도록 구성 |
| 2NF | 후보 키의 일부에만 의존하는 비키 속성을 분리 |
| 3NF | 비키 속성 사이의 불필요한 이행 종속을 줄임 |

이는 일반적인 학습 관점의 요약입니다. 실제 정규형은 후보 키와 함수 종속 관계를 기준으로 판정합니다.

## 실무 적용: 기준 정보와 운영 정보

가상의 장비 유형과 장비 목록을 분리해 보겠습니다.

```sql
CREATE TABLE DeviceTypes (
    TypeId INT PRIMARY KEY,
    TypeName NVARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE Devices (
    DeviceId INT PRIMARY KEY,
    TypeId INT NOT NULL,
    DeviceName NVARCHAR(100) NOT NULL,
    CONSTRAINT FK_Devices_Types
        FOREIGN KEY (TypeId) REFERENCES DeviceTypes(TypeId)
);
```

장비 유형 이름은 DeviceTypes에만 관리합니다. 이름을 수정하면 연결된 장비를 조회할 때 동일한 이름을 사용할 수 있습니다. 외래 키는 존재하지 않는 유형이 등록되는 것을 제한합니다.

## 어디에 적용할 수 있을까?

사용자와 권한, 장비와 모델, 알람 코드와 발생 이력 등에서 활용할 수 있습니다. 반대로 발생 당시의 이름이나 설정값을 그대로 보존해야 하는 이력은 의도적으로 값을 복사해 저장할 수 있습니다. 현재 기준정보와 과거의 사실을 혼동하지 않는 것이 중요합니다.

조회 성능을 위해 비정규화하는 경우에는 중복 데이터의 동기화 책임과 변경 비용을 먼저 검토합니다. JOIN이 많다는 이유만으로 무조건 테이블을 합치지는 않습니다.

## 직접 확인해 볼 내용

가상 유형 이름을 변경하고 JOIN으로 조회해 보겠습니다. 존재하지 않는 TypeId 등록 시 외래 키가 거부하는지도 확인합니다. 이후 발생 당시의 이름을 보존하는 이력 테이블을 별도로 설계해 보겠습니다.

## 관련 학습

[SQL JOIN](/portal/docs/database-join/) · [Transaction](/portal/docs/database-transaction/) · [Logging & History](/portal/docs/database-logging/)
