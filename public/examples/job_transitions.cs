// Independent software-job example: no device, database or message transport.
(string Name, Action Run)[] checks =
[
    ("Normal lifecycle returns to Idle", () =>
    {
        var state = JobState.Idle;
        foreach (var input in new[] { JobEvent.Submit, JobEvent.Begin,
            JobEvent.Finish, JobEvent.Archive })
            state = JobTransitions.Next(state, input);
        Require(state == JobState.Idle, "Lifecycle did not end at Idle");
    }),
    ("Both failure paths require Archive before resubmission", () =>
    {
        foreach (var state in new[] { JobState.Queued, JobState.Running })
        {
            var failed = JobTransitions.Next(state, JobEvent.Fail);
            Require(failed == JobState.Failed, "Failure transition missing");
            Reject(() => JobTransitions.Next(failed, JobEvent.Submit));
            Require(JobTransitions.Next(failed, JobEvent.Archive) == JobState.Idle,
                "Failed job could not be archived");
        }
    }),
    ("All 25 state-event pairs match the transition specification", () =>
    {
        var allowed = new Dictionary<(JobState, JobEvent), JobState>
        {
            [(JobState.Idle, JobEvent.Submit)] = JobState.Queued,
            [(JobState.Queued, JobEvent.Begin)] = JobState.Running,
            [(JobState.Running, JobEvent.Finish)] = JobState.Completed,
            [(JobState.Queued, JobEvent.Fail)] = JobState.Failed,
            [(JobState.Running, JobEvent.Fail)] = JobState.Failed,
            [(JobState.Completed, JobEvent.Archive)] = JobState.Idle,
            [(JobState.Failed, JobEvent.Archive)] = JobState.Idle
        };
        int accepted = 0, rejected = 0;
        foreach (var state in Enum.GetValues<JobState>())
        foreach (var input in Enum.GetValues<JobEvent>())
        {
            if (allowed.TryGetValue((state, input), out var expected))
            {
                Require(JobTransitions.Next(state, input) == expected,
                    $"Unexpected target: {state} / {input}");
                accepted++;
            }
            else
            {
                Reject(() => JobTransitions.Next(state, input));
                rejected++;
            }
        }
        Require(accepted == 7 && rejected == 18, "Specification size changed");
        Console.WriteLine($"matrix: {accepted} allowed / {rejected} rejected");
    }),
    ("Undefined enum inputs are rejected", () =>
    {
        Reject(() => JobTransitions.Next((JobState)999, JobEvent.Submit));
        Reject(() => JobTransitions.Next(JobState.Idle, (JobEvent)999));
    }),
    ("Duplicate Finish does not complete the job twice", () =>
    {
        var state = JobTransitions.Next(JobState.Running, JobEvent.Finish);
        Reject(() => JobTransitions.Next(state, JobEvent.Finish));
    }),
    ("State-only model cannot identify a late event from an earlier job", () =>
    {
        var state = JobTransitions.Next(JobState.Completed, JobEvent.Archive);
        Reject(() => JobTransitions.Next(state, JobEvent.Finish));
        state = JobTransitions.Next(state, JobEvent.Submit);
        state = JobTransitions.Next(state, JobEvent.Begin);
        // Deliberate limitation: this model carries no job ID or generation.
        state = JobTransitions.Next(state, JobEvent.Finish);
        Require(state == JobState.Completed, "Expected state-only acceptance");
    })
];

foreach (var (name, run) in checks)
{
    run();
    Console.WriteLine("PASS " + name);
}
Console.WriteLine($"PASS {checks.Length} checks | Runtime {Environment.Version}");

static void Require(bool condition, string message)
{
    if (!condition) throw new InvalidOperationException(message);
}

static void Reject(Action action)
{
    try { action(); }
    catch (InvalidOperationException) { return; }
    throw new Exception("Expected InvalidOperationException");
}

public enum JobState { Idle, Queued, Running, Completed, Failed }
public enum JobEvent { Submit, Begin, Finish, Fail, Archive }

public static class JobTransitions
{
    public static JobState Next(JobState current, JobEvent input)
        => (current, input) switch
        {
            (JobState.Idle, JobEvent.Submit) => JobState.Queued,
            (JobState.Queued, JobEvent.Begin) => JobState.Running,
            (JobState.Running, JobEvent.Finish) => JobState.Completed,
            (JobState.Queued or JobState.Running, JobEvent.Fail) => JobState.Failed,
            (JobState.Completed or JobState.Failed, JobEvent.Archive) => JobState.Idle,
            _ => throw new InvalidOperationException(
                $"Invalid transition: {current} / {input}")
        };
}
