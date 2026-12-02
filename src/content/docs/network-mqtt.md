---
title: "MQTT — 메시지의 발행과 구독을 분리하기"
description: "Broker, Topic, QoS, 세션 및 업무 응답을 실제 연계 문제에 연결합니다."
---
## 이 내용을 공부하는 이유

관제 프로그램에서 여러 장비의 상태를 수집한다고 가정하겠습니다. 각 장비가 모든 상태 소비자의 주소를 알고 있어야 한다면 화면이나 로그 서비스가 추가될 때 통신 구조도 변경될 수 있습니다. MQTT를 공부하는 이유는 메시지를 보내는 쪽과 사용하는 쪽을 분리하고, 전달이 실패하거나 중복되는 상황을 이해하기 위해서입니다.

## 무엇을 배울 수 있을까?

| 개념 | 적용할 수 있는 상황 |
|---|---|
| Broker | 여러 클라이언트 간 메시지 전달 중개 |
| Publish | 특정 Topic으로 상태나 이벤트 발행 |
| Subscribe | 필요한 Topic의 메시지 수신 |
| Topic | 메시지를 업무별 또는 장치별로 분류 |
| QoS | 필요한 전달 보장 수준 선택 |
| Retain | 마지막 보존 메시지를 새 구독자에게 전달 |

예를 들어 다음은 실제 현장과 무관한 가상 토픽입니다.

```text
demo/device/A/state      → 상태 정보
demo/device/A/event      → 발생한 이벤트
demo/device/A/request    → 가상 작업 요청
demo/device/A/result     → 가상 업무 처리 결과
```

발행자는 Broker에 메시지를 보내고 Broker는 구독 조건에 해당하는 클라이언트에게 전달합니다. 발행자가 상대의 업무 처리를 직접 확인하는 구조는 아닙니다.

## 실무 적용: 전달 보장과 중복 처리

QoS 0은 최대 한 번, QoS 1은 최소 한 번, QoS 2는 MQTT 프로토콜 수준에서 정확히 한 번 전달을 위한 절차입니다. QoS 1에서는 중복 메시지가 발생할 수 있으며 QoS 2도 업무의 DB 저장이나 외부 동작이 정확히 한 번 실행된다는 보장은 아닙니다.

가상의 이벤트를 표시하는 서비스에서 중복된 이벤트 ID를 확인하는 예제를 작성해 보겠습니다.

```csharp
public sealed record DeviceEvent(string Id, string State);

public sealed class EventCounter
{
    private readonly object _gate = new();
    private readonly HashSet<string> _seen = new();
    private int _count;

    public bool Observe(DeviceEvent message)
    {
        lock (_gate)
        {
            if (!_seen.Add(message.Id))
                return false;

            _count++;
            return true;
        }
    }

    public int Count
    {
        get { lock (_gate) return _count; }
    }
}
```

이 예제는 동일 프로세스의 가상 이벤트 집계만 담당합니다. 실제 작업 중복 방지는 영속적인 작업 식별자, 저장과 처리의 일관성, 보존 기간 및 재시작 이후의 정책을 포함해야 합니다. 위 HashSet은 실습 중에만 사용하며 운영 환경에서 무제한으로 증가하도록 두지 않습니다.

## 연결과 구독은 구분해야 한다

Broker에 연결된 이후에도 구독 등록이 실패할 수 있습니다. 연결이 복구되었을 때는 세션이 유지되었는지, 필요한 구독이 존재하는지 확인해야 합니다. Retained Message가 최근의 실제 상태를 의미하지 않을 수도 있으므로 데이터의 발생 시각과 신선도를 확인합니다.

## 어디에 적용할 수 있을까?

장비 상태 모니터링, IoT, 서비스 간 이벤트 전달 및 비동기 데이터 연계에 활용할 수 있습니다. 프로젝트에서 경험했던 MQTT 메시지 연계 문제는 [AGV 사례 연구](/portal/projects/agv-rollout/)에서 확인할 수 있습니다. 실제 프로젝트의 내부 토픽이나 장치 설정은 공개하지 않습니다.

## 직접 확인해 볼 내용

승인된 로컬 테스트 Broker에서 발행자와 구독자를 분리하고 서로 다른 Topic을 구독해 보겠습니다. 이후 동일한 가상 이벤트를 두 번 전달하여 중복 처리 여부를 확인하고, Broker 연결과 응용 프로그램 처리 결과를 별도의 로그로 기록해 봅니다.

## 관련 학습

[OSI 7 Layer](/portal/docs/network-osi/) · [Event](/portal/docs/csharp-event/) · [통신 장애 대응](/portal/docs/network-recovery/)
