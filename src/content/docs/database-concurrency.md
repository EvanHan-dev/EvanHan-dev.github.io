---
title: "Concurrency Control — 동시에 변경되는 데이터 관리하기"
description: "동시 수정, 낙관적 동시성, 잠금 및 충돌 대응을 학습합니다."
---
## 이 내용을 공부하는 이유

두 화면에서 같은 설정을 조회한 뒤 각각 수정하면 나중에 저장한 값이 먼저 저장된 값을 덮어쓸 수 있습니다. 화면에서 정상적으로 저장되었다고 표시되더라도 다른 사용자의 변경 내용이 사라질 수 있습니다.

동시성 제어를 공부하는 이유는 여러 작업이 동일한 데이터에 접근할 때 어떤 변경을 허용하고 충돌을 어떻게 알려줄지 결정하기 위해서입니다.

## 무엇을 배울 수 있을까?

| 방식 | 고려할 점 |
|---|---|
| 비관적 동시성 | 잠금으로 경쟁을 제한하되 대기와 교착 상태를 고려 |
| 낙관적 동시성 | 저장 시 이전 버전이 유지되는지 확인 |
| 격리 수준 | 조회와 변경 사이에 허용되는 데이터 관찰 범위 |

프로그램 내부 lock은 해당 프로세스의 공유 상태를 보호하지만 여러 프로세스나 서버의 DB 변경을 모두 보호하지는 않습니다.

## 실무 적용: SQL Server rowversion

가상 Devices 테이블에 버전 열을 추가합니다.

```sql
ALTER TABLE Devices ADD Version ROWVERSION;

SELECT Id, Name, Status, Version
FROM Devices
WHERE Id = @Id;
```

조회한 버전을 매개변수로 전달하여 저장합니다.

```sql
UPDATE Devices
SET Status = @Status
WHERE Id = @Id AND Version = @ExpectedVersion;

SELECT @@ROWCOUNT AS AffectedRows;
```

변경 행이 0이라면 데이터 삭제 또는 버전 충돌 가능성을 확인해야 합니다. 성공한 경우에도 새로운 버전을 다시 조회하거나 OUTPUT INSERTED.Version으로 전달받아 화면의 기준을 갱신합니다. rowversion은 시간 정보가 아니라 변경을 구분하는 SQL Server의 바이너리 값입니다.

## 충돌이 발생했을 때 어떻게 할까?

먼저 최신 상태를 조회한 후 변경된 내용을 사용자에게 알려야 합니다. 기존 값을 무조건 다시 저장하면 동시성 제어를 도입한 의미가 사라집니다. 자동 재시도가 가능한 업무인지 판단하고, 외부 동작이 발생하는 작업은 무조건 재실행하지 않습니다.

## 직접 확인해 볼 내용

두 개의 테스트 연결에서 동일한 버전을 조회하고 차례로 수정해 보겠습니다. 첫 번째 수정 이후 두 번째 수정의 영향 행 수가 0이 되는지 확인합니다. 트랜잭션을 길게 유지했을 때 다른 작업의 대기 시간도 비교해 볼 수 있습니다.

## 관련 학습

[Transaction](/portal/docs/database-transaction/) · [멀티스레드](/portal/docs/csharp-concurrency/) · [Repository Pattern](/portal/docs/database-repository/)
