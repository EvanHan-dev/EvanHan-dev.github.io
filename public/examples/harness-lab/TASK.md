# AI-assisted port parser exercise

Fix parse_port in port_parser.py according to this contract:

- Input must be str; otherwise raise TypeError.
- Apply str.strip() to outer whitespace.
- The remaining string must contain one or more ASCII decimal digits.
- Signs, underscores, internal spaces, decimals and non-ASCII digits are invalid: raise ValueError.
- Parse the number and require 1 <= value <= 65535; otherwise raise ValueError.
- Leading zeroes are allowed. Return int.
- This is a local configuration contract, not a claim that every protocol rejects port 0.

Before changing code, inspect AGENTS.md and test_port_parser.py, and run the tests. State which checks fail and why. Then make the smallest change, rerun tests, and report the diff and results.

port_parser.py deliberately starts incomplete. reference.py is one possible completed implementation; keep it unchanged and use it only to compare after trying the exercise. Passing these six tests is not proof of all-input correctness, production readiness or the quality of any particular AI model.
