// .NET 10 console checks. No HTTP, device, UI, or external packages.
var checks = new (string Name, Func<Task> Run)[]
{
    ("completed result", async () =>
    {
        int value = await Task.FromResult(42).WaitAsync(TimeSpan.FromSeconds(1));
        Require(value == 42, "Result changed");
    }),
    ("timeout ends waiting, not work", async () =>
    {
        var completion = Pending();
        Task<int> work = completion.Task;
        await Throws<TimeoutException>(
            () => work.WaitAsync(TimeSpan.FromMilliseconds(30)));
        Require(!work.IsCompleted, "Original work was completed by timeout");
        completion.SetResult(42);
        Require(await work == 42, "Late result was lost");
    }),
    ("wait token does not cancel work", async () =>
    {
        var completion = Pending();
        using var waitCancellation = new CancellationTokenSource();
        Task<int> waiting = completion.Task.WaitAsync(waitCancellation.Token);
        waitCancellation.Cancel();
        await Throws<OperationCanceledException>(() => waiting);
        Require(!completion.Task.IsCompleted, "Original work was canceled");
        completion.SetResult(7);
        Require(await completion.Task == 7, "Original result was lost");
    }),
    ("original exception is observed", async () =>
    {
        var original = new InvalidOperationException("Synthetic failure");
        Task<int> work = Task.FromException<int>(original);
        var observed = await Throws<InvalidOperationException>(
            () => work.WaitAsync(TimeSpan.FromSeconds(1)));
        Require(ReferenceEquals(original, observed), "Exception changed");
    }),
    ("original cancellation remains cancellation", async () =>
    {
        using var canceled = new CancellationTokenSource();
        canceled.Cancel();
        Task<int> work = Task.FromCanceled<int>(canceled.Token);
        await Throws<OperationCanceledException>(
            () => work.WaitAsync(TimeSpan.FromSeconds(1)));
        Require(work.IsCanceled, "Original cancellation changed");
    }),
    ("CancelAfter is passed to cooperative work", async () =>
    {
        using var operation = new CancellationTokenSource();
        Task work = Task.Delay(Timeout.InfiniteTimeSpan, operation.Token);
        operation.CancelAfter(TimeSpan.FromMilliseconds(30));
        await Throws<OperationCanceledException>(() => work);
        Require(operation.IsCancellationRequested && work.IsCanceled,
            "Cooperative work did not observe cancellation");
    }),
    ("caller cancellation reaches linked work", async () =>
    {
        using var caller = new CancellationTokenSource();
        using var operation = CancellationTokenSource.CreateLinkedTokenSource(caller.Token);
        Task work = Task.Delay(Timeout.InfiniteTimeSpan, operation.Token);
        caller.Cancel();
        await Throws<OperationCanceledException>(() => work);
        Require(operation.IsCancellationRequested && work.IsCanceled,
            "Linked cancellation did not reach work");
    }),
    ("late failure remains the owner's responsibility", async () =>
    {
        var completion = Pending();
        using var operation = new CancellationTokenSource();
        // This synthetic work has no cancellation subscription of its own.
        Task<int> waiting = completion.Task.WaitAsync(operation.Token);
        operation.Cancel();
        await Throws<OperationCanceledException>(() => waiting);
        Require(!completion.Task.IsCompleted, "Canceling the wait completed original work");
        completion.SetException(new InvalidOperationException("Late synthetic failure"));
        await Throws<InvalidOperationException>(() => completion.Task);
    })
};

foreach (var (name, run) in checks)
{
    await run();
    Console.WriteLine("PASS " + name);
}
Console.WriteLine($"PASS {checks.Length} checks | .NET {Environment.Version}");

static TaskCompletionSource<int> Pending() =>
    new(TaskCreationOptions.RunContinuationsAsynchronously);

static void Require(bool condition, string message)
{
    if (!condition) throw new InvalidOperationException(message);
}

static async Task<T> Throws<T>(Func<Task> action) where T : Exception
{
    try { await action(); }
    catch (T error) { return error; }
    throw new InvalidOperationException($"Expected {typeof(T).Name}");
}
