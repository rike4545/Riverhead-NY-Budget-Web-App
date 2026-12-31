#!/usr/bin/env python3
"""web/public/data/private-pay.json: how fast pay rose at private companies in the New York area, typed from the Bureau of Labor Statistics."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOC = json.loads((ROOT / "web/public/data/private-pay.json").read_text(encoding="utf-8"))
YEARS = {int(y): q for y, q in DOC["years"].items()}


def growth(since: int) -> float:
    """Each quarter's 12-month changes multiplied from year to year, then the latest year's quarters averaged, as web/lib/pay-and-inflation.ts does it."""
    last = max(YEARS)
    chains = []
    for quarter in range(len(YEARS[last])):
        up = 1.0
        for y in range(since + 1, last + 1):
            up *= 1 + YEARS[y][quarter] / 100
        chains.append(up)
    return sum(chains) / len(chains)


class PrivatePay(unittest.TestCase):
    def test_every_quarter_is_there(self):
        years = sorted(YEARS)
        self.assertEqual(years, list(range(2009, years[-1] + 1)))
        for y in years[:-1]:
            self.assertEqual(len(YEARS[y]), 4, y)
        self.assertIn(len(YEARS[years[-1]]), (1, 2, 3, 4))
        for y, changes in YEARS.items():
            for c in changes:
                self.assertTrue(0.5 <= c <= 6 and round(c, 1) == c, (y, c))

    def test_the_bureaus_releases(self):
        """What each release says for the New York area's wages and salaries, read on December 31, 2026."""
        said = {"2025-03": 3.2, "2025-12": 3.3, "2026-03": 3.2, "2026-06": 3.1, "2026-09": 2.7}
        self.assertEqual(set(said) - set(DOC["releases"]), set())
        for quarter, url in DOC["releases"].items():
            y, month = map(int, quarter.split("-"))
            self.assertRegex(url, r"^https://www\.bls\.gov/regions/northeast/news-release/20\d\d/employmentcostindex_newyork_20\d{6}\.htm$")
            # A release comes out about five weeks after its quarter ends.
            out = int(re.search(r"_(\d{4})(\d\d)\d\d\.htm", url)[1]) * 12 + int(re.search(r"_(\d{4})(\d\d)\d\d\.htm", url)[2])
            self.assertIn(out - (y * 12 + month), (1, 2, 3), url)
            if quarter in said:
                self.assertEqual(YEARS[y][month // 3 - 1], said[quarter], quarter)
        latest = max(DOC["releases"])
        self.assertEqual((max(YEARS), len(YEARS[max(YEARS)])), (int(latest[:4]), int(latest[5:]) // 3))
        self.assertEqual(DOC["url"], DOC["releases"][latest])

    def test_it_is_the_wages_of_private_companies_here(self):
        for words in ("wages and salaries", "private industry workers", "New York-Newark", "12 months"):
            self.assertIn(words, DOC["title"])
        self.assertEqual(DOC["series"], "CIU20200000000LIA")

    def test_growth_is_near_the_yearly_changes(self):
        # Averaging each year's four changes and multiplying gives nearly the same: a typing slip in one quarter would part them.
        for since in (2009, 2014, 2019, 2023):
            rough = 1.0
            for y in range(since + 1, max(YEARS) + 1):
                rough *= 1 + sum(YEARS[y]) / len(YEARS[y]) / 100
            self.assertAlmostEqual(growth(since), rough, delta=0.012 * rough)


if __name__ == "__main__":
    unittest.main()
