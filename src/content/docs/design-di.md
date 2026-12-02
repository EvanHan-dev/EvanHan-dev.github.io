---
title: "Dependency Injection — 객체 생성과 사용을 분리하기"
description: "생성자 주입, 구성 루트, DI 컨테이너와 객체 수명 관리의 적용 기준을 학습합니다."
---
## 이 내용을 공부하는 이유

서비스를 작성할 때 내부에서 통신 객체와 저장소를 직접 생성하면 해당 서비스는 특정 구현에 종속됩니다. 테스트에서 가상 구현을 전달하기도 어렵고, 같은 객체를 여러 서비스가 사용해야 할 때 생성과 해제 책임이 모호해질 수 있습니다.

의존성 주입을 공부하는 목적은 객체를 편하게 가져오는 것보다 어떤 객체가 무엇을 필요로 하는지 명확하게 만드는 데 있다고 생각합니다.

## 무엇을 배울 수 있을까?

생성자 주입과 DI 컨테이너는 동일한 개념이 아닙니다. 필요한 객체를 생성자에 전달하는 것만으로도 의존성 주입이 가능합니다. 컨테이너는 객체 생성 및 수명 관리를 지원하는 도구입니다.

| 수명 | 의미 | 적용 기준 |
|---|---|---|
| Transient | 요청할 때마다 새 인스턴스 | 독립적이고 짧은 수명의 객체 |
| Scoped | 생성한 범위 내에서 한 인스턴스 | 작업 단위나 요청 단위 |
| Singleton | 컨테이너 수명 동안 한 인스턴스 | 공유 상태가 필요하며 동시 접근에 대응하는 객체 |

## 실무 적용: 테스트 가능한 서비스 구성

.NET 8과 Microsoft.Extensions.DependencyInjection, Microsoft.Extensions.Logging 패키지 기반의 독립 예제입니다. 통신 대신 가상 데이터를 조회합니다.

```csharp
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

public interface IDeviceReader
{
    Task<string> ReadAsync(CancellationToken token);
}

public sealed class DemoReader : IDeviceReader
{
    public Task<string> ReadAsync(CancellationToken token)
    {
        token.ThrowIfCancellationRequested();
        return Task.FromResult("Idle");
    }
}

public sealed class MonitorService(
    IDeviceReader reader, ILogger<MonitorService> logger)
{
    public async Task<string> RefreshAsync(CancellationToken token)
    {
        try
        {
            return await reader.ReadAsync(token);
        }
        catch (IOException ex)
        {
            logger.LogWarning(ex, "Unable to read device state");
            return "Unknown";
        }
    }
}
```

앱의 시작 지점에서 객체를 등록하고 조회합니다. 아래 코드는 별도의 진입점에 작성하는 예시입니다.

```csharp
var services = new ServiceCollection();
services.AddLogging();
services.AddSingleton<IDeviceReader, DemoReader>();
services.AddTransient<MonitorService>();

await using var provider = services.BuildServiceProvider(
    new ServiceProviderOptions
    {
        ValidateScopes = true,
        ValidateOnBuild = true
    });

var monitor = provider.GetRequiredService<MonitorService>();
Console.WriteLine(await monitor.RefreshAsync(CancellationToken.None));
```

여기서는 공유 상태가 없는 DemoReader를 Singleton으로 등록했습니다. 실제 통신 객체를 Singleton으로 등록한다면 연결의 동시 사용, 재연결, 종료 시 해제 정책이 필요합니다.

## WPF에서 고려할 내용

App 시작 지점을 구성 루트로 활용하고 ViewModel은 생성자에서 필요한 서비스를 전달받도록 구성할 수 있습니다. ServiceLocator를 사용하더라도 화면 생성이나 기존 코드와의 연결 경계에 제한하면 의존성이 코드 내부에 숨는 것을 줄일 수 있습니다.

WPF에서는 웹 요청과 같은 기본 Scoped 경계가 없으므로 직접 범위를 만들어 관리해야 합니다. Singleton이 Scoped 서비스를 장기간 보관하지 않도록 주의합니다. 컨테이너가 소유한 IDisposable 객체는 일반적으로 컨테이너 또는 해당 Scope가 해제합니다.

## 직접 확인해 볼 내용

DemoReader 대신 항상 IOException을 발생시키는 구현체를 등록해 서비스가 Unknown을 반환하는지 확인해 보겠습니다. 같은 Singleton을 두 번 조회했을 때와 Transient를 두 번 조회했을 때 인스턴스가 동일한지도 비교해 볼 수 있습니다.

## 관련 학습

[Interface](/portal/docs/csharp-interface/) · [SOLID](/portal/docs/design-solid/) · [WPF & MVVM](/portal/docs/wpf/) · [멀티스레드](/portal/docs/csharp-concurrency/)
