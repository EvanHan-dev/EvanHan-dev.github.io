---
title: "상태 머신 — 작업 흐름을 명확하게 표현하기"
description: "상태, 이벤트, 전이 조건을 구분하여 작업 진행과 장애를 관리하는 방법을 학습합니다."
---
## 이 내용을 공부하는 이유

작업 요청 여부, 진행 여부, 완료 여부를 각각 bool 변수로 관리하면 특정 상황에서 서로 모순된 상태가 만들어질 수 있습니다. 작업이 완료됐는데도 진행 중이라는 값이 남아 있거나 오류 이후 이전 작업을 다시 실행하는 등의 문제가 발생할 수 있습니다.

상태 머신을 공부하는 이유는 현재 상태에서 어떤 이벤트를 처리할 수 있는지 명확하게 정의하고, 예상하지 못한 상태 전이를 확인하기 위해서입니다.

## 무엇을 배울 수 있을까?

상태는 현재 작업이 어떤 단계에 있는지를 나타내고, 이벤트는 변화의 원인이 되는 입력을 의미합니다. 전이는 현재 상태와 이벤트에 따라 다음 상태를 결정하는 과정입니다. 가드 조건은 전이를 허용할 수 있는 추가 조건입니다.

다음은 실제 설비가 아닌 가상의 소프트웨어 작업 처리 예시입니다.

```text
Idle → Queued → Running → Completed
           │        │
           └──────→ Failed
```

| 현재 상태 | 이벤트 | 다음 상태 |
|---|---|---|
| Idle | Submit | Queued |
| Queued | Begin | Running |
| Running | Finish | Completed |
| Queued / Running | Fail | Failed |
| Completed / Failed | Archive | Idle |

그 외 조합은 허용하지 않습니다. 실제 설비에서는 작업 식별자, 인터락, 확인된 장비 상태와 승인된 복구 절차가 필요하며 아래 코드는 장비 제어에 사용하지 않습니다.

## 실무 적용: 순수 전이 규칙

상태를 변경하는 규칙과 외부 시스템에 명령을 보내는 코드를 분리하면 실제 장비 없이도 전이 로직을 테스트할 수 있습니다.

```csharp
public enum JobState
{
    Idle, Queued, Running, Completed, Failed
}

public enum JobEvent
{
    Submit, Begin, Finish, Fail, Archive
}

public static class JobTransitions
{
    public static JobState Next(JobState current, JobEvent input)
        => (current, input) switch
        {
            (JobState.Idle, JobEvent.Submit) => JobState.Queued,
            (JobState.Queued, JobEvent.Begin) => JobState.Running,
            (JobState.Running, JobEvent.Finish) => JobState.Completed,
            (JobState.Queued or JobState.Running, JobEvent.Fail)
                => JobState.Failed,
            (JobState.Completed or JobState.Failed, JobEvent.Archive)
                => JobState.Idle,
            _ => throw new InvalidOperationException(
                $"Invalid transition: {current} / {input}")
        };
}
```

Next는 입력값을 이용해 다음 상태만 반환합니다. 외부 시스템 접근, UI 수정, DB 저장을 직접 수행하지 않기 때문에 테스트가 간단해집니다.

실제 서비스에서는 단일 상태 소유자가 이벤트를 처리하고 이전 상태, 이벤트, 다음 상태, 작업 식별자와 처리 시각을 기록하도록 구성할 수 있습니다. 상태가 저장되지 않은 상태에서 외부 작업만 실행되거나 같은 이벤트를 반복 처리하는 경우도 별도로 고려해야 합니다.

## 어디에 적용할 수 있을까?

작업 스케줄러, 파일 전송, 주문 처리, 연결 상태 관리, UI 화면 흐름 등 단계가 명확한 기능에 적용할 수 있습니다. 상태와 규칙이 단순하다면 enum과 switch로도 충분합니다. 상태별 처리 로직이 커질 때 State 패턴을 검토하는 것이 좋겠습니다.

통신이 끊겼다가 다시 연결되었다고 해서 이전 업무 상태가 자동으로 복구되는 것은 아닙니다. 실제 상태를 확인하고 복구 조건을 만족하는지 검증해야 합니다.

## 직접 확인해 볼 내용

정상 전이와 허용되지 않은 전이, 중복 이벤트, 이전 작업의 지연 응답을 각각 테스트해 보겠습니다. 위 예제는 작업 ID를 검증하지 않으므로 지연 응답을 구분하는 로직은 별도의 서비스에서 추가해야 합니다.

[PLC Handshake Simulator](/portal/tools/#pio)는 신호 기반 상태 변화의 교육용 예시입니다. 실제 장비의 안전 제어를 대체하지 않습니다.

## 관련 학습

[디자인 패턴](/portal/docs/design-patterns/) · [멀티스레드](/portal/docs/csharp-concurrency/) · [PLC Integration](/portal/docs/plc/) · [AGV 운행 구성 사례](/portal/projects/agv-rollout/)
