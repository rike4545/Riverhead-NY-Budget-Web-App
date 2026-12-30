#!/usr/bin/env python3
"""Checks on web/public/data/salary/pay-and-inflation.json (etl/build_pay_and_inflation.py)."""
import json
import re
import unittest
from pathlib import Path

import build_pay_and_inflation as b

ROOT = Path(__file__).resolve().parent.parent
DOC = json.loads(b.OUT.read_text())
ROWS = {r["name"]: r for r in DOC["salaries"]}
flat = lambda s: re.sub(r"\s+", " ", s)
RECORD = flat((ROOT / b.EXCERPT).read_text())


def listed(year, name):
    return next(r for r in b.salaries(year) if r["name"] == name)


class PayAndInflationTest(unittest.TestCase):
    def test_file_is_what_the_records_give(self):
        self.assertEqual(json.loads(json.dumps(b.build())), DOC, "run python3 etl/build_pay_and_inflation.py")

    def test_every_2026_salary_is_here_once(self):
        now = b.salaries(b.NOW)
        self.assertGreater(len(now), 250)
        self.assertEqual(sorted(r["name"] for r in now), sorted(r["name"] for r in DOC["salaries"]))
        for r in now:
            self.assertEqual(ROWS[r["name"]]["pay"], r["annual"], r["name"])

    def test_a_row_without_a_2019_figure_says_why(self):
        for r in DOC["salaries"]:
            if r["then"] is None:
                self.assertTrue(r["note"], r["name"])
        compared = [r for r in DOC["salaries"] if r["then"] is not None]
        self.assertGreater(len(compared), 0.9 * len(DOC["salaries"]))
        self.assertGreater(min(r["then"] for r in compared), 25_000)

    def test_raises_reproduce_every_list(self):
        for c in DOC["checked"]["lists"]:
            self.assertGreaterEqual(c["matched"], 15, c)
            self.assertLess(c["largestMiss"], b.CENTS, c)
        # Without the raises between them, 2018 and 2019 are the same list: the 2019 raise came that July.
        self.assertEqual(DOC["checked"]["lists"][0], {"list": 2019, "matched": 29, "largestMiss": 0.0})
        self.assertGreater(DOC["checked"]["confirmed"], 0.85 * DOC["checked"]["carriedBack"])

    def test_late_raises_match_dated_appointments(self):
        # The January 2019 list has a dispatcher at Group 1, step 10. By August the Board gave that step's pay as $56,012.75.
        january = {r["annual"] for r in b.salaries(2019) if b.grade(r) == "1/10" and "Dispatcher" in r["title"]}
        self.assertEqual(january, {55_321.23})
        self.assertIn("Group 1, Step 10 of the CSEA Public Safety Dispatchers Salary Schedule which is $56,012.75", RECORD)
        self.assertAlmostEqual(b.raise_by(55_321.23, b.CSEA[2019]), 56_012.75, delta=0.01)
        # And the 1% for 2020 is the only other raise between that August and January 2020.
        self.assertIn("Group 17, Step 19 the CSEA Operational and Technical Salary Schedule which is $79,838.49", RECORD)
        self.assertEqual({r["annual"] for r in b.salaries(2020) if b.grade(r) == "17/19"}, {80_636.88})
        self.assertAlmostEqual(b.raise_by(79_838.49, b.CSEA[2020]), 80_636.88, delta=0.02)
        # 2023: Group 9, step 4 paid $55,358.19 by July 30, and the 2024 list has the group's steps 2% above it.
        self.assertIn("Group 9, Step 4 of the CSEA Operational and Technical Salary Schedule which is $55,358.19", RECORD)

    def test_2026_civilian_terms_are_the_contracts(self):
        terms = (ROOT / "web/lib/raises-2027.ts").read_text()
        m = re.search(r"\{ year: 2026, pct: ([\d.]+), flat: ([\d_]+) \}", terms)
        self.assertEqual((float(m[1]) * 100, int(m[2].replace("_", ""))), b.CSEA[2026])

    def test_police_schedule_is_the_contracts_and_the_lists(self):
        table = RECORD[RECORD.index("PBA SALARY SCHEDULE 2023 TO 2026"):RECORD.index("DETECTIVE SALARY SCHEDULE")]
        for i, step in enumerate(["ACADEMY", "1ST YEAR OFFICER", "2ND YEAR OFFICER", "3RD YEAR OFFICER", "4TH YEAR OFFICER", "5TH YEAR OFFICER", "6TH YEAR OFFICER"]):
            row = re.search(step + r" ((?:\$ [\d,.]+ ?){4})", table)[1]
            self.assertEqual([float(x.replace(",", "")) for x in re.findall(r"[\d,.]+\d", row)], [b.OFFICER_CONTRACT[y][i] for y in range(2023, 2027)], step)
        for y in (2024, 2025):
            self.assertLessEqual({r["annual"] for r in b.salaries(y) if r["title"] == "Police Officer"}, set(b.OFFICER_CONTRACT[y]), y)
        self.assertEqual({r["annual"] for r in b.salaries(2019) if r["title"] == "Police Officer"}, set(b.OFFICER_2019))
        # The site's own schedule, on the payroll page, is the same one.
        site = (ROOT / "web/lib/pba-step-schedule.ts").read_text().replace("_", "")
        for rates in b.OFFICER_CONTRACT.values():
            for rate in rates:
                self.assertIn(f"{rate:.2f}", site)

    def test_camera_money_is_the_whole_difference_in_2026(self):
        self.assertEqual(b.CAMERA, {"PBA": 2_550.00, "SOA": 2_620.00})
        for words in ("receive $2,000 (prorated for the 2025 calendar year) to be incorporated into base salary", "Receive an additional $500 to be incorporated into base salary"):
            self.assertIn(words, RECORD)
        top = max(r["annual"] for r in b.salaries(2026) if r["title"] == "Police Officer")
        self.assertAlmostEqual(top, b.OFFICER_CONTRACT[2026][-1] + b.CAMERA["PBA"], places=2)
        sergeant = max(r["annual"] for r in b.salaries(2026) if r["title"] == "Sergeant")
        self.assertAlmostEqual(sergeant, b.SERGEANT_CONTRACT[2026] + b.CAMERA["SOA"], places=2)
        self.assertIn("Sergeant $ 164,549.37 $ 167,840.35 $ 174,553.97 $ 185,027.21", RECORD)

    def test_why_it_starts_in_2019(self):
        # Four raises at once between the January 2018 and January 2019 police lists.
        def carried(pay, *raises):
            for r in raises:
                pay = round(pay * (1 + r / 100), 2)
            return pay
        top = {y: max(r["annual"] for r in b.salaries(y) if r["title"] == "Police Officer") for y in (2018, 2019)}
        self.assertAlmostEqual(carried(top[2018], 1.5, 2, 2, 2), top[2019], delta=0.02)
        for title in ("Sergeant", "Lieutenant"):
            pay = {y: max(r["annual"] for r in b.salaries(y) if r["title"] == title) for y in (2018, 2019)}
            self.assertAlmostEqual(carried(pay[2018], 2, 2, 2, 2), pay[2019], delta=0.02)
        self.assertEqual(DOC["start"], 2019)

    def test_contract_words_are_in_the_record(self):
        pages = re.split(r"===== (?=\w+ \d+, \d{4}, packet page)", RECORD)
        for c in DOC["contracts"]:
            self.assertIn(c["words"], RECORD, c["resolution"])
            page = next(p for p in pages if f"packet page {c['page']} (file {c['file']})" in p)
            self.assertIn(c["words"], page, c["resolution"])
            for n in c["resolution"].split(" and "):
                self.assertTrue(n in RECORD or n == "2025-674", n)
        kept = json.loads((ROOT / "etl/data/meetings/union-agreement-excerpts.json").read_text())
        self.assertIn("2025-674", kept["2025-08-05"]["resolutions"])

    def test_elected_and_manager_pay_comes_from_the_2019_list(self):
        for title in ("Town Supervisor", "Town Clerk", "Receiver of Taxes", "Town Attorney", "Chief Accountant", "Town Personnel Officer"):
            then = {r["annual"] for r in b.salaries(2019) if r["title"] == title}
            self.assertEqual({r["then"] for r in DOC["salaries"] if r["title"] == title}, then, title)
        self.assertEqual({r["then"] for r in DOC["salaries"] if r["title"] == "Council member"}, {48_955})
        # The office's 2026 salary, which the Supervisor did not take in full, as the budget hearing's notice gives it.
        self.assertIn("y2026: 118_919", (ROOT / "web/lib/raises-2027.ts").read_text())
        self.assertEqual(DOC["supervisor"]["office"], 118_919)

    def test_a_first_salary_is_the_persons_own(self):
        for r in DOC["salaries"]:
            if not r["first"]:
                continue
            name = b.SAME_PERSON.get(r["name"], r["name"])
            y = r["first"]["year"]
            rec = listed(y, name)
            self.assertAlmostEqual(r["first"]["pay"], b.settled(rec, y), places=2, msg=name)
            for earlier in range(b.START, y):
                self.assertNotIn(name, {x["name"] for x in b.salaries(earlier)}, name)
            self.assertEqual(r["own"][str(y)], r["first"]["pay"], name)
            self.assertEqual(min(r["own"]), str(y), name)
        for r in DOC["salaries"]:
            self.assertEqual(r["own"][str(b.NOW)], r["pay"], r["name"])

    def test_lists_leave_the_sewer_district_out_every_year(self):
        self.assertFalse([r for r in b.salaries(2026) if r["group"].startswith("Sewer")])
        for row in DOC["lists"]:
            rows = [r for r in b.salaries(row["year"]) if not r["group"].startswith("Sewer")]
            self.assertEqual(row["salaries"], len(rows), row["year"])
            self.assertAlmostEqual(row["pay"], sum(b.settled(r, row["year"]) for r in rows), delta=0.02)


if __name__ == "__main__":
    unittest.main()
