---
title: "Command — 사용자 요청의 실행 조건 관리"
description: "ICommand, CanExecute, 비동기 명령과 취소 및 중복 실행 제어를 학습합니다."
---
## 이 내용을 공부하는 이유

사용자가 버튼을 연속해서 누르면 동일한 요청이 여러 번 수행될 수 있습니다. 화면에서 버튼을 비활성화하는 것만으로 업무의 안전성을 보장할 수는 없지만, 명령의 실행 조건을 분명히 하면 사용자 경험과 상태 관리가 개선됩니다.

## 무엇을 배울 수 있을까?

ICommand는 Execute, CanExecute와 CanExecuteChanged를 통해 실행과 실행 가능 여부를 연결합니다. CommunityToolkit.Mvvm의 RelayCommand 및 AsyncRelayCommand를 이용하면 반복되는 명령 코드를 줄일 수 있습니다.

## 실무 적용: 설정 저장 요청

.NET 8 WPF, CommunityToolkit.Mvvm과 Microsoft.Extensions.Logging.Abstractions 기반 예제입니다. 실제 장비 제어가 아닌 가상의 사용자 설정 저장입니다.

```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Microsoft.Extensions.Logging;

public interface ISettingsStore
{
    Task SaveAsync(string name, CancellationToken token);
}

public partial class SettingsEditor(
    ISettingsStore store,
    ILogger<SettingsEditor> logger) : ObservableObject
{
    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(SaveCommand))]
    private string name = "";

    [ObservableProperty]
    private string result = "";

    private bool CanSave() =>
        !string.IsNullOrWhiteSpace(Name);

    [RelayCommand(CanExecute = nameof(CanSave),
                  IncludeCancelCommand = true)]
    private async Task SaveAsync(CancellationToken token)
    {
        string value = Name.Trim();
        try
        {
            await store.SaveAsync(value, token);
            Result = "Saved";
        }
        catch (OperationCanceledException)
            when (token.IsCancellationRequested)
        {
            Result = "Canceled — verify if needed";
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Settings save failed");
            Result = "Save failed";
        }
    }
}
```

```xml
<StackPanel>
    <TextBox Text="{Binding Name, UpdateSourceTrigger=PropertyChanged}"/>
    <Button Content="Save" Command="{Binding SaveCommand}"/>
    <Button Content="Cancel" Command="{Binding SaveCancelCommand}"/>
    <TextBlock Text="{Binding Result}"/>
</StackPanel>
```

NotifyCanExecuteChangedFor는 Name 변경 시 명령의 실행 가능 여부를 다시 평가하도록 알립니다. 생성되는 비동기 명령은 기본적으로 동시 실행을 제한합니다. 하지만 여러 화면이나 프로세스에서 요청할 수 있으므로 저장소의 제약 조건과 업무 검증은 서비스에서도 수행해야 합니다.

취소는 저장 결과가 반드시 되돌려졌다는 의미가 아닙니다. 외부 시스템에서 이미 처리되었을 가능성이 있다면 저장 여부를 확인해야 합니다.

## 직접 확인해 볼 내용

빈 이름, 정상 입력, 장시간 저장, 취소, 예외를 모의 서비스로 테스트합니다. 입력을 변경하더라도 실행 중인 요청에는 시작 시점의 값이 전달되는지 확인해 보겠습니다.

## 관련 학습

[MVVM](/portal/docs/wpf-mvvm/) · [멀티스레드](/portal/docs/csharp-concurrency/) · [Transaction](/portal/docs/database-transaction/)
