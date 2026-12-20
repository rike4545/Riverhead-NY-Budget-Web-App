"""Tests for build_top_earners.py."""

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_top_earners as te  # noqa: E402

HEADER = "year,name,department,title,pay_class,union,regular,overtime,gross,longevity,holiday,stipend,buyout,retro,hire_year,hire_date,status\n"


def csv_file(lines):
    d = tempfile.mkdtemp()
    p = Path(d) / "gross-earnings-2025.csv"
    p.write_text(HEADER + "".join(lines), encoding="utf-8")
    return p


def row(name, title, regular, overtime, gross, buyout=0, status="Active", union=""):
    return f'2025,"{name}",Dept,{title},Class,{union},{regular},{overtime},{gross},0,0,0,{buyout},0,2000,,{status}\n'


class TopEarners(unittest.TestCase):
    def test_police_counts_every_rank_and_not_dispatchers(self):
        rows = te.load(csv_file([
            row("Chief, A", "Police Chief III", 200000, 0, 250000),
            row("Captain, B", "Captain  Police-Towns and Village", 200000, 0, 210000, union="NON"),
            row("Det, C", "Detective Sergeant", 150000, 20000, 205000, union="SOA"),
            row("Disp, D", "Public Safety Dispatcher I", 60000, 50000, 120000, union="CSE"),
            row("Eng, E", "Town Engineer", 180000, 0, 205000),
        ]))
        s = te.summarize(2025, rows)
        self.assertEqual(s["over"], {"100000": 5, "200000": 4, "300000": 0})
        self.assertEqual(s["police"]["over"]["200000"], 3)
        self.assertEqual(s["police"]["over"]["100000"], 3)
        self.assertEqual(s["police"]["overtime"], 20000)

    def test_people_with_no_pay_are_not_counted(self):
        rows = te.load(csv_file([row("A, A", "Clerk", 0, 0, 0, status="Retired"), row("B, B", "Clerk", 1000, 0, 1000)]))
        self.assertEqual(len(rows), 1)

    def test_other_pay_is_what_remains(self):
        (r,) = te.load(csv_file([row("A, A", "Detective", 100000, 10000, 150000, buyout=30000)]))
        self.assertEqual(r["other"], 10000)

    def test_a_year_without_titles_has_no_police_figure(self):
        rows = te.load(csv_file([row("A, A", "", 100000, 0, 120000)]))
        self.assertIsNone(te.summarize(2019, rows)["police"])

    def test_latest_year_lists_and_people_who_left(self):
        old = te.load(csv_file([row("Old, O", "Clerk", 50000, 0, 50000)]))
        new = te.load(csv_file([
            row("Top, T", "Police Chief III", 140000, 0, 391000, buyout=25000, status="Retired"),
            row("Next, N", "Police Officer", 90000, 85000, 255000, union="PBA"),
            row("Clerk, C", "Clerk", 50000, 0, 50000),
        ]))
        d = te.build({2024: old, 2025: new})
        self.assertEqual(d["latest"], 2025)
        self.assertEqual([p["name"] for p in d["top"]], ["Top, T", "Next, N", "Clerk, C"])
        self.assertTrue(d["top"][0]["left"] and d["top"][0]["police"])
        self.assertEqual([p["name"] for p in d["topOvertime"]], ["Next, N"])
        self.assertEqual([p["name"] for p in d["topBuyouts"]], ["Top, T"])
        self.assertEqual(d["over200kLeft"], 1)
        self.assertEqual([y["year"] for y in d["years"]], [2024, 2025])

    def test_reads_the_real_2025_report(self):
        rows = te.load(te.PAYROLL / "gross-earnings-2025.csv")
        s = te.summarize(2025, rows)
        self.assertEqual((s["paid"], s["over"]["100000"], s["over"]["200000"]), (574, 137, 31))
        self.assertEqual(s["police"]["over"]["200000"], 28)


if __name__ == "__main__":
    unittest.main()
