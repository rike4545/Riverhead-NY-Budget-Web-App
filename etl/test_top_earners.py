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


def row(name, title, regular, overtime, gross, buyout=0, status="Active", union="", dept="Dept", pay_class="Class", holiday=0):
    return f'2025,"{name}",{dept},{title},{pay_class},{union},{regular},{overtime},{gross},0,{holiday},0,{buyout},0,2000,,{status}\n'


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

    def test_the_job_held_that_year_beats_the_reports_later_one(self):
        # The report's title is the job held when the file was made; `held` has the year's own, and the longer job of two.
        path = csv_file([row("Later, L", "Police Officer", 60000, 900, 61000), row("Both, B", "Lieutenant  Police-Towns and Village", 190000, 0, 205000)])
        held = {(2025, "Later, L"): ("Office Assistant",) * 2, (2025, "Both, B"): ("Sergeant; Lieutenant", "Police Sergeant")}
        rows = te.load(path, held)
        self.assertEqual([r["title"] for r in rows], ["Office Assistant", "Sergeant; Lieutenant"])
        police = te.summarize(2025, rows)["police"]
        self.assertEqual((police["paid"], police["overtime"], police["over"]["200000"]), (1, 0, 1))
        with self.assertRaises(KeyError):  # someone the payroll records leave out stops the build
            te.load(path, {(2025, "Later, L"): ("Clerk", "Clerk")})

    def test_every_year_has_its_police_from_the_payroll_records(self):
        held = te.titles()
        paid = {y: te.load(te.PAYROLL / f"gross-earnings-{y}.csv", held) for y in range(2018, 2026)}
        for year, rows in paid.items():
            police = te.summarize(year, rows)["police"]
            self.assertTrue(100 <= police["paid"] <= 130, (year, police["paid"]))
            # Nobody paid $100,000 or more, or any overtime, is without a job to count by.
            self.assertEqual([r["name"] for r in rows if not r["job"] and (r["gross"] >= 100_000 or r["overtime"])], [])
        # Last on the Board's list in 2014 and marked retired. The Town still pays them a buy-out code, but they are not an officer at work.
        self.assertNotIn("Parkin, Christopher T", [r["name"] for r in paid[2025] if te.is_police(r)])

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

    def test_police_department_counts_its_civilians_and_part_timers(self):
        rows = te.load(csv_file([
            row("Chief, A", "Police Chief III", 200000, 0, 250000, dept="Headquarters", holiday=9000),
            row("Officer, B", "Police Officer", 120000, 30000, 190000, dept="Squad 1 - Police", union="PBA", holiday=8000),
            row("Dog, C", "Police Officer", 120000, 0, 140000, dept="K-9", union="PBA", status="Retired"),
            row("Det, D", "Detective", 130000, 0, 150000, dept="Detectives", union="PBA"),
            row("Cope, E", "Police Officer", 110000, 0, 120000, dept="COPE Comm Oriented Police Enforce", union="PBA"),
            row("Clerk, F", "Account Clerk", 60000, 0, 62000, dept="Police Clerical", union="CSE"),
            row("Summer, G", "Police Officer P/T Seasonal", 20000, 0, 20000, dept="P/T Police", pay_class="Police Part Time"),
            row("Disp, H", "Public Safety Dispatcher I", 60000, 50000, 120000, dept="PSD - Public Safet Disp", union="CSE"),
            row("Hwy, I", "Laborer", 50000, 5000, 55000, dept="General Repairs Highway", union="CSE"),
        ]))
        d = te.summarize(2025, rows)["policeDept"]
        self.assertEqual((d["paid"], d["civilians"], d["partTime"], d["over200k"]), (7, 1, 1, 1))
        self.assertEqual(d["gross"], 932000)
        self.assertEqual((d["overtime"], d["holiday"]), (30000, 17000))
        self.assertEqual(d["fullTime"], {"paid": 5, "gross": 850000, "left": 1})

    def test_a_year_without_departments_has_no_police_department(self):
        rows = te.load(csv_file([row("A, A", "", 100000, 0, 120000, dept="")]))
        self.assertIsNone(te.summarize(2019, rows)["policeDept"])

    def test_listed_people_keep_only_the_published_fields(self):
        rows = te.load(csv_file([row("A, A", "Police Officer", 100000, 5000, 120000, holiday=4000)]))
        listed = te.build({2025: rows})["top"][0]
        self.assertEqual(set(listed), set(te.LISTED_FIELDS) | {"police", "left"})

    def test_reads_the_real_2025_report(self):
        rows = te.load(te.PAYROLL / "gross-earnings-2025.csv", te.titles())
        s = te.summarize(2025, rows)
        self.assertEqual((s["paid"], s["over"]["100000"], s["over"]["200000"]), (574, 137, 31))
        self.assertEqual(s["police"]["over"]["200000"], 28)
        # Newsday (December 16, 2026): "Average pay for members of town and city
        # police departments was highest in Riverhead, reaching $152,158".
        d = s["policeDept"]
        self.assertEqual((d["paid"], d["civilians"], d["partTime"]), (120, 9, 5))
        self.assertEqual(round(d["gross"] / d["paid"]), 152158)
        self.assertEqual((d["fullTime"]["paid"], d["fullTime"]["left"]), (106, 6))


if __name__ == "__main__":
    unittest.main()
