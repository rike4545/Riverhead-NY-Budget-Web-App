#!/usr/bin/env python3
"""Tests for etl/fetch_price_index.py and the file it keeps, web/public/data/price-index.json."""

import json
import sys
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "etl"))
import fetch_price_index as fpi  # noqa: E402

STORED = json.loads((ROOT / "web/public/data/price-index.json").read_text(encoding="utf-8"))
PUBLISHED = json.loads((ROOT / "etl/data/fringe/allowance-sources.json").read_text(encoding="utf-8"))["cpi"]


def answer(rows, series=fpi.SERIES, status="REQUEST_SUCCEEDED"):
    return {"status": status, "message": [], "Results": {"series": [{"seriesID": series, "data": rows}]}}


def row(year, month, value):
    return {"year": str(year), "period": f"M{month:02}", "value": str(value)}


class ReadAnswer(unittest.TestCase):
    def test_a_month_not_published_and_the_yearly_average_are_left_out(self):
        rows = [row(2025, 9, "347.120"), row(2025, 10, "-"), row(2025, 11, "348.990"), row(2025, 13, "345.511")]
        self.assertEqual(fpi.read_answer(answer(rows)), {2025: {9: 347.12, 11: 348.99}})

    def test_the_daily_limit_is_a_refusal(self):
        with self.assertRaises(fpi.Refused):
            fpi.read_answer({"status": "REQUEST_NOT_PROCESSED", "message": ["daily threshold"], "Results": {}})

    def test_another_series_is_an_error(self):
        with self.assertRaises(ValueError):
            fpi.read_answer(answer([row(2025, 1, 320)], series="CUUR0000SA0"))


class Years(unittest.TestCase):
    def test_an_average_is_of_the_months_there_are(self):
        years = fpi.yearly({2026: {1: 350.0, 2: 352.0, 3: 354.0}})
        self.assertEqual(years, {"2026": {"index": 352.0, "months": 3, "through": 3}})

    def test_a_half_rounds_up_as_the_bureau_does(self):
        self.assertEqual(fpi.yearly({2018: {1: 273.640, 2: 273.641}})["2018"]["index"], 273.641)

    def test_a_misplaced_figure_is_an_error(self):
        with self.assertRaises(ValueError):
            fpi.yearly({2026: {1: 350.0, 2: 35.2}})

    def test_the_new_year_waits_for_six_months(self):
        years = {"2026": {"index": 360.0, "months": 12, "through": 12}, "2027": {"index": 370.0, "months": 5, "through": 5}}
        self.assertEqual(fpi.base_year(years), 2026)
        years["2027"]["months"] = 6
        self.assertEqual(fpi.base_year(years), 2027)


class Merge(unittest.TestCase):
    old = {"2024": {"index": 334.209, "months": 12, "through": 12}, "2026": {"index": 360.2, "months": 11, "through": 11}}

    def test_the_year_in_progress_changes(self):
        fresh = {"2026": {"index": 360.6, "months": 12, "through": 12}}
        self.assertEqual(fpi.merge(self.old, fresh)["2026"], fresh["2026"])

    def test_a_finished_year_does_not(self):
        with self.assertRaises(ValueError):
            fpi.merge(self.old, {"2024": {"index": 335.0, "months": 12, "through": 12}})


class Behind(unittest.TestCase):
    def test_months_behind(self):
        years = {"2026": {"index": 360.2, "months": 11, "through": 11}}
        self.assertEqual(fpi.behind(years, date(2026, 12, 27)), 0)
        self.assertEqual(fpi.behind(years, date(2027, 1, 20)), 1)
        self.assertEqual(fpi.behind(years, date(2027, 3, 2)), 3)


class Main(unittest.TestCase):
    """The whole script, with an answer made up here in place of the Bureau's."""

    def run_it(self, ask, today, stored=None):
        import contextlib
        import io
        import tempfile

        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder) / "price-index.json"
            if stored:
                out.write_text(fpi.as_text(stored, date(2026, 12, 27)), encoding="utf-8")
            said = io.StringIO()
            with contextlib.redirect_stdout(said):
                code = fpi.main(ask=ask, today=today, out=out)
            return code, said.getvalue(), json.loads(out.read_text(encoding="utf-8"))

    def refuse(self, first, last):
        raise fpi.Refused("daily threshold")

    def test_it_asks_only_when_a_month_is_due(self):
        asked = []
        ask = lambda first, last: asked.append((first, last)) or answer([row(2026, m, 360 + m) for m in range(1, 13)])
        self.assertEqual(self.run_it(ask, date(2027, 1, 5), STORED["years"])[0], 0)
        self.assertEqual(asked, [])
        code, said, made = self.run_it(ask, date(2027, 1, 14), STORED["years"])
        self.assertEqual((code, asked, made["years"]["2026"]["months"]), (0, [(2018, 2027)], 12))

    def test_a_refusal_keeps_the_file_and_says_so(self):
        code, said, made = self.run_it(self.refuse, date(2027, 1, 14), STORED["years"])
        self.assertEqual((code, made["years"]), (0, STORED["years"]))
        self.assertIn("::warning::", said)

    def test_a_file_left_behind_fails(self):
        code, said, _ = self.run_it(self.refuse, date(2027, 3, 14), STORED["years"])
        self.assertEqual(code, 1)
        self.assertIn("more than two months behind", said)

    def test_the_first_build_has_every_year(self):
        code, _, made = self.run_it(lambda first, last: answer([row(2026, m, 360 + m) for m in range(1, 12)]), date(2026, 12, 27))
        self.assertEqual((code, min(made["years"]), made["base"]), (0, "1950", 2026))


class TheFile(unittest.TestCase):
    def test_it_matches_the_bureaus_published_averages(self):
        self.assertEqual(STORED["series"], PUBLISHED["series"])
        for year, average in PUBLISHED["annualAverage"].items():
            self.assertAlmostEqual(STORED["years"][year]["index"], average, places=3, msg=year)

    def test_every_year_is_there(self):
        years = [int(y) for y in STORED["years"]]
        self.assertEqual(years, list(range(years[0], years[-1] + 1)))
        self.assertEqual(years[0], fpi.FIRST)

    def test_the_base_follows_the_rule(self):
        self.assertEqual(STORED["base"], fpi.base_year(STORED["years"]))


if __name__ == "__main__":
    unittest.main()
