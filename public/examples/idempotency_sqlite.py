"""Python 3.12+, local SQLite example; no HTTP or external side effects."""
import json
import sqlite3
from contextlib import closing
from uuid import uuid4


class KeyConflict(ValueError):
    pass


def initialize(db_path):
    with closing(sqlite3.connect(db_path)) as db:
        db.executescript("""
            PRAGMA foreign_keys = ON;
            CREATE TABLE IF NOT EXISTS jobs (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS create_job_requests (
                principal TEXT NOT NULL,
                request_key TEXT NOT NULL,
                request_json TEXT NOT NULL,
                job_id TEXT NOT NULL REFERENCES jobs(id),
                PRIMARY KEY (principal, request_key)
            );
        """)


def register_job(db_path, principal, request_key, title):
    # principal must come from the authenticated server context.
    for value, limit in [(principal, 128), (request_key, 128), (title, 200)]:
        if not isinstance(value, str) or not value.strip() or len(value) > limit:
            raise ValueError("Invalid request field")
    payload = json.dumps({"title": title}, ensure_ascii=False, sort_keys=True)
    with closing(sqlite3.connect(db_path, isolation_level=None, timeout=2)) as db:
        db.execute("PRAGMA foreign_keys = ON")
        try:
            # Acquire SQLite's write transaction before checking the key.
            db.execute("BEGIN IMMEDIATE")
            previous = db.execute(
                "SELECT request_json, job_id FROM create_job_requests "
                "WHERE principal = ? AND request_key = ?",
                (principal, request_key),
            ).fetchone()
            if previous is not None:
                if previous[0] != payload:
                    raise KeyConflict("Key reused with different input")
                job_id = previous[1]
            else:
                job_id = str(uuid4())
                db.execute("INSERT INTO jobs VALUES (?, ?)", (job_id, title))
                db.execute(
                    "INSERT INTO create_job_requests VALUES (?, ?, ?, ?)",
                    (principal, request_key, payload, job_id),
                )
            db.execute("COMMIT")
            return job_id
        except BaseException:
            if db.in_transaction:
                db.execute("ROLLBACK")
            raise
