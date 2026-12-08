---
title: "Data Binding — 값이 화면에 전달되는 과정"
description: "DataContext, BindingMode, 변경 알림과 입력 갱신 시점을 이해합니다."
---
## 이 내용을 공부하는 이유

프로그램에서 값은 정상적으로 변경되었는데 화면에는 이전 값이 남아 있는 상황을 만나면 어느 부분을 확인해야 할지 판단할 수 있어야 합니다. Binding을 단순한 XAML 문법이 아니라 데이터 전달의 계약으로 이해하고 싶습니다.

## 무엇을 배울 수 있을까?

| 모드 | 데이터 흐름 |
|---|---|
| OneWay | 원본에서 UI로 변경 전달 |
| TwoWay | 원본과 UI 사이의 변경 전달 |
| OneTime | 초기 값 중심의 표시, 지속적인 변경 알림 없음 |
| OneWayToSource | UI에서 원본으로 값 전달 |

기본 바인딩 모드는 대상 의존성 속성에 따라 달라집니다. 변경 알림은 바인딩 방향과 별개의 문제입니다. 원본 속성이 바뀔 때 INotifyPropertyChanged가 발생해야 일반 CLR 속성의 변경을 바인딩이 추적할 수 있습니다.

## 실무 적용: 입력값과 표시 상태 분리

.NET 8 WPF와 CommunityToolkit.Mvvm을 기준으로 한 ViewModel입니다. 프로젝트에 패키지를 설치하고 DataContext를 설정합니다.

```csharp
using CommunityToolkit.Mvvm.ComponentModel;

public partial class SettingsViewModel : ObservableObject
{
    [ObservableProperty]
    private string deviceName = "Sample Device";

    [ObservableProperty]
    private string status = "Unknown";
}
```

```xml
<StackPanel>
    <TextBox Text="{Binding DeviceName,
        Mode=TwoWay,
        UpdateSourceTrigger=PropertyChanged}"/>
    <TextBlock Text="{Binding DeviceName, Mode=OneWay}"/>
    <TextBlock Text="{Binding Status, Mode=OneWay}"/>
</StackPanel>
```

TextBox.Text의 기본 원본 갱신 시점은 일반적으로 LostFocus입니다. PropertyChanged를 명시하면 입력할 때마다 원본에 값이 전달됩니다. 입력 모델을 장비 설정이나 실제 DB 값과 분리하면 검증과 저장 명령을 거친 후에만 운영 데이터가 변경되도록 구성할 수 있습니다.

## 장애가 발생했을 때

먼저 DataContext가 올바른 객체인지 확인합니다. 다음으로 바인딩 경로와 공개 속성 이름, PropertyChanged 알림, 변환 오류를 점검합니다. Visual Studio 출력 창의 WPF 바인딩 진단도 활용할 수 있습니다. 통신 서비스에서 받은 상태는 UI 실행 경계를 통해 ViewModel에 적용합니다.

## 직접 확인해 볼 내용

[Binding Explorer](/portal/tools/#binding)에서 OneWay, TwoWay와 OneTime의 원본·화면 변화 차이를 비교해 보겠습니다. 브라우저 기반 개념 모형이며 실제 WPF Binding 엔진은 아닙니다.

## 관련 학습

[MVVM](/portal/docs/wpf-mvvm/) · [Command](/portal/docs/wpf-command/) · [Dispatcher](/portal/docs/wpf-dispatcher/)
