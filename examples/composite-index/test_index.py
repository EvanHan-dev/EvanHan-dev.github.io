import sqlite3
import sys
import unittest
from contextlib import closing
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "public/examples"))
from composite_index import INDEXES, prepare, run_case


class IndexExperimentTests(unittest.TestCase):
    def test_same_ordered_results_for_all_index_layouts(self):
        expected = [(i, i) for i in range(4500, 4700, 10)]
        for mode in INDEXES:
            with self.subTest(mode=mode):
                result = run_case(mode)
                self.assertEqual(result["rows"], expected)
                self.assertTrue(result["plan"])

    def test_index_columns_are_the_only_schema_variable(self):
        for mode, columns in [("none", []), ("status_time", ["status", "created_at"]),
                              ("time_status", ["created_at", "status"])]:
            with self.subTest(mode=mode), closing(sqlite3.connect(":memory:")) as db:
                prepare(db, mode)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM jobs").fetchone()[0], 6000)
                indexes = db.execute("PRAGMA index_list(jobs)").fetchall()
                if not columns:
                    self.assertEqual(indexes, [])
                else:
                    self.assertEqual(len(indexes), 1)
                    # Only test-owned names from the fixed experiment mapping are used.
                    actual = db.execute("PRAGMA index_info(" + indexes[0][1] + ")").fetchall()
                    self.assertEqual([row[2] for row in actual], columns)

    def test_empty_result_has_no_fabricated_rows(self):
        for mode in INDEXES:
            self.assertEqual(run_case(mode, cutoff=6001)["rows"], [])

    def test_cutoff_includes_boundary_and_limit_applies(self):
        for mode in INDEXES:
            self.assertEqual(run_case(mode, cutoff=5990, limit=1)["rows"], [(5990, 5990)])

    def test_status_is_a_bound_value(self):
        for mode in INDEXES:
            self.assertEqual(run_case(mode, status="ready' OR 1=1 --")["rows"], [])
            self.assertEqual(run_case(mode, status="done", cutoff=5998)["rows"],
                             [(5998, 5998), (5999, 5999)])

    def test_unknown_index_mode_is_rejected(self):
        with self.assertRaises(ValueError):
            run_case("status_time; DROP TABLE jobs")

    def test_invalid_parameters_are_rejected(self):
        for values in [("ready", 0, 0), ("ready", 0, 1001), ("ready", "0", 1),
                       (None, 0, 1), ("ready", 0, True)]:
            with self.subTest(values=values), self.assertRaises(ValueError):
                run_case("none", *values)


if __name__ == "__main__":
    unittest.main()
