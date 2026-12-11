import sqlite3
import sys
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "public/examples"))
from idempotency_sqlite import KeyConflict, initialize, register_job


class IdempotencyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name) / "jobs.db"
        initialize(self.path)

    def counts(self):
        with closing(sqlite3.connect(self.path)) as db:
            return tuple(db.execute("SELECT COUNT(*) FROM " + table).fetchone()[0]
                         for table in ["jobs", "create_job_requests"])

    def test_retry_after_discarded_result(self):
        # Discard the first return value to model loss after a committed write.
        register_job(self.path, "demo-user", "key-1", "Example job")
        second = register_job(self.path, "demo-user", "key-1", "Example job")
        third = register_job(self.path, "demo-user", "key-1", "Example job")
        self.assertEqual(second, third)
        self.assertEqual(self.counts(), (1, 1))

    def test_changed_input_is_rejected(self):
        original = register_job(self.path, "demo-user", "key-1", "Original")
        with self.assertRaises(KeyConflict):
            register_job(self.path, "demo-user", "key-1", "Changed")
        self.assertEqual(register_job(self.path, "demo-user", "key-1", "Original"), original)
        self.assertEqual(self.counts(), (1, 1))

    def test_principals_have_separate_scopes(self):
        first = register_job(self.path, "user-a", "same-key", "Example job")
        second = register_job(self.path, "user-b", "same-key", "Example job")
        self.assertNotEqual(first, second)
        self.assertEqual(self.counts(), (2, 2))

    def test_new_key_means_new_job(self):
        register_job(self.path, "demo-user", "key-1", "Same title")
        register_job(self.path, "demo-user", "key-2", "Same title")
        self.assertEqual(self.counts(), (2, 2))

    def test_two_connections_return_one_job(self):
        start = threading.Barrier(2)
        def submit():
            start.wait(timeout=5)
            return register_job(self.path, "demo-user", "same-key", "Example job")
        with ThreadPoolExecutor(max_workers=2) as pool:
            futures = [pool.submit(submit) for _ in range(2)]
            results = [future.result(timeout=10) for future in futures]
        self.assertEqual(results[0], results[1])
        self.assertEqual(self.counts(), (1, 1))

    def test_request_insert_failure_rolls_back_job(self):
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("CREATE TRIGGER fail_request BEFORE INSERT ON create_job_requests "
                       "BEGIN SELECT RAISE(ABORT, 'injected failure'); END")
        with self.assertRaises(sqlite3.IntegrityError):
            register_job(self.path, "demo-user", "key-1", "Example job")
        self.assertEqual(self.counts(), (0, 0))
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("DROP TRIGGER fail_request")
        register_job(self.path, "demo-user", "key-1", "Example job")
        self.assertEqual(self.counts(), (1, 1))

    def test_busy_database_does_not_create_partial_rows(self):
        with closing(sqlite3.connect(self.path, isolation_level=None)) as blocker:
            blocker.execute("BEGIN IMMEDIATE")
            try:
                with self.assertRaises(sqlite3.OperationalError) as error:
                    register_job(self.path, "demo-user", "key-1", "Example job")
                self.assertEqual(error.exception.sqlite_errorcode, sqlite3.SQLITE_BUSY)
            finally:
                blocker.execute("ROLLBACK")
        self.assertEqual(self.counts(), (0, 0))

    def test_invalid_fields_do_not_write(self):
        for title in ["", " ", "x" * 201, None]:
            with self.subTest(title=title), self.assertRaises(ValueError):
                register_job(self.path, "demo-user", "key-1", title)
        self.assertEqual(self.counts(), (0, 0))


if __name__ == "__main__":
    unittest.main()
