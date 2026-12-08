"""Integrity checks for the reference calculations and generated artifacts."""
import json
import unittest

from benchmark import ARCHIVE_SHA, ENCODINGS, N, ROOT, invalid_rows, statistics_for


class BenchmarkTest(unittest.TestCase):
    def test_invalid_rows_and_alignment(self):
        with self.assertRaises(ValueError):
            invalid_rows("test", ["too short"])
        rows = ["ok"] * N
        rows[0], rows[12], rows[22] = "", "\ufffd", "\x00"
        self.assertEqual(invalid_rows("test", rows), [0, 12, 22])

    def test_summary_uses_interpolated_percentiles(self):
        data = statistics_for([10, 10], [2, 10])
        self.assertEqual(data["ratioMedian"], 3)
        self.assertAlmostEqual(data["p10"], 1.4)
        self.assertAlmostEqual(data["p90"], 4.6)
        self.assertAlmostEqual(data["iqr"], 2)
        self.assertIsNone(statistics_for([1], [0])["aggregate"])
        self.assertIsNone(statistics_for([1], [0])["ratioMedian"])
        with self.assertRaises(ValueError):
            statistics_for([1], [1, 2])

    def test_generated_records_and_provenance(self):
        def load(relative):
            return json.loads((ROOT / relative).read_text(encoding="utf-8"))

        data = load("public/benchmarks/flores200-devtest.json")
        overview = load("src/generated/overview.json")
        examples = load("public/benchmarks/examples.json")
        ids = [row["id"] for row in data["alignedRows"]]
        language_ids = {item["id"] for item in data["languages"]}
        excluded = {entry["id"] for entry in data["provenance"]["exclusions"]}
        self.assertEqual(set(ids), set(range(1, N + 1)) - excluded)
        self.assertEqual(ids, sorted(set(ids)))
        self.assertGreaterEqual(len(language_ids), 50)
        self.assertEqual(data["provenance"]["sha256"], ARCHIVE_SHA)
        self.assertEqual(set(data["counts"]), set(ENCODINGS))
        self.assertEqual(len(examples), len({entry["id"] for entry in examples}))
        for id_, counts in data["counts"].items():
            self.assertEqual(set(counts), language_ids)
            for language, vector in counts.items():
                self.assertEqual(len(vector), len(ids))
                self.assertGreater(min(vector), 0)
                self.assertEqual(sum(vector), data["summary"][id_][language]["total"])
                self.assertEqual(len(data["textMetrics"][language]["bytes"]), len(ids))
                featured = overview["featured"]
                self.assertEqual(vector[ids.index(featured["example"])], featured["counts"][id_][language])
        for entry in examples:
            self.assertIn(entry["id"], ids)
            self.assertEqual(set(entry["texts"]), language_ids)


if __name__ == "__main__":
    unittest.main()
