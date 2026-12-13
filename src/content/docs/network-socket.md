---
title: "Socket Programming — 송수신 기능을 분리하기"
description: "C# Echo와 Python 길이 프레임으로 분할 수신, EOF와 잘못된 헤더를 검증합니다."
---
## 연결 관리와 프레임 해석

Socket 통신에서는 연결 관리, 바이트 송수신, 메시지 해석과 업무 처리를 구분합니다. 한 번의 읽기가 완전한 메시지를 반환한다는 가정 없이, 프로토콜 규칙에 맞게 헤더와 본문을 복원해야 합니다.

## C# 로컬 Echo의 구성

TcpListener는 연결 요청을 수락하고 TcpClient는 TCP 연결을 관리합니다. NetworkStream은 연결된 상대와 바이트 스트림을 읽고 쓰는 기능을 제공합니다. 아래 실습은 .NET 8 콘솔 환경에서 Loopback 주소만 사용하는 단일 요청 교육 예제입니다. 실제 장비와 연결하지 않습니다.

## 실습: 길이 헤더 기반 Echo

[Network & Protocols](/portal/docs/network/)에 정의된 4바이트 길이 헤더 규격을 사용합니다. 송신 클래스와 수신 클래스는 별도로 구성하고 호출자가 연결 수명과 취소를 관리합니다.

```csharp
using System.Buffers.Binary;

public static class FrameWriter
{
    public static async Task WriteAsync(
        Stream stream, byte[] payload, CancellationToken token)
    {
        if (payload.Length is <= 0 or > 65536)
            throw new ArgumentOutOfRangeException(nameof(payload));

        byte[] header = new byte[4];
        BinaryPrimitives.WriteInt32BigEndian(header, payload.Length);
        await stream.WriteAsync(header, token);
        await stream.WriteAsync(payload, token);
    }
}
```

다음은 FrameReader와 FrameWriter를 이용한 로컬 실습용 진입점입니다. 위 송신 클래스와 기존 수신 예제를 각각 별도 파일로 준비합니다.

```csharp
using System.Net;
using System.Net.Sockets;
using System.Text;

using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
var token = cts.Token;
var listener = new TcpListener(IPAddress.Loopback, 0);
listener.Start();

async Task ServeOnceAsync()
{
    using var peer = await listener.AcceptTcpClientAsync(token);
    using var stream = peer.GetStream();
    var request = await FrameReader.ReadAsync(stream, token);
    await FrameWriter.WriteAsync(stream, request, token);
}

Task server = ServeOnceAsync();
try
{
    int port = ((IPEndPoint)listener.LocalEndpoint).Port;
    using var client = new TcpClient();
    await client.ConnectAsync(IPAddress.Loopback, port, token);
    using var stream = client.GetStream();

    await FrameWriter.WriteAsync(
        stream, Encoding.UTF8.GetBytes("HELLO"), token);
    var response = await FrameReader.ReadAsync(stream, token);
    Console.WriteLine(Encoding.UTF8.GetString(response));
    await server;
}
catch (Exception ex)
{
    Console.Error.WriteLine(ex.GetType().Name);
    throw;
}
finally
{
    cts.Cancel();
    listener.Stop();
    try { await server; }
    catch (Exception ex)
    {
        Console.Error.WriteLine("Server ended: " + ex.GetType().Name);
    }
}
```

이 코드는 한 연결에서 한 요청만 처리하는 예제입니다. 여러 Client를 지원하려면 연결별 수명, 동시 처리 한도, 송신 직렬화, 예외 관찰 및 종료 정책을 별도로 구성해야 합니다. 여러 작업이 같은 스트림에 동시에 헤더와 본문을 쓰면 프레임이 섞일 수 있습니다.

## Python으로 분할 읽기 검증하기

Python 3.12와 표준 라이브러리만 사용하는 [전체 소스](/examples/tcp_framing.py)입니다. 앞선 C# 예제와 같은 유효 범위의 길이 규격을 사용합니다. 헤더는 4바이트 Big Endian이며 헤더 자체를 제외한 본문의 바이트 수를 기록합니다. 0바이트와 65,536바이트 초과 본문은 허용하지 않습니다.

