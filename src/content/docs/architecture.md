---
title: "System Architecture"
description: "계층 분리, 인터페이스, 의존성 주입과 테스트 가능한 설계"
---
## 아키텍처는 무엇을 해결하는가

아키텍처는 코드의 폴더를 예쁘게 정리하는 것이 아니라 변경의 영향 범위와 시스템의 책임을 결정하는 설계입니다. 장비 통신 방식이 변경되어도 UI를 고치지 않아야 하고, 업무 정책을 테스트하기 위해 실제 장비가 항상 필요하지 않아야 합니다.

## 계층별 책임

| 계층 | 책임 | 피할 구조 |
|---|---|---|
| UI | 표시, 입력, 사용자 명령 | 장비 통신 직접 호출 |
| Application / Service | 업무 흐름, 정책, 상태 관리 | UI 요소 직접 참조 |
| Device / Infrastructure | 통신, DB 및 외부 시스템 연계 | 화면 정책 포함 |
| Domain | 핵심 모델과 규칙 | 특정 UI 및 외부 SDK에 강하게 의존 |

```text
UI → Application service → IDeviceReader
                             ↑ 구현
                        Device adapter
                             또는 Fake adapter
```

실행 중 서비스는 장치에 요청하지만, 코드의 의존성은 인터페이스를 중심으로 정리합니다. 인터페이스는 교체와 테스트에 의미가 있는 경계에 도입합니다.

## 실무 예제: 인터페이스와 의존성 주입

.NET 8 및 Microsoft.Extensions.Logging.Abstractions 기준 예제입니다. 서비스는 장비의 상태를 읽되 실제 통신 방식에 의존하지 않습니다.

```csharp
using Microsoft.Extensions.Logging;

public sealed record DeviceState(bool IsConnected, string Status);

public interface IDeviceReader
{
    Task<DeviceState> ReadAsync(CancellationToken token);
}

public sealed class DeviceStatusService(
    IDeviceReader device,
    ILogger<DeviceStatusService> logger)
{
    public async Task<DeviceState> ReadAsync(CancellationToken token)
    {
        try
        {
            return await device.ReadAsync(token);
        }
        catch (OperationCanceledException) when (token.IsCancellationRequested)
        {
            throw;
        }
        catch (IOException ex)
        {
            logger.LogWarning(ex, "Device read failed");
            return new DeviceState(false, "Unknown");
        }
    }
}

public sealed class FakeDeviceReader : IDeviceReader
{
    public Task<DeviceState> ReadAsync(CancellationToken token)
    {
        token.ThrowIfCancellationRequested();
        return Task.FromResult(new DeviceState(true, "Idle"));
    }
}
```

실제 DeviceReader는 별도로 구현합니다. Microsoft.Extensions.DependencyInjection을 사용한다면 구성 루트에서 인터페이스와 구현체를 등록하고 서비스에 생성자 주입합니다. FakeDeviceReader는 테스트 전용입니다.

## 설계 패턴의 선택

| 패턴 | 적합한 문제 |
|---|---|
| Adapter | 다른 장비 또는 외부 API 인터페이스 통합 |
| Strategy | 조건별 정책이나 알고리즘 교체 |
| State | 현재 상태에 따라 허용되는 동작 변경 |
| Repository | 영속성 접근과 업무 처리 분리 |
| Observer | 상태 변화 구독 및 전달 |

패턴 자체가 목표는 아닙니다. 구현체 하나뿐인 작은 기능에는 과도한 계층이 오히려 유지보수를 어렵게 할 수 있습니다.

## 운영 안정성 설계

- 상태 소유자를 하나로 정하고, 여러 스레드에서 수정해야 한다면 동기화 정책을 정의합니다.
- 오류 유형과 복구 가능한 조건을 구분합니다.
- 재시도와 타임아웃의 주체를 정해 중복 재시도를 방지합니다.
- 로그에 작업 ID, 상태 전이, 결과 및 오류 유형을 포함합니다.
- 종료 시 취소 요청과 자원 해제 순서를 명시합니다.

장비가 연결되어 있다는 사실만으로 실제 업무 수행이 가능한 상태라고 판단하지 않습니다.

## 검증 및 연습 문제

Fake 구현으로 정상, 통신 장애, 취소, 지연을 재현합니다. 서비스가 IOException을 Unknown 상태로 변환하는지, 취소를 상위 호출자에게 전달하는지 확인합니다. 실제 연결을 사용하는 통합 테스트는 별도로 구성합니다.

연습: 두 종류의 외부 장치를 하나의 서비스에서 지원하려면 어떤 인터페이스가 필요한가요? 장치별 차이와 공통 업무 정책을 구분해서 설계해 보세요.

## 관련 문서

- [C# 비동기 프로그래밍](/portal/docs/csharp/)
- [WPF & MVVM](/portal/docs/wpf/)
- [Database & SQL](/portal/docs/database/)
- [Architecture 라이브러리](/portal/architecture/)

## 설계 역량을 확장하기 위한 학습

- [SOLID — 변경의 영향 범위를 줄이는 설계](/portal/docs/design-solid/) — 다섯 가지 원칙, 책임 분리 및 변경 범위
- [디자인 패턴 — 문제에 맞는 구조](/portal/docs/design-patterns/) — Adapter, Strategy, Factory, Observer, State
- [Dependency Injection — 객체 생성과 사용 분리](/portal/docs/design-di/) — 생성자 주입, DI 컨테이너와 객체 수명 관리
- [멀티스레드 — 공유 상태와 실행 흐름](/portal/docs/csharp-concurrency/) — lock, SemaphoreSlim, 스냅샷, UI 스레드
- [상태 머신 — 작업 흐름을 명확하게](/portal/docs/design-state-machine/) — 상태, 이벤트, 전이 및 검증
