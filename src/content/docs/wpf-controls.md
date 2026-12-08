---
title: "Custom Control — 반복되는 UI를 재사용하기"
description: "UserControl, Custom Control과 의존성 속성의 선택 기준을 학습합니다."
---
## 이 내용을 공부하는 이유

장비 상태를 표시하는 카드가 여러 화면에서 반복된다면 복사한 XAML을 각각 수정하기보다 공통 컴포넌트로 관리하는 것이 좋겠습니다. 단순히 코드 줄 수를 줄이는 것보다 입력 계약과 디자인을 명확히 만드는 것이 목표입니다.

## 무엇을 배울 수 있을까?

| 방식 | 적용 방향 |
|---|---|
| UserControl | 여러 UI 요소를 조합한 화면 단위 재사용 |
| Custom Control | 템플릿 변경 가능한 새로운 컨트롤 정의 |
| DataTemplate | 데이터 모델의 표시 형식 재사용 |
| Style | 기존 컨트롤 속성의 공통 설정 |

## 실무 적용: 상태 배지 UserControl

.NET 8 WPF 프로젝트의 가상 Sample.Controls 네임스페이스입니다. StatusBadge.xaml과 StatusBadge.xaml.cs를 한 쌍으로 작성합니다.

```xml
<UserControl x:Class="Sample.Controls.StatusBadge"
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
    x:Name="Root">
    <Border Padding="10,6" CornerRadius="5">
        <TextBlock Text="{Binding Status,
                          ElementName=Root}"/>
    </Border>
</UserControl>
```

```csharp
using System.Windows;
using System.Windows.Controls;

namespace Sample.Controls;

public partial class StatusBadge : UserControl
{
    public static readonly DependencyProperty StatusProperty =
        DependencyProperty.Register(
            nameof(Status), typeof(string), typeof(StatusBadge),
            new PropertyMetadata("Unknown"));

    public string Status
    {
        get => (string)GetValue(StatusProperty);
        set => SetValue(StatusProperty, value);
    }

    public StatusBadge()
    {
        InitializeComponent();
    }
}
```

호출하는 View에서는 Sample.Controls를 controls 접두사로 선언합니다.

```xml
<controls:StatusBadge Status="{Binding State}"/>
```

UserControl 내부에 DataContext = this를 설정하면 부모 ViewModel의 바인딩이 예상과 다르게 동작할 수 있습니다. 예제에서는 ElementName으로 내부 속성에 접근하고 외부 DataContext를 유지합니다.

## 확장: Custom Control은 언제 필요한가?

표시 구조를 사용자가 ControlTemplate으로 교체할 수 있어야 한다면 Control을 상속하는 Custom Control과 기본 스타일을 검토합니다. 기본 스타일 키와 Themes/Generic.xaml을 관리하는 구조가 필요합니다. 템플릿 교체가 불필요한 단순 표시 기능이라면 UserControl이나 DataTemplate부터 선택하는 것이 좋겠습니다.

컨트롤은 실제 통신이나 업무 처리를 담당하지 않습니다. 장비 상태와 사용자 요청은 속성 및 명령 계약으로 연결합니다.

## 직접 확인해 볼 내용

서로 다른 ViewModel에서 동일한 배지를 사용하고 부모의 상태 변경이 표시되는지 확인합니다. 상태 문자열이 길어지는 경우, 비활성화, 키보드 접근성 및 테마 변경도 함께 검토합니다.

## 관련 학습

[Data Binding](/portal/docs/wpf-binding/) · [Resource & Style](/portal/docs/wpf-resources/) · [MVVM](/portal/docs/wpf-mvvm/)
