// .NET 10, LINQ to Objects only. Synthetic data; no DB, UI, or packages.
var checks = new (string Name, Action Run)[]
{
    ("Where defers predicate evaluation", () =>
    {
        int calls = 0;
        var source = new List<int> { 1, 2, 3 };
        var query = source.Where(value => { calls++; return value >= 2; });
        Require(calls == 0, "Predicate ran when declaring the query");
        Require(query.ToArray().SequenceEqual(new[] { 2, 3 }), "Unexpected values");
        Require(calls == 3, "Full enumeration did not evaluate all inputs");
    }),
    ("source changes before enumeration affect results", () =>
    {
        var source = new List<int> { 1, 2, 3 };
        var query = source.Where(value => value >= 2);
        var snapshot = query.ToList();
        source.Add(4);
        Require(query.ToArray().SequenceEqual(new[] { 2, 3, 4 }), "Source change missing");
        Require(snapshot.SequenceEqual(new[] { 2, 3 }), "Snapshot changed after source mutation");
        Console.WriteLine("query: " + string.Join(", ", query));
        Console.WriteLine("snapshot: " + string.Join(", ", snapshot));
    }),
    ("re-enumerating Where repeats predicate work", () =>
    {
        int calls = 0;
        var query = new[] { 1, 2, 3 }.Where(value => { calls++; return value >= 2; });
        int[] first = query.ToArray();
        int[] second = query.ToArray();
        Require(first.SequenceEqual(second) && calls == 6, "Unexpected enumeration count");
    }),
    ("ToList fixes membership without re-running the predicate", () =>
    {
        int calls = 0;
        var source = new List<int> { 1, 2, 3 };
        var snapshot = source.Where(value => { calls++; return value >= 2; }).ToList();
        source.Remove(2);
        source.Add(4);
        Require(snapshot.SequenceEqual(new[] { 2, 3 }), "Snapshot membership changed");
        Require(snapshot.Count == 2 && calls == 3, "Snapshot re-ran the query");
    }),
    ("ToList retains references to mutable elements", () =>
    {
        var item = new MutableItem(1, "Before");
        var source = new List<MutableItem> { item };
        var snapshot = source.ToList();
        item.Name = "After";
        Require(!ReferenceEquals(source, snapshot), "List container was not copied");
        Require(ReferenceEquals(source[0], snapshot[0]), "Element reference changed");
        Require(snapshot[0].Name == "After", "Mutable element change was not visible");
    }),
    ("projected scalar values remain independent", () =>
    {
        var item = new MutableItem(1, "Before");
        var source = new List<MutableItem> { item };
        var snapshot = source.Select(value => new ItemSnapshot(value.Id, value.Name)).ToList();
        item.Name = "After";
        Require(snapshot[0] == new ItemSnapshot(1, "Before"), "Projected values changed");
    }),
    ("changing List during active enumeration fails", () =>
    {
        var source = new List<int> { 1, 2, 3 };
        using var iterator = source.Where(value => value > 0).GetEnumerator();
        Require(iterator.MoveNext(), "Missing first value");
        source.Add(4);
        Throws<InvalidOperationException>(() => iterator.MoveNext());
    }),
    ("predicate exceptions are observed while materializing", () =>
    {
        int calls = 0;
        var query = new[] { 1, -1 }.Where(value =>
        {
            calls++;
            if (value < 0) throw new ArgumentOutOfRangeException(nameof(value));
            return true;
        });
        Require(calls == 0, "Predicate ran before enumeration");
        Throws<ArgumentOutOfRangeException>(() => query.ToList());
        Require(calls == 2, "Invalid input was not reached");
    })
};

foreach (var (name, run) in checks)
{
    run();
    Console.WriteLine("PASS " + name);
}
Console.WriteLine($"PASS {checks.Length} checks | .NET {Environment.Version}");

static void Require(bool condition, string message)
{
    if (!condition) throw new InvalidOperationException(message);
}

static void Throws<T>(Action action) where T : Exception
{
    try { action(); }
    catch (T) { return; }
    throw new InvalidOperationException($"Expected {typeof(T).Name}");
}

public sealed class MutableItem(int id, string name)
{
    public int Id { get; } = id;
    public string Name { get; set; } = name;
}

public sealed record ItemSnapshot(int Id, string Name);
