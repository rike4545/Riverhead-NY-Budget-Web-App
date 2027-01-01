#!/usr/bin/env python3
"""When a yearly report counts as late (etl/write_meta.py, shown on /data-quality/)."""
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from write_meta import YEARLY_REPORT_DUE, freshness_from_year  # noqa: E402


class YearlyReports(unittest.TestCase):
    def state(self, day: str, year: int = 2025, due: str = YEARLY_REPORT_DUE) -> tuple[str, str]:
        return freshness_from_year(datetime.fromisoformat(day).replace(tzinfo=timezone.utc), year, 1, 2, due)

    def test_last_years_report_is_not_late_on_new_years_day(self):
        self.assertEqual(self.state("2026-12-31")[0], "current")
        state, note = self.state("2027-01-01")
        self.assertEqual(state, "current")
        self.assertEqual(note, "The report for 2026 isn't late until after April 30, 2027.")
        self.assertEqual(self.state("2027-04-30")[0], "current")

    def test_it_is_late_once_the_law_says_so(self):
        # General Municipal Law § 30(5)(b): 120 days after the year ends.
        self.assertEqual(self.state("2027-05-01")[0], "delayed")
        self.assertEqual(self.state("2028-05-01")[0], "stale")

    def test_a_report_with_no_due_date_goes_by_the_year(self):
        self.assertEqual(self.state("2027-01-01", 2026, "")[0], "current")
        self.assertEqual(self.state("2027-01-01", 2025, "")[0], "delayed")
        self.assertEqual(freshness_from_year(datetime(2027, 1, 1, tzinfo=timezone.utc), None, 1, 2)[0], "unknown")


if __name__ == "__main__":
    unittest.main()
