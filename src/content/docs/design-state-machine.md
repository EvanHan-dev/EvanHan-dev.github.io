---
title: "상태 머신 — 작업 흐름을 명확하게 표현하기"
description: "상태·이벤트 전이 표와 25개 조합 검사, 중복 및 지연 이벤트의 경계를 C#으로 확인합니다."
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

## 전이 표를 실행 검사로 연결하기

위 전이 규칙을 [공개 C# 소스](/examples/job_transitions.cs)에 포함하고 추가 패키지 없는 .NET 10 프로젝트로 컴파일했습니다. 문서의 Next와 동일한 허용 규칙을 사용하며, 검사는 기대 전이 표를 별도로 정의합니다. 행은 현재 상태, 열은 입력 이벤트입니다. `거절`은 InvalidOperationException을 의미합니다.

| 상태 / 입력 | Submit | Begin | Finish | Fail | Archive |
|---|---|---|---|---|---|
| Idle | Queued | 거절 | 거절 | 거절 | 거절 |
| Queued | 거절 | Running | 거절 | Failed | 거절 |
| Running | 거절 | 거절 | Completed | Failed | 거절 |
| Completed | 거절 | 거절 | 거절 | 거절 | Idle |
| Failed | 거절 | 거절 | 거절 | 거절 | Idle |

정의된 상태와 이벤트를 `Enum.GetValues<T>()`로 순회하여 25개 쌍을 확인합니다. 7개 허용 쌍은 목적 상태가 표와 같은지, 나머지 18개는 예외로 거절되는지 검사합니다. enum 멤버를 추가하면 기대 표와 새 입력의 의미도 함께 검토합니다. 이 행렬은 가드·작업 ID·외부 동작을 포함하지 않는 현재 모델에 한정됩니다.

`(JobState)999`처럼 멤버가 아닌 값도 enum 변수에 들어올 수 있습니다. 이번 Next의 마지막 분기는 이런 입력도 거절합니다. 외부 숫자를 enum으로 변환하는 경계에서는 [Enum.IsDefined를 포함한 공식 지침](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/builtin-types/enum)을 검토합니다. [switch 식](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/operators/switch-expression)의 기본 분기를 단순히 현재 상태 반환으로 바꾸면 잘못된 입력을 놓칠 수 있으므로, 거절·무시 정책을 명시해야 합니다.

### 실행 방법과 관찰 결과

저장소에서 다음 명령으로 실행합니다. 프로젝트는 public/examples의 소스를 직접 컴파일합니다. 파일만 사용하는 경우 `dotnet new console --framework net10.0`으로 만든 별도 프로젝트의 Program.cs를 공개 소스로 교체합니다.

```sh
dotnet run --project examples/job-transitions/TransitionChecks.csproj --configuration Release
```

SDK 10.0.401 / Runtime 10.0.12에서 컴파일하고 다음 6개 검사를 통과했습니다. Require·Reject 도우미는 기대 상태나 예외가 다르면 실행을 실패시킵니다.

| 검사 | 결과 |
|---|---|
| 정상 생명주기 | Submit → Begin → Finish → Archive 후 Idle |
| Queued·Running의 Fail | Failed로 이동, Submit 거절, Archive 후 Idle |
| 전체 상태·이벤트 조합 | 7개 허용 / 18개 거절 |
| 정의되지 않은 상태·이벤트 값 999 | 예외로 거절 |
| Completed의 중복 Finish | 예외로 거절 |
| Archive 후 새 Running의 이전 작업 Finish 가정 | Completed로 이동하여 식별자 없는 모델의 한계 확인 |

마지막 검사는 입력에 작업 ID가 없으므로 새 작업과 이전 작업의 완료를 구분할 수 없음을 재현합니다. 지연 이벤트를 안전하게 처리한 구현이 아닙니다. 이벤트 식별자·작업 세대·상태 버전을 검증하는 서비스는 별도로 구현하고 검사해야 합니다. [Blog의 검증 과정](/blog/state-transition-tests/)에서 이 차이를 설명합니다.

실제 서비스는 상태 판단과 저장을 단일 소유자에게 맡기거나 동시 변경을 제어합니다. 로그에는 이전 상태·입력·다음 상태 또는 거절 사유·작업 ID·시각을 연계하고 민감한 전체 페이로드를 기본 기록하지 않습니다. 저장과 외부 동작 사이의 실패는 트랜잭션 경계와 복구 정책의 문제로 따로 다룹니다. 단위 검사만으로 장비 안전성·DB 영속화·전달 보장·동시 실행·성능을 검증한 것은 아닙니다.

[Software design & reliability](/portal/learn/#path-3) 학습 경로에서 이 문서를 연결합니다. [전체 실행 프로젝트](https://github.com/EvanHan-dev/EvanHan-dev.github.io/tree/main/examples/job-transitions)를 함께 사용할 수 있습니다.

## 어디에 적용할 수 있을까?

작업 스케줄러, 파일 전송, 주문 처리, 연결 상태 관리, UI 화면 흐름 등 단계가 명확한 기능에 적용할 수 있습니다. 상태와 규칙이 단순하다면 enum과 switch로도 충분합니다. 상태별 처리 로직이 커질 때 State 패턴을 검토하는 것이 좋겠습니다.

통신이 끊겼다가 다시 연결되었다고 해서 이전 업무 상태가 자동으로 복구되는 것은 아닙니다. 실제 상태를 확인하고 복구 조건을 만족하는지 검증해야 합니다.

## 직접 확인해 볼 내용

정상 전이와 허용되지 않은 전이, 중복 이벤트, 이전 작업의 지연 응답을 각각 테스트해 보겠습니다. 위 예제는 작업 ID를 검증하지 않으므로 지연 응답을 구분하는 로직은 별도의 서비스에서 추가해야 합니다.

[PLC Handshake Simulator](/portal/tools/#pio)는 신호 기반 상태 변화의 교육용 예시입니다. 실제 장비의 안전 제어를 대체하지 않습니다.

## 관련 학습

[디자인 패턴](/portal/docs/design-patterns/) · [멀티스레드](/portal/docs/csharp-concurrency/) · [PLC Integration](/portal/docs/plc/) · [AGV 운행 구성 사례](/portal/projects/agv-rollout/)
