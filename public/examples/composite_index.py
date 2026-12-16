"""Python 3.12 / SQLite: isolated, synthetic index-plan experiment."""
import json
import sqlite3
from contextlib import closing

INDEXES = {
    "none": None,
    "status_time": "CREATE INDEX idx_status_time ON jobs(status, created_at)",
    "time_status": "CREATE INDEX idx_time_status ON jobs(created_at, status)",
}
QUERY = """
    SELECT id, created_at FROM jobs
    WHERE status = ? AND created_at >= ?
    ORDER BY created_at, id LIMIT ?
"""


def prepare(db, mode):
    if mode not in INDEXES:
        raise ValueError("Unknown experiment mode")
    db.execute("CREATE TABLE jobs (id INTEGER PRIMARY KEY, status TEXT NOT NULL, "
               "created_at INTEGER NOT NULL, title TEXT NOT NULL)")
    db.executemany("INSERT INTO jobs VALUES (?, ?, ?, ?)",
                   ((i, "ready" if i % 10 == 0 else "done", i, f"Demo job {i}")
                    for i in range(1, 6001)))
    if INDEXES[mode] is not None:
        db.execute(INDEXES[mode])
    db.execute("ANALYZE")
    db.commit()


def run_case(mode, status="ready", cutoff=4500, limit=20):
    if not isinstance(status, str):
        raise ValueError("status must be text")
    if type(cutoff) is not int or type(limit) is not int or not 1 <= limit <= 1000:
        raise ValueError("Invalid cutoff or limit")
    with closing(sqlite3.connect(":memory:")) as db:
        prepare(db, mode)
        parameters = (status, cutoff, limit)
        # Diagnostic text is printed for people, never parsed to drive queries.
        plan = [row[3] for row in db.execute("EXPLAIN QUERY PLAN " + QUERY, parameters)]
        rows = db.execute(QUERY, parameters).fetchall()
        return {"mode": mode, "plan": plan, "rows": rows}


if __name__ == "__main__":
    print("Python sqlite3 / SQLite " + sqlite3.sqlite_version)
    for experiment in INDEXES:
        result = run_case(experiment)
        print(json.dumps({"mode": result["mode"], "plan": result["plan"],
                          "row_count": len(result["rows"]),
                          "first": result["rows"][0]}, ensure_ascii=False))
