"""Tests for build_housing_vacancy.py: the Comptroller's grouping, the margins, and the published file."""

import copy
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_housing_vacancy as m  # noqa: E402

KEPT = json.loads(m.KEPT.read_text(encoding="utf-8"))


class Margins(unittest.TestCase):
    def test_a_share_uses_the_census_formula(self):
        # Riverhead, 2020-2024: 2,296 ± 354 of 16,498 ± 537 homes.
        self.assertAlmostEqual(m.share_margin(2296, 354, 16498, 537) * 100, 2.1, places=1)

    def test_a_share_that_would_need_the_root_of_a_negative_number(self):
        self.assertAlmostEqual(m.share_margin(90, 5, 100, 10), ((5**2 + 0.9**2 * 10**2) ** 0.5) / 100)


class Build(unittest.TestCase):
    def test_the_published_file_is_what_the_kept_tables_give(self):
        self.assertEqual(json.loads(m.OUT.read_text(encoding="utf-8")), json.loads(json.dumps(m.build(KEPT))))

    def test_suffolk_is_the_comptrollers_row(self):
        suffolk = m.build(KEPT)["survey"]["suffolk"]
        self.assertEqual({k: suffolk[k] for k in m.REPORT_SUFFOLK}, m.REPORT_SUFFOLK)
        self.assertEqual([suffolk["percent"][k] for k in ("vacant", "seasonal", "market", "other")], [11.7, 7.6, 2.1, 2.0])

    def test_a_changed_table_stops_the_build(self):
        for table, column in (("ACSDT5Y2024.B25004 " + m.SUFFOLK, "B25004_006E"), ("ACSDT5Y2024.B25002 " + m.TOWNS, "B25002_001E"), ("DECENNIALDHC2020.H5 " + m.TOWNS, "H5_008N")):
            broken = copy.deepcopy(KEPT)
            head, row = broken["tables"][table][0], broken["tables"][table][1]
            row[head.index(column)] = str(int(row[head.index(column)]) + 7)
            with self.assertRaises(ValueError, msg=table):
                m.build(broken)

    def test_every_hamlet_is_there_and_no_other_place(self):
        self.assertEqual(sorted(h["name"] for h in m.build(KEPT)["count"]["hamlets"]), m.HAMLETS)
        self.assertFalse(m.is_hamlet("Riverhead city, New York") or m.is_hamlet("Laurel CDP, New York"))


if __name__ == "__main__":
    unittest.main()
