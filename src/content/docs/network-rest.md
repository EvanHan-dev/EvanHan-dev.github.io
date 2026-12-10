---
title: "REST API — 요청과 응답의 책임을 이해하기"
description: "HTTP 메서드, 상태 코드, JSON과 취소 가능한 API 연계를 학습합니다."
---
## 이 내용을 공부하는 이유

외부 시스템과 데이터를 주고받을 때 URL만 알면 기능을 사용할 수 있다고 생각하기 쉽습니다. 하지만 요청 형식, 인증, 응답 상태와 실패 시 처리 방식까지 이해해야 실제 서비스에서 사용할 수 있습니다.

REST API를 공부하는 목적은 데이터를 요청하는 코드보다 상대 서비스와 어떤 계약을 맺고 어떻게 오류를 처리해야 하는지 이해하는 데 있습니다. HTTP를 사용하는 모든 API가 REST의 제약을 충족하는 것은 아닙니다.

## 무엇을 배울 수 있을까?

| HTTP 메서드 | 대표적인 용도 |
|---|---|
| GET | 리소스 조회 |
| POST | 처리 요청 또는 생성 |
| PUT | 지정된 리소스의 전체 표현 교체 |
| PATCH | 부분 변경 |
| DELETE | 리소스 삭제 요청 |

멱등성은 같은 요청을 반복했을 때 의도된 서버 상태에 미치는 효과가 동일하다는 의미입니다. GET, PUT, DELETE는 HTTP 의미상 멱등성이 있지만 매번 동일한 응답을 받는다는 뜻은 아닙니다. POST를 자동으로 반복하면 중복 업무가 발생할 수 있습니다.

## 실무 적용: 조회 API 서비스

.NET 8, Microsoft.Extensions.Logging.Abstractions 패키지 기준의 학습용 예제입니다. 가상 리소스를 조회하는 역할만 담당하며 실제 사내 API 주소나 인증 정보는 포함하지 않습니다.

```csharp
using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.Logging;

public sealed record DeviceDto(string Id, string State);

public interface IDeviceApi
{
    Task<DeviceDto?> FindAsync(string id, CancellationToken token);
}

public sealed class DeviceApi(
    HttpClient http, ILogger<DeviceApi> logger) : IDeviceApi
{
    public async Task<DeviceDto?> FindAsync(
        string id, CancellationToken token)
    {
        try
        {
            var path = "devices/" + Uri.EscapeDataString(id);
            using var response = await http.GetAsync(path, token);

            if (response.StatusCode == HttpStatusCode.NotFound)
                return null;

            response.EnsureSuccessStatusCode();

            return await response.Content
                .ReadFromJsonAsync<DeviceDto>(cancellationToken: token)
                ?? throw new InvalidDataException("Empty JSON result");
        }
        catch (HttpRequestException ex)
        {
            logger.LogWarning(ex,
                "Device API request failed");
            throw;
        }
    }
}
```

HttpClient의 BaseAddress, 인증, 요청 제한 시간은 구성 루트에서 관리합니다. 위 서비스는 404를 조회 결과 없음으로 처리한다는 가상의 API 계약을 전제로 합니다. JSON 파싱 오류와 취소는 호출자에게 전달되며 실제 앱에서는 업무 경계에서 상태와 로그를 처리해야 합니다.

## 응답 상태를 어떻게 해석할까?

200은 요청 처리 성공, 201은 생성, 204는 본문 없는 성공을 나타낼 수 있습니다. 400은 요청 오류, 401은 인증 필요 또는 실패, 403은 접근 제한, 404는 리소스 없음, 429는 요청 제한, 5xx는 서버 측 오류를 나타냅니다. 세부 의미는 API 문서와 함께 확인해야 합니다.

HTTP 성공 응답이 반드시 업무 완료를 의미하지는 않습니다. 비동기 처리를 수락하는 202 응답이라면 작업 상태를 별도로 조회하는 방식이 필요할 수 있습니다.

## 직접 확인해 볼 내용

가상의 HttpMessageHandler를 사용하여 정상 JSON, 404, 500, 지연, 잘못된 JSON을 각각 반환하도록 구성해 보겠습니다. 조회 결과가 없는 상태와 서비스 장애가 구분되는지 확인합니다.

## 관련 학습

등록 API의 응답이 유실되었을 때는 [멱등성 — 재시도와 중복 처리의 경계](/portal/docs/network-idempotency/)에서 업무 키, 같은 키의 내용 충돌, DB 트랜잭션과 보존 기간을 이어서 살펴봅니다. [관련 Blog](/blog/retrying-without-duplicates/)에는 가상의 문제 상황과 선택 기준을 정리했습니다.

[비동기 프로그래밍](/portal/docs/csharp/) · [Interface](/portal/docs/csharp-interface/) · [통신 장애 대응](/portal/docs/network-recovery/)
