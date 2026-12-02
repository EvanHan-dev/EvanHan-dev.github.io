---
title: "Transaction — 여러 변경을 하나의 업무로 다루기"
description: "ACID, Commit, Rollback과 실패 시 일관성을 유지하는 방법을 학습합니다."
---
## 이 내용을 공부하는 이유

장비의 현재 상태를 변경한 뒤 이력까지 저장해야 하는 기능에서 두 번째 저장만 실패하면 현재 상태와 이력이 맞지 않을 수 있습니다. 각각의 SQL이 성공하는 것보다 하나의 업무가 일관되게 끝나는 것이 중요합니다.

## 무엇을 배울 수 있을까?

ACID는 원자성, 일관성, 격리성, 지속성을 의미합니다. 트랜잭션은 여러 변경을 하나의 처리 단위로 묶는 데 사용합니다. 격리 수준에 따라 동시에 실행되는 작업이 서로의 변경을 관찰하는 방식도 달라집니다.

## 실무 적용: 상태와 이력을 함께 저장

가상의 SQL Server 테이블 Devices와 DeviceEvents를 사용합니다. 호출자가 @Id와 @Status를 매개변수로 전달하는 학습용 배치입니다.

```sql
SET XACT_ABORT ON;

BEGIN TRY
    BEGIN TRANSACTION;

    UPDATE Devices
    SET Status = @Status
    WHERE Id = @Id;

    IF @@ROWCOUNT <> 1
        THROW 50001, 'Device not found', 1;

    INSERT INTO DeviceEvents (DeviceId, EventType, OccurredAt)
    VALUES (@Id, @Status, SYSUTCDATETIME());

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
```

이 예제는 자체 트랜잭션을 소유하는 최상위 배치로 사용합니다. 이미 외부 트랜잭션이 존재하는 경우에는 별도의 트랜잭션 소유권 정책이 필요합니다. DB와 장비 명령을 함께 되돌릴 수 있다는 의미는 아닙니다.

## 어디에 적용할 수 있을까?

작업 상태와 이력, 사용자 정보와 권한, 주문과 주문 상세처럼 업무상 함께 변경되어야 하는 데이터에 활용할 수 있습니다. C#에서는 같은 연결과 트랜잭션을 각 명령에 전달하고, 성공적인 Commit 이후에 메모리 상태를 갱신하는 것이 좋겠습니다.

외부 통신을 기다리는 동안 DB 트랜잭션을 오래 유지하면 다른 작업의 처리까지 지연될 수 있습니다. 서로 다른 시스템 간 일관성은 별도의 재처리 및 보상 정책으로 설계합니다.

## 직접 확인해 볼 내용

테스트 DB에서 이력 저장을 제약 조건 위반으로 실패시키고 현재 상태의 변경도 취소되는지 확인합니다. 연결 종료와 Commit 응답 유실의 경우에는 결과가 불명확할 수 있으므로 업무 식별자로 저장 상태를 다시 확인하는 방법을 고민해 보겠습니다.

## 관련 학습

[동시성 제어](/portal/docs/database-concurrency/) · [Repository](/portal/docs/database-repository/) · [Logging & History](/portal/docs/database-logging/)
