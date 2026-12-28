"""Check the published exercise's red/green baseline without calling an AI."""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

source = Path(__file__).resolve().parents[2] / "public/examples/harness-lab"
with tempfile.TemporaryDirectory() as temp:
    target = Path(temp)
    shutil.copyfile(source / "test_port_parser.py", target / "test_port_parser.py")
    for name, should_pass in [("port_parser.py", False), ("reference.py", True)]:
        shutil.copyfile(source / name, target / "port_parser.py")
        # The two variants can have the same mtime/size; disable bytecode caching.
        result = subprocess.run(
            [sys.executable, "-B", "-m", "unittest", "-v"],
            cwd=target, capture_output=True, text=True, timeout=15,
        )
        if (result.returncode == 0) != should_pass:
            raise AssertionError(name + " unexpected result\n" + result.stdout + result.stderr)
        if "Ran 6 tests" not in result.stderr:
            raise AssertionError("Missing test execution: " + result.stderr)
        print(f"PASS {name}: " + ("6 tests passed" if should_pass else "expected failures observed"))
        print(result.stderr, end="")
