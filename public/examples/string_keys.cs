using System.Globalization;
using System.Text;

// Synthetic in-memory keys; no file-system or database comparison is exercised.
(string Name, Action Run)[] checks =
[
    ("Current-culture lowercasing changes identifier lookup", () =>
    {
        var previous = CultureInfo.CurrentCulture;
        try
        {
            CultureInfo.CurrentCulture = CultureInfo.GetCultureInfo("en-US");
            var keys = new Dictionary<string, int> { ["FILE".ToLower()] = 1 };
            Require(keys.ContainsKey("file".ToLower()), "English lookup failed");
            CultureInfo.CurrentCulture = CultureInfo.GetCultureInfo("tr-TR");
            Require("FILE".ToLower() == "f\u0131le", "Turkish casing not active");
            Require(!keys.ContainsKey("FILE".ToLower()), "Expected lookup mismatch");
        }
        finally { CultureInfo.CurrentCulture = previous; }
    }),
    ("OrdinalIgnoreCase lookup survives culture changes", () =>
    {
        var previous = CultureInfo.CurrentCulture;
        try
        {
            var keys = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
            {
                ["FILE"] = 1
            };
            foreach (var culture in new[] { "en-US", "tr-TR" })
            {
                CultureInfo.CurrentCulture = CultureInfo.GetCultureInfo(culture);
                Require(keys.TryGetValue("file", out var value) && value == 1,
                    "OrdinalIgnoreCase lookup failed: " + culture);
            }
        }
        finally { CultureInfo.CurrentCulture = previous; }
    }),
    ("Ordinal preserves case-sensitive key identity", () =>
    {
        var keys = new Dictionary<string, int>(StringComparer.Ordinal);
        Require(keys.TryAdd("FILE", 1) && keys.TryAdd("file", 2), "Case collapsed");
        Require(keys.Count == 2, "Expected two distinct keys");
    }),
    ("TryAdd rejects a comparer-equivalent key without overwrite", () =>
    {
        var keys = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        Require(keys.TryAdd("FILE", 1), "First insert failed");
        Require(!keys.TryAdd("file", 2), "Equivalent key was accepted");
        Require(keys.Count == 1 && keys["file"] == 1, "Original value changed");
        Require(keys.Keys.Single() == "FILE", "Stored spelling was changed");
    }),
    ("Whitespace is not removed by the comparer", () =>
    {
        var keys = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
        {
            ["FILE"] = 1
        };
        Require(!keys.ContainsKey(" FILE "), "Whitespace unexpectedly removed");
    }),
    ("OrdinalIgnoreCase does not normalize canonical Unicode forms", () =>
    {
        const string composed = "\u00e9";
        const string decomposed = "e\u0301";
        Require(!StringComparer.OrdinalIgnoreCase.Equals(composed, decomposed),
            "Distinct UTF-16 forms compared equal");
        Require(StringComparer.Ordinal.Equals(composed.Normalize(NormalizationForm.FormC),
            decomposed.Normalize(NormalizationForm.FormC)), "Form C normalization failed");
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
