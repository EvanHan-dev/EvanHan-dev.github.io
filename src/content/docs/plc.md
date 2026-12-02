---
title: "PLC Integration"
description: "입출력 신호, Handshake, 인터락과 장애 대응"
---
## PLC와 상위 시스템의 역할

PLC는 현장의 입출력과 제어 로직을 처리하는 산업용 제어기입니다. 상위 소프트웨어는 장비 상태를 관찰하고 합의된 명령 및 데이터 인터페이스를 통해 작업을 관리할 수 있습니다.

PLC와 PC가 동일한 장비를 제어한다면 어느 쪽이 어떤 상태의 소유자인지 먼저 합의해야 합니다. 상위 시스템의 논리 조건은 안전 PLC나 물리 안전 회로를 대신하지 않습니다.

## PIO와 Handshake

PIO는 이 문서에서 장치 사이의 입출력 신호 연계를 뜻합니다. Handshake는 작업 요청과 수락, 완료 등을 교환하여 상대 장비의 상태를 확인하는 방식입니다.

다음은 이해를 위한 가상 신호 정의입니다. 실제 주소, 신호 방향, 타이밍, 초기화 및 오류 복구 순서는 장비별 사양서에 따릅니다.

| 예시 신호 | 의미 |
|---|---|
| Request | 상위 시스템의 작업 요청 |
| Ack | 장비가 요청을 수락했음을 표시 |
| Complete | 작업 완료를 알림 |
| Reset | 합의된 절차에 따른 초기화 |
| Fault | 장비 이상 상태 |

```text
Idle → Request → Ack → Complete → Reset → Idle
             ↘ Timeout / Fault → 확인 및 복구 절차
```

## 상태 전이와 타임아웃

수신 신호에 따라 상태를 변경하되, 현재 상태에서 허용된 전이만 수행해야 합니다. 단순히 특정 비트가 켜졌다는 이유로 완료 상태를 판단하면 이전 작업의 신호를 새 작업의 완료로 오해할 수 있습니다.

아래 코드는 실제 PLC 쓰기를 하지 않는 읽기 전용 교육 예시입니다. 실제 장비 안전 제어에 사용하지 않습니다.

```csharp
public enum Observation
{
    Unknown, Idle, WaitingForAck, Accepted, Completed, Invalid, Fault
}

public sealed record SignalSnapshot(
    bool Request, bool Ack, bool Complete, bool Fault, bool IsFresh);

public static class SignalObserver
{
    public static Observation Interpret(SignalSnapshot s)
    {
        if (!s.IsFresh) return Observation.Unknown;
        if (s.Fault) return Observation.Fault;
        return (s.Request, s.Ack, s.Complete) switch
        {
            (false, false, false) => Observation.Idle,
            (true, false, false) => Observation.WaitingForAck,
            (true, true, false) => Observation.Accepted,
            (true, true, true) => Observation.Completed,
            _ => Observation.Invalid
        };
    }
}
```

이 코드는 특정 순간의 가상 신호 조합만 해석합니다. 실제 상태 머신은 이전 상태, 작업 ID, 타임아웃, 통신 신선도 및 복구 정책까지 별도로 고려해야 합니다.

## 인터락과 동작 허용 조건

인터락은 다음 동작의 조건을 제한합니다. 공정 준비 상태, 장비 점유, 작업 진행 여부 등 여러 조건을 확인할 수 있습니다. 통신 실패 상태를 false 또는 정상 상태로 처리하는 것은 위험하므로 Unknown을 별도 상태로 관리합니다.

설비의 안전 인터락 설계 및 실제 동작 변경은 담당 엔지니어와 승인된 시험 절차를 통해 검증해야 합니다.

## 실무 장애 분석

| 증상 | 분석 방향 |
|---|---|
| 요청 후 응답 없음 | 상대 상태, 수신 신선도, 요청 및 응답 규격 확인 |
| 완료 신호가 계속 유지됨 | 이전 작업 종료·초기화 조건 확인 |
| 간헐적 대기 증가 | 상태 전이 시각과 공정 조건을 시간순으로 비교 |
| 연결 복구 후 상태 불일치 | 양쪽 실제 상태와 작업 식별자 재확인 |

로그는 작업 ID, 신호의 이전·현재 상태, 발생 시각, 상태 전이 결과를 기록합니다. 알람의 발생과 해제, 운영자의 승인 및 복구 절차를 구분합니다.

## 검증 및 실습

[PLC Handshake Simulator](/portal/tools/#pio)에서 가상 요청·응답·완료 흐름과 타임아웃을 확인할 수 있습니다. 이 도구는 학습용이며 실제 PLC와 연결되지 않습니다.

검증할 경우의 수: 정상 순서, 응답 지연, 완료 신호 누락, 통신 단절, 중복 요청 및 초기화 불일치. 실제 장비에 적용하기 전에는 승인된 테스트 환경에서 확인합니다.

## 관련 문서

- [Network & Protocols: 메시지 전송](/portal/docs/network/)
- [AGV 프로젝트: PIO 협의와 운행 로직 구성 사례](/portal/projects/agv-rollout/)
- [System Architecture](/portal/docs/architecture/)
