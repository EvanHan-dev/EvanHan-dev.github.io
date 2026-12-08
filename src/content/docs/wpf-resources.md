---
title: "Resource & Style — 공통 UI 디자인 관리"
description: "ResourceDictionary, 스타일과 테마 변경의 범위를 이해합니다."
---
## 이 내용을 공부하는 이유

화면마다 버튼의 색상과 크기를 반복해서 지정하면 디자인 기준이 바뀌었을 때 여러 XAML 파일을 수정하게 됩니다. Resource와 Style을 이용하면 공통 디자인과 화면별 예외를 나누어 관리할 수 있습니다.

## 무엇을 배울 수 있을까?

| 개념 | 역할 |
|---|---|
| ResourceDictionary | 여러 리소스를 키로 관리 |
| StaticResource | XAML 로딩 시 리소스 참조를 해결 |
| DynamicResource | 실행 중 리소스 변경에 대응할 수 있는 참조 |
| Style | 여러 속성의 기본값을 일관되게 지정 |
| ControlTemplate | 컨트롤의 시각적 구조 정의 |

DynamicResource는 의존성 속성에서 사용하는 방식이며 모든 C# 속성에 사용할 수 있는 것은 아닙니다. 리소스 검색 범위와 로컬 속성값의 우선순위도 함께 확인합니다.

## 실무 적용: 공통 버튼 스타일

.NET 8 WPF의 Styles.xaml이라는 ResourceDictionary 예제입니다.

```xml
<ResourceDictionary
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <SolidColorBrush x:Key="AccentBrush" Color="#76506F"/>
    <Style x:Key="ActionButton" TargetType="Button">
        <Setter Property="MinHeight" Value="36"/>
        <Setter Property="Padding" Value="12,6"/>
        <Setter Property="Foreground" Value="White"/>
        <Setter Property="Background"
                Value="{DynamicResource AccentBrush}"/>
    </Style>
</ResourceDictionary>
```

App.xaml의 Application.Resources 내부에서 이 사전을 병합할 수 있습니다.

```xml
<ResourceDictionary>
    <ResourceDictionary.MergedDictionaries>
        <ResourceDictionary Source="Styles.xaml"/>
    </ResourceDictionary.MergedDictionaries>
</ResourceDictionary>
```

화면에서 스타일을 참조합니다.

```xml
<Button Style="{StaticResource ActionButton}"
        Content="Refresh"
        Command="{Binding RefreshCommand}"/>
```

이렇게 구성하면 공통 스타일과 화면의 실제 동작을 분리할 수 있습니다. 테마 교체 시 색상 리소스의 키를 일관되게 유지하고, UI 스레드에서 리소스 변경을 수행합니다.

## 어디에 적용할 수 있을까?

설비 상태 표시, 알람 색상, 공통 버튼, 입력창의 디자인 기준에 활용합니다. 색상만으로 정상과 이상을 구분하지 않고 상태 텍스트나 아이콘을 함께 제공합니다. 고대비 환경과 비활성화 상태도 검토해야 합니다.

## 직접 확인해 볼 내용

여러 화면에 동일한 스타일을 적용한 후 AccentBrush를 다른 Brush로 교체합니다. DynamicResource 참조의 변화와 StaticResource 참조의 차이를 확인하고 리소스 키 누락, 화면별 재정의와 대비를 검증합니다.

## 관련 학습

[XAML](/portal/docs/wpf-xaml/) · [Custom Control](/portal/docs/wpf-controls/)
