---
title: "Socket Programming — 송수신 기능을 분리하기"
description: "C#의 TcpClient, TcpListener와 NetworkStream을 이용해 로컬 통신을 실습합니다."
---
## 이 내용을 공부하는 이유

통신 기능을 구현하다 보면 연결, 메시지 변환, 송수신, 예외 처리와 화면 갱신이 하나의 클래스에 들어가기 쉽습니다. 먼저 간단한 Client와 Server를 만들어 통신 자체의 역할을 이해한 뒤 서비스와 UI를 분리하는 것이 좋겠습니다.

## 무엇을 배울 수 있을까?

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

## 어디에 적용할 수 있을까?

장비별 프로토콜 Adapter를 구현하거나 로컬 가상 서버를 만들어 통신 모듈을 검증할 때 활용할 수 있습니다. WPF에서는 이 코드를 ViewModel 안에 넣기보다 통신 서비스로 분리하고 화면은 상태와 명령만 처리하도록 구성하는 편이 좋겠습니다.

## 직접 확인해 볼 내용

정상 메시지와 최대 길이를 초과한 메시지, 응답 타임아웃, 본문 수신 중 연결 종료를 각각 테스트합니다. 예제에서는 콘솔을 사용했지만 실제 서비스에서는 구조화된 로그와 작업 식별자를 남기고 연결이 불완전해진 경우 재사용하지 않습니다.

## 관련 학습

[TCP/IP](/portal/docs/network-tcp/) · [멀티스레드](/portal/docs/csharp-concurrency/) · [의존성 주입](/portal/docs/design-di/)