Python의 `struct.pack("!I", length)`는 이 예제에서 4바이트 부호 없는 길이를 기록합니다. C# 예제는 signed Int32로 읽지만, 양쪽 모두 허용하는 1~65,536 범위의 바이트 표현은 같습니다. 길이 범위를 벗어난 값은 각 구현에서 거절해야 합니다. 바이트 순서 규칙은 [struct 공식 문서](https://docs.python.org/3.12/library/struct.html#byte-order-size-and-alignment)를 확인합니다.

### 필요한 바이트를 반복해서 읽기

전체 소스의 `_read_exact()`는 아직 읽지 못한 크기만 `recv()`에 요청합니다. 반환값이 짧으면 남은 크기를 다시 읽습니다.

```python
def _read_exact(peer, count, *, allow_eof=False):
    data = bytearray()
    while len(data) < count:
        chunk = peer.recv(count - len(data))
        if not chunk:
            if allow_eof and not data:
                return None
            raise TruncatedFrame(f"Expected {count} bytes, received {len(data)}")
        data.extend(chunk)
    return bytes(data)
```

`recv(n)`은 최대 n바이트를 읽으며 필요한 크기를 반드시 채워주지는 않습니다. 빈 바이트 반환은 데이터가 아직 없다는 신호가 아니라 스트림의 수신 종료입니다. 이 계약은 [Python Socket HOWTO](https://docs.python.org/3.12/howto/sockets.html#using-a-socket)를 기준으로 합니다.

### 헤더 검사 후 본문 읽기

```python
def read_frame(peer):
    header = _read_exact(peer, 4, allow_eof=True)
    if header is None:
        return None
    length = struct.unpack("!I", header)[0]
    if not 1 <= length <= MAX_PAYLOAD:
        raise InvalidFrame("Length outside 1..65536 bytes")
    return _read_exact(peer, length)
```

위 코드는 전체 소스 중 수신 부분입니다. `struct`, `MAX_PAYLOAD`, 예외 클래스 정의까지 포함한 파일을 함께 사용합니다. 유효한 길이인지 확인한 뒤 본문을 읽으므로 잘못된 헤더 때문에 대용량 본문 버퍼를 먼저 만들지 않습니다. `encode_frame()`은 송신 데이터가 bytes인지 확인하고 같은 길이 제한을 적용합니다.

다음 프레임을 읽기 전 EOF는 `None`으로 반환합니다. 헤더나 본문 일부를 받은 뒤 EOF라면 `TruncatedFrame`입니다. 기존 C#의 `ReadExactlyAsync()` 예제는 새 헤더 앞의 종료도 예외로 전달하므로, 반환 계약을 섞어 사용하지 않습니다. 연결을 계속 읽는 루프에서는 종료 계약을 하나로 정해야 합니다.

문자열은 프레임을 완성한 뒤 디코딩합니다. 예를 들어 `"한글".encode("utf-8")`는 6바이트이며, 한 바이트씩 수신해도 전체 본문을 모은 뒤 디코딩하면 문자 경계가 깨지지 않습니다. 잘못된 UTF-8이나 JSON은 다음 해석 계층에서 별도 오류로 처리합니다.

### 오류와 시간 한도의 책임

| 결과 | 의미 | 호출자 처리 |
|---|---|---|
| bytes | 완전한 본문 | 디코딩·검증 후 업무 계층으로 전달 |
| None | 새 헤더 시작 전 EOF | 수신 루프 종료 |
| TruncatedFrame | 헤더·본문 도중 EOF | 불완전한 메시지 폐기, 연결 종료 |
| InvalidFrame | 길이 또는 송신 입력 오류 | 프로토콜 오류로 기록, 수신 오류면 연결 종료 |
| TimeoutError·OSError | 대기 한도·전송 오류 | 오류 분류를 유지하고 연결 종료 |

소켓 생성, timeout 설정과 close는 호출자가 담당합니다. 오류를 잡고 같은 스트림에서 `read_frame()`을 다시 시작하면 이전 본문의 남은 바이트를 새 헤더로 해석할 수 있습니다. 이 예제는 오류 후 연결을 닫는 정책을 전제로 합니다. 운영 로그에는 연결별 추적 ID, 읽기 단계, 기대 길이·수신 길이와 오류 종류를 남기고 메시지 원문이나 인증 정보는 기본 로그에서 제외합니다.

`socket.settimeout()`은 개별 blocking 호출의 대기 제한이며 프레임 전체 시간 예산을 구현한 것은 아닙니다. 상대가 조금씩 계속 전송하는 경우, 전체 deadline과 처리량·연결 수 제한이 추가로 필요합니다. 여러 작업이 송신하는 경우에도 프레임 단위의 쓰기를 직렬화해야 합니다.

### 실행한 테스트와 범위

저장소의 [테스트 파일](https://github.com/EvanHan-dev/EvanHan-dev.github.io/blob/main/examples/tcp-framing/test_framing.py)을 다음 명령으로 실행합니다.

```sh
python -m unittest discover -s examples/tcp-framing -v
```

Python 3.12.10에서 10개 테스트가 통과했습니다. 단위 테스트의 가짜 수신기는 요청한 최대 읽기 크기를 지키면서 지정한 조각을 반환합니다. 실제 네트워크가 특정 크기로 데이터를 나누었다고 주장하는 실험은 아닙니다.

| 실행한 조건 | 확인한 결과 |
|---|---|
| 한 프레임의 모든 두 조각 분할 위치 | 원래 본문 복원 |
| UTF-8 본문을 한 바이트씩 반환 | 완성 후 한글 디코딩 정상 |
| 두 프레임을 하나의 입력으로 제공 | 각각의 본문 반환, 다음 읽기는 EOF |
| 입력 시작부터 EOF | None |
| 헤더 일부·본문 일부에서 EOF | TruncatedFrame |
| 길이 0·65,537·0xFFFFFFFF | 본문을 읽기 전에 InvalidFrame |
| 최대 65,536바이트·잘못된 송신 입력 | 상한 값 통과, 빈 값·초과·문자열 입력 거절 |
| 읽기 중 TimeoutError | EOF로 바꾸지 않고 예외 전달 |
| 127.0.0.1 임시 포트의 실제 TCP 연결 | 연속 세 메시지 수신 후 정상 송신 종료 확인 |

Loopback 테스트는 외부 서버나 실제 장비를 사용하지 않습니다. 수신 조각 크기·성능·광역망 장애·TLS·프레임 전체 deadline은 검증하지 않았습니다. 위 결과는 Python 예제에 한정하며 기존 C# Echo의 실행 검증을 의미하지 않습니다.

설계 판단과 수신 조각 그림은 [TCP 통신에서 메시지 경계 처리하기](/blog/tcp-message-framing/)에서 이어서 읽을 수 있습니다. [Network 학습 경로](/portal/learn/#path-4)에서는 TCP/IP → Socket Programming → 장애 대응 순서로 확인합니다.

## 통신 서비스를 애플리케이션에 적용하기

장비별 프로토콜 Adapter를 구현하거나 로컬 가상 서버를 만들어 통신 모듈을 검증할 때 활용할 수 있습니다. WPF에서는 이 코드를 ViewModel 안에 넣기보다 통신 서비스로 분리하고 화면은 상태와 명령만 처리하도록 구성하는 편이 좋겠습니다.

## 직접 확인해 볼 내용

정상 메시지와 최대 길이를 초과한 메시지, 응답 타임아웃, 본문 수신 중 연결 종료를 각각 테스트합니다. 예제에서는 콘솔을 사용했지만 실제 서비스에서는 구조화된 로그와 작업 식별자를 남기고 연결이 불완전해진 경우 재사용하지 않습니다.

## 관련 학습

[TCP/IP](/portal/docs/network-tcp/) · [멀티스레드](/portal/docs/csharp-concurrency/) · [의존성 주입](/portal/docs/design-di/)
