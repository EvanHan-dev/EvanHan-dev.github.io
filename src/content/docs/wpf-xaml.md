---
title: "XAML — 화면 구조와 동작을 분리하기"
description: "레이아웃, 의존성 속성, 이름 범위와 바인딩의 출발점을 이해합니다."
---
## 이 내용을 공부하는 이유

모니터링 화면을 만들 때 좌표와 크기를 코드에서 직접 관리하면 화면 구성 변경이 업무 로직까지 영향을 줄 수 있습니다. XAML을 공부하는 목적은 화면의 구조와 표현 방식을 명확히 작성하고, 데이터와 동작은 별도의 계층에서 관리하기 위해서입니다.

## 무엇을 배울 수 있을까?

| 레이아웃 | 활용 방향 |
|---|---|
| Grid | 행과 열을 기준으로 화면 영역 배치 |
| StackPanel | 일정한 방향으로 요소를 나열 |
| DockPanel | 상단 메뉴, 하단 상태 표시줄 등 영역 분리 |
| ItemsControl | 데이터 목록에 반복되는 화면 구성 적용 |

Grid의 Auto는 콘텐츠에 맞는 크기, 별표 크기는 남은 공간을 비율에 따라 배분하는 방식입니다. 화면 크기가 달라져도 배치가 유지되는지 확인해야 합니다.

## 실무 적용: 상태 모니터링 화면

.NET 8 WPF의 Window 또는 UserControl 내부에 배치하는 예제입니다. DataContext에는 Status와 RefreshCommand를 제공하는 ViewModel이 설정되어 있다고 가정합니다.

```xml
<Grid Margin="16">
    <Grid.RowDefinitions>
        <RowDefinition Height="Auto"/>
        <RowDefinition Height="*"/>
        <RowDefinition Height="Auto"/>
    </Grid.RowDefinitions>

    <TextBlock Text="Device Monitor"
               FontSize="22"
               FontWeight="SemiBold"/>

    <Border Grid.Row="1" Padding="16">
        <TextBlock Text="{Binding Status}"
                   TextWrapping="Wrap"/>
    </Border>

    <Button Grid.Row="2"
            Content="Refresh"
            Command="{Binding RefreshCommand}"/>
</Grid>
```

버튼 이벤트에서 직접 장비를 읽는 대신 Command로 요청을 전달합니다. XAML은 사용자에게 어떤 정보를 보여주는지 설명하고 ViewModel은 표시할 상태와 명령을 관리합니다.

WPF의 의존성 속성은 바인딩, 스타일, 값의 우선순위 등 속성 시스템과 연결됩니다. x:Name은 요소를 이름으로 참조할 때 사용하며, DataTemplate 내부에는 별도의 이름 범위가 만들어질 수 있습니다. 모든 요소에 이름을 붙여 코드 비하인드에서 직접 수정할 필요는 없습니다.

## 직접 확인해 볼 내용

창의 크기를 줄여 제목과 상태 영역이 겹치지 않는지 확인해 보겠습니다. 고정 크기만 사용하는 화면과 Grid의 Auto, 별표 크기를 사용하는 화면을 비교합니다. 데이터가 길어지거나 글꼴 크기가 증가했을 때에도 중요한 정보가 표시되는지 검증합니다.

## 관련 학습

[Data Binding](/portal/docs/wpf-binding/) · [Resource & Style](/portal/docs/wpf-resources/) · [Custom Control](/portal/docs/wpf-controls/)
