---
title: "Network & Protocols"
description: "TCP, UDP, MQTT와 메시지 프레이밍 및 연결 복구"
---
## 네트워크의 기본 개념

IP는 네트워크에서 패킷을 목적지로 전달하기 위한 주소 체계를 제공합니다. TCP와 UDP는 전송 계층에서 서로 다른 전달 특성을 제공합니다. MQTT와 HTTP는 이러한 전송 환경을 이용하는 응용 계층 프로토콜입니다.

| 기술 | 역할 | 주요 특징 |
|---|---|---|
| TCP | 바이트 스트림 전송 | 연결, 순서, 신뢰성 |
| UDP | 데이터그램 전송 | 메시지 경계 유지, 전달 및 순서 보장 없음 |
| MQTT | 발행·구독 메시지 전달 | Broker, Topic, QoS |
| HTTP | 요청·응답 인터페이스 | 메서드, 상태 코드, 헤더 |

TCP의 신뢰성이 업무 명령의 정확히 한 번 실행을 보장하는 것은 아닙니다. 응용 계층에서 작업 ID, 완료 응답 및 중복 처리 정책을 별도로 정의해야 합니다.

## TCP 연결과 메시지 경계

TCP 연결은 일반적으로 SYN, SYN-ACK, ACK 과정을 통해 수립됩니다. 연결 이후 송신한 데이터는 수신 측에서 바이트 스트림으로 읽습니다. 한 번의 Read가 하나의 완전한 메시지라는 가정은 성립하지 않습니다.

```text
보낸 메시지: [ABC] [DEF]
수신 예시 1: [A] [BCDEF]
수신 예시 2: [ABCDEF]
수신 예시 3: [ABCD] [EF]
```

메시지 경계를 찾는 규칙에는 고정 길이, 구분자, 길이 헤더 등이 있습니다. 프로토콜을 설계할 때 최대 크기, 문자 인코딩, 헤더의 바이트 순서 및 오류 처리 규칙을 명시합니다.

## 실무 예제: 길이 헤더 기반 프레임 수신

.NET 8 기준의 독립 예제입니다. 가상의 규격은 4바이트 Big Endian 길이 헤더와 최대 64 KiB의 본문으로 구성됩니다. 실제 장비 규격과 동일하지 않습니다.

```csharp
using System.Buffers.Binary;

public static class FrameReader
{
    private const int MaxFrameLength = 64 * 1024;

    public static async Task<byte[]> ReadAsync(
        Stream stream, CancellationToken cancellationToken)
    {
        byte[] header = new byte[4];
        await stream.ReadExactlyAsync(header, cancellationToken);

        int length = BinaryPrimitives.ReadInt32BigEndian(header);
        if (length <= 0 || length > MaxFrameLength)
            throw new InvalidDataException("Invalid frame length");

        byte[] payload = new byte[length];
        await stream.ReadExactlyAsync(payload, cancellationToken);
        return payload;
    }
}
```

ReadExactlyAsync는 필요한 바이트를 모두 읽거나 취소·오류·스트림 종료 시 예외를 발생시킵니다. 헤더 크기 검증 없이 수신 값을 이용해 메모리를 할당하면 과도한 할당 위험이 있습니다. 타임아웃은 호출자에서 취소 토큰으로 관리합니다.

프레임 읽기 도중 취소되거나 연결이 끊겼다면 이전 프레임의 일부가 소비되었을 수 있습니다. 이 경우 해당 연결을 폐기하고 다시 연결하는 전략이 안전합니다.

## MQTT의 발행·구독 구조

```text
Publisher → Broker → Subscriber A
                   → Subscriber B
```

발행자는 특정 Topic으로 메시지를 전송합니다. Broker는 해당 토픽을 구독하는 클라이언트에게 메시지를 전달합니다.

QoS 0은 최대 한 번, QoS 1은 최소 한 번, QoS 2는 MQTT 프로토콜 수준에서 정확히 한 번 전달을 위한 절차를 제공합니다. 업무 처리의 중복 방지는 여전히 별도 설계가 필요합니다. Retained Message는 마지막으로 보존된 메시지를 새 구독자가 수신할 수 있게 하는 기능이며 실시간 상태와 혼동하지 않아야 합니다.

## 연결 상태와 장애 복구

연결 상태는 단순한 소켓 연결 여부와 실제 업무 메시지의 정상 처리 여부를 구분합니다. 연결 이후 구독 등록, 장비 상태 동기화, 응답 확인이 필요할 수 있습니다.

| 장애 | 확인 내용 |
|---|---|
| 연결 실패 | 주소, 포트, 인증, 네트워크 경로 |
| 응답 없음 | 상대 처리 상태, 요청 ID, 시간 제한 |
| 메시지 누락·중복 | 프로토콜 정책, 작업 식별자, 처리 기록 |
| 재연결 반복 | 네트워크 상태, 지수 백오프, 재시도 제한 |
| 잘못된 값 수신 | 프레임 경계, 인코딩, 버전 및 데이터 형식 |

재연결 이후 장비의 실제 작업 상태를 확인하기 전에 이전 명령을 무조건 재전송하지 않습니다.

## 검증 및 실습

메모리 스트림과 분할 읽기를 흉내 내는 테스트 스트림으로 헤더 분할, 본문 분할, 여러 프레임의 연속 수신, 길이 오류, 중간 연결 종료를 검증합니다. 네트워크 로그에는 방향, 작업 ID, 메시지 종류, 길이, 소요 시간과 오류 유형을 남기며 자격 증명은 제외합니다.

[ASCII Converter](/portal/tools/#ascii)로 문자열과 바이트 표현을 비교해 보세요. 연습: 헤더가 00 00 00 03이고 본문이 41 42 43이면 프레임의 의미는 무엇일까요?

## 관련 문서

- [C# 비동기 프로그래밍](/portal/docs/csharp/)
- [PLC Integration](/portal/docs/plc/)
- [AGV 프로젝트: 메시지 연계 및 장애 분석](/portal/projects/agv-rollout/)

## 통신을 단계별로 학습하기

- [OSI 7 Layer — 통신 장애의 범위를 좁히기](/portal/docs/network-osi/) — 계층별 역할, IP, 포트 및 응용 메시지
- [TCP/IP — 연결이 정상이라는 의미](/portal/docs/network-tcp/) — 연결 수립, 메시지 경계 및 UDP 비교
- [Socket Programming — 송수신 기능 분리](/portal/docs/network-socket/) — C# 로컬 Echo 서버와 Client, 프레임 송수신
- [MQTT — 메시지의 발행과 구독](/portal/docs/network-mqtt/) — Broker, Topic, QoS, 세션 및 중복 처리
- [REST API — 요청과 응답의 책임](/portal/docs/network-rest/) — HTTP 메서드, 상태 코드, JSON 및 API 서비스
- [통신 장애 대응 — 연결 복구와 업무 복구](/portal/docs/network-recovery/) — Heartbeat, Timeout, Backoff, 상태 동기화
