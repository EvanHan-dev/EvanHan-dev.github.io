---
title: "통신 장애 대응 — 연결 복구와 업무 복구를 구분하기"
description: "Heartbeat, Timeout, Reconnect, 상태 동기화와 재시도 정책을 학습합니다."
---
## 이 내용을 공부하는 이유

통신이 끊어지면 다시 연결하는 기능부터 구현하게 됩니다. 하지만 이전 작업이 이미 처리되었는지, 응답만 유실되었는지 알 수 없는 경우가 있습니다. 연결만 복구하고 이전 명령을 다시 보내면 같은 작업이 중복으로 처리될 수 있습니다.

통신 장애 대응을 공부하는 목적은 장애 이후 프로그램이 어떤 상태에 있는지 확인하고, 무조건 정상 상태로 전환하지 않는 구조를 설계하는 것입니다.

## 무엇을 배울 수 있을까?

| 개념 | 확인할 내용 |
|---|---|
| Heartbeat | 상대가 응답 가능한 상태인지 |
| Timeout | 연결·요청·업무 완료의 시간 제한 |
| Reconnect | 연결이 끊어진 이후 재수립 |
| Backoff | 반복적인 재연결 시도 간격 조절 |
| Resynchronization | 재연결 이후 실제 업무 상태 확인 |

TCP keepalive, MQTT keep alive와 응용 프로그램 Heartbeat는 서로 다른 확인 범위를 갖습니다. 특정 계층의 응답이 정상이라고 해서 장비의 업무 상태까지 정상이라고 판단하지 않습니다.

## 실무 적용: 읽기 요청의 재시도

아래는 .NET 8과 Microsoft.Extensions.Logging.Abstractions를 사용하는 독립 학습 예제입니다. 재실행해도 업무에 부작용을 일으키지 않는 조회 요청에만 사용합니다. 실제 장비 명령의 재전송에는 사용하지 않습니다.

```csharp
using Microsoft.Extensions.Logging;

public interface IStatusQuery
{
    Task<string> ReadAsync(CancellationToken token);
}

public sealed class RetryingQuery(
    IStatusQuery query, ILogger<RetryingQuery> logger)
{
    public async Task<string> ReadAsync(CancellationToken token)
    {
        for (int attempt = 1; ; attempt++)
        {
            token.ThrowIfCancellationRequested();
            try
            {
                return await query.ReadAsync(token);
            }
            catch (IOException ex) when (attempt < 3)
            {
                int delayMs = 250 * (1 << (attempt - 1))
                    + Random.Shared.Next(0, 100);

                logger.LogWarning(ex,
                    "Read failed. Attempt={Attempt}, DelayMs={DelayMs}",
                    attempt, delayMs);

                await Task.Delay(delayMs, token);
            }
        }
    }
}
```

이 예제는 IOException 중 재시도 가능한 실패만 IStatusQuery에서 전달한다는 계약을 전제로 합니다. 실제 구현에서는 실패 유형을 더 세분화하고, 각 요청의 타임아웃과 전체 재시도 시간 한도를 설정합니다. 마지막 실패는 호출자에게 전달됩니다.

## 재연결 이후 확인할 내용

```text
연결 끊김 → 상태 Unknown → 제한된 재연결 시도
          → 연결 복구 → 상태 및 세션 확인
          → 업무 재개 가능 여부 판단
```

위 흐름은 개념적인 소프트웨어 상태입니다. 실제 장비는 승인된 복구 절차, 안전 조건 및 운영자 확인을 별도로 적용합니다.

연결 실패 시에는 오류 유형과 시각, 마지막 정상 수신 시각, 재시도 횟수를 기록합니다. 업무 장애 분석에는 작업 ID, 송신과 수신 결과, 상대의 처리 상태를 구분해서 남기는 것이 좋겠습니다.

## 직접 확인해 볼 내용

가상 조회 구현에서 첫 두 번은 IOException을 반환하고 세 번째에 성공하도록 만들어 재시도 횟수를 확인해 보겠습니다. 세 번 모두 실패하는 경우, 대기 중 취소하는 경우, 연결은 살아 있지만 업무 응답이 없는 경우도 각각 검증합니다.

## 관련 학습

조회와 달리 등록·변경 명령은 응답 유실 후 중복 실행을 검토해야 합니다. [멱등성 문서](/portal/docs/network-idempotency/)에서 키와 업무의 원자적 저장, 동시 요청과 결과 불확실 상태의 검증 계획을 확인하고, [관련 Blog](/blog/retrying-without-duplicates/)에서 설계 판단을 읽을 수 있습니다.

[TCP/IP](/portal/docs/network-tcp/) · [MQTT](/portal/docs/network-mqtt/) · [상태 머신](/portal/docs/design-state-machine/) · [AGV 사례 연구](/portal/projects/agv-rollout/)
