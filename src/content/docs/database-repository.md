---
title: "Repository Pattern — 데이터 접근의 책임을 분리하기"
description: "서비스가 데이터 저장 방식에 종속되지 않도록 조회 계약과 구현을 구성합니다."
---
## 이 내용을 공부하는 이유

ViewModel에서 SQL을 직접 작성하면 화면이 변경될 때 데이터 접근 코드까지 영향을 받을 수 있습니다. 반대로 Repository에 모든 업무 판단을 넣으면 UI는 분리되더라도 중요한 규칙을 테스트하기 어려워질 수 있습니다.

Repository를 공부하는 목적은 데이터 접근 책임을 어디까지 분리할지 생각하는 데 있습니다.

## 실무 적용: 서비스와 저장소의 경계

```text
ViewModel → DeviceService → IDeviceRepository
                                ↑
                         DB 구현 / Fake 구현
```

가상의 조회 업무를 .NET 8에서 작성해 보겠습니다. 아래 예제는 DB 없이 서비스의 조회 계약을 확인하기 위한 코드입니다.

```csharp
public sealed record DeviceInfo(int Id, string Status);

public interface IDeviceRepository
{
    Task<DeviceInfo?> FindAsync(int id, CancellationToken token);
}

public sealed class DeviceService(IDeviceRepository repository)
{
    public Task<DeviceInfo?> FindAsync(int id, CancellationToken token)
    {
        if (id <= 0)
            throw new ArgumentOutOfRangeException(nameof(id));

        return repository.FindAsync(id, token);
    }
}

public sealed class FakeDeviceRepository : IDeviceRepository
{
    public Task<DeviceInfo?> FindAsync(int id, CancellationToken token)
    {
        token.ThrowIfCancellationRequested();
        return Task.FromResult<DeviceInfo?>(
            id == 1 ? new DeviceInfo(id, "Idle") : null);
    }
}
```

서비스는 업무 입력을 검증하고 Repository는 조회 책임을 담당합니다. 실제 구현에서 발생한 DB 오류는 호출자에게 전달하며 애플리케이션 경계에서 로그와 사용자 상태를 처리합니다.

## 어디까지 공통화할까?

모든 테이블을 Generic Repository 하나로 처리하는 것이 항상 적절하지는 않습니다. 복잡한 조회, 여러 테이블의 동시 변경, 권한 정책처럼 업무별 차이가 있는 기능에는 목적이 드러나는 계약이 더 읽기 쉬울 수 있습니다.

Repository마다 연결을 독립적으로 관리할 경우 여러 저장소의 작업을 하나의 트랜잭션으로 묶기 어렵습니다. 필요한 경우 업무 단위에서 연결과 트랜잭션을 관리하는 구현을 검토합니다.

## 직접 확인해 볼 내용

Fake 구현을 사용해 정상 조회, 데이터 없음, 잘못된 ID와 취소를 확인합니다. 이후 [Dapper 예제](/portal/docs/database-dapper/)를 참고해 실제 저장소를 구현하고 동일한 계약을 유지하는지 검증해 보겠습니다.

## 관련 학습

[의존성 주입](/portal/docs/design-di/) · [SOLID](/portal/docs/design-solid/) · [Transaction](/portal/docs/database-transaction/)
