---
title: "ObservableCollection — 목록의 변화와 화면 갱신"
description: "컬렉션 변경, 항목의 변경 알림, 스냅샷과 대량 갱신의 비용을 이해합니다."
---
## 이 내용을 공부하는 이유

알람 목록이나 장비 모니터링 화면에서는 새로운 데이터가 들어오거나 기존 항목의 상태가 변경됩니다. 단순히 List를 바인딩했을 때와 ObservableCollection을 사용했을 때 어떤 차이가 있는지 이해해야 화면 갱신 문제를 해결할 수 있습니다.

## 무엇을 배울 수 있을까?

ObservableCollection은 항목 추가, 제거, 이동 등의 변경을 INotifyCollectionChanged로 전달합니다. 그러나 컬렉션에 속한 객체의 속성이 변경되는 것까지 대신 알리지는 않습니다. 항목 자체에는 INotifyPropertyChanged가 필요합니다.

| 변경 상황 | 필요한 알림 |
|---|---|
| 목록에 장비 추가 | CollectionChanged |
| 목록에서 장비 제거 | CollectionChanged |
| 장비의 상태 변경 | 항목의 PropertyChanged |
| 목록 인스턴스 교체 | ViewModel의 PropertyChanged |

## 실무 적용: 상태 스냅샷 갱신

.NET 8 WPF 및 CommunityToolkit.Mvvm 기반 독립 예제입니다. 입력은 서비스에서 생성한 불변 스냅샷이며, UI 컬렉션을 수정하는 책임은 UI 스레드에 둡니다.

```csharp
using System.Collections.ObjectModel;
using System.Windows.Threading;
using CommunityToolkit.Mvvm.ComponentModel;

public sealed record DeviceRow(string Id, string State);

public partial class DeviceListViewModel(
    Dispatcher dispatcher) : ObservableObject
{
    [ObservableProperty]
    private ObservableCollection<DeviceRow> devices = new();

    public async Task ApplyAsync(
        IReadOnlyList<DeviceRow> snapshot,
        CancellationToken token)
    {
        // 호출자는 수정되지 않는 스냅샷을 전달합니다.
        var rows = snapshot.ToArray();

        await dispatcher.InvokeAsync(() =>
        {
            Devices = new ObservableCollection<DeviceRow>(rows);
        }, DispatcherPriority.DataBind, token);
    }
}
```

```xml
<ListView ItemsSource="{Binding Devices}">
    <ListView.View>
        <GridView>
            <GridViewColumn Header="ID"
                DisplayMemberBinding="{Binding Id}"/>
            <GridViewColumn Header="State"
                DisplayMemberBinding="{Binding State}"/>
        </GridView>
    </ListView.View>
</ListView>
```

목록 교체 방식은 단순하지만 선택 항목과 스크롤 위치가 초기화될 수 있습니다. 항목 수가 많거나 갱신이 빈번하다면 ID 기반으로 기존 항목을 유지하며 변경된 속성만 반영하는 방법을 고려합니다. 그 경우 항목도 ObservableObject 등을 이용해 변경을 알립니다.

## 직접 확인해 볼 내용

정상 수신, 항목 제거, 대량 갱신을 가상 데이터로 반복합니다. 선택 상태가 유지되는지, UI가 멈추지 않는지 확인합니다. 여러 스냅샷을 병렬 적용하면 오래된 값이 나중에 도착할 수 있으므로 서비스에서 순서 또는 버전을 관리해야 합니다.

## 관련 학습

[Data Binding](/portal/docs/wpf-binding/) · [Dispatcher](/portal/docs/wpf-dispatcher/) · [컬렉션과 LINQ](/portal/docs/csharp-linq/)
