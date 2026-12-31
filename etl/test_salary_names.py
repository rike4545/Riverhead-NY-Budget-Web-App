#!/usr/bin/env python3
"""Salary-schedule names: suffixes, two-word surnames and middle initials.

The 2026 parser read one word on each side of the comma, so "Seal Jr., John"
became "Seal Jr.," the "John Police Officer" and "Perez Avalos, Nelson" became
"Perez Avalos," the "Nelson Police Officer". With the name unmatched, each was
counted "New in 2026" and left out of the raise comparison. The 2022-2025
parser dropped "Anderson, Jr., Richard" from every year. And the 2026 agenda
packet's check register -- fund totals in four columns -- read as fifteen
people, among them "Fund, General" at $63,884 and "Fund, Highway" at $166,755.

Until December 23, 2026 the 2026 parser also kept one row for each name, the
last. Six people with a stipend or a second post lost their salary to it: the
Police Chief read $6,000, "down 97.3%". And it read nine job titles in the
sewer district's schedule, which prints no names beside its pay, as people.

Until December 31, 2026 the comparison went by names and wording. It called 29
people promoted, six of them only because the Board had given their job another
title, and took the January 2025 list as that year's pay, though 48 raises voted
the same night came on top of it. It goes by person and by vote now.
"""

import json
import re
import unittest
from pathlib import Path

import job_records as jr
from parse_salary_2026 import LISTED, MIN_COMPARED, key, parse_2026, parse_row_2026
from parse_salary_schedule import match_key, parse_row

ROOT = Path(__file__).resolve().parent.parent
SALARY = ROOT / "web/public/data/salary"
COMPARISON = json.loads((SALARY / "comparison-2025-2026.json").read_text())
RAISES, SUMMARY = COMPARISON["records"], COMPARISON["summary"]
# A check-register fund code ("5-A01", "X-EW3") or its "All Funds" total line.
FUND_CODE = re.compile(r"\b[0-9X]-[A-Z]{1,3}\d{1,2}\b|All Funds")


class Parse2026(unittest.TestCase):
    def check(self, line, name, title):
        got = parse_row_2026(line)
        self.assertIsNotNone(got, line)
        self.assertEqual((got[0], got[2]), (name, title), line)

    def test_suffix_on_the_surname(self):
        self.check("Seal Jr., John Police Officer $ 152,900.66", "Seal Jr., John", "Police Officer")
        self.check("McCabe Sr., Sean M. Member-Chair $ 1,940.00", "McCabe Sr., Sean M", "Member-Chair")

    def test_suffix_after_the_comma(self):
        self.check("Anderson, Jr., Richard Detective Grade I $ 175,080.43", "Anderson Jr., Richard", "Detective Grade I")

    def test_two_word_surname(self):
        self.check("Perez Avalos, Nelson Police Officer $ 136,733.86", "Perez Avalos, Nelson", "Police Officer")

    def test_middle_initial(self):
        self.check("Baier, Joseph H. Member $ 10,800.00", "Baier, Joseph H", "Member")

    def test_plain_rows_unchanged(self):
        self.check("Anderson, Peter Police Officer $ 152,900.66", "Anderson, Peter", "Police Officer")
        self.check("Harden, Jordan 3/10 Assistant Recreation Program Coordinator 69,765.69",
                   "Harden, Jordan", "Assistant Recreation Program Coordinator")

    def test_fund_totals_are_not_people(self):
        self.assertIsNone(parse_row_2026(
            "Recreation Program Fund               5-A06           3,471.12             0.00             0.00         3,471.12"))
        self.assertIsNone(parse_row_2026(
            "General Fund                          5-A01         764,358.57             0.00         6,812.28       771,170.85"))


class TwoRowsForOnePerson(unittest.TestCase):
    def test_both_rows_are_kept(self):
        rows = [(r["title"], r["annual2026"]) for r in parse_2026() if r["name"] == "Wooten, James"]
        self.assertEqual(rows, [("Town Clerk", 96085.0), ("Registrar of Vital Statistics", 5000.0)])

    def test_the_main_job_is_the_larger_salary_in_either_order(self):
        line = lambda title, amount: {"title": title, "amount": amount, "per": "year", "group": "General Fund", "since": ""}
        rows = [line("Registrar of Vital Statistics", 5000.0), line("Town Clerk", 96085.0), line("Account Clerk", 1000.0)]
        for order in (rows, rows[::-1]):
            self.assertEqual(jr.main_line(order)["title"], "Town Clerk")

    def test_a_schedule_without_names_is_left_out(self):
        titles = re.compile(r"^(?:Mechanic|Treatment|Trt|Tmt|Waste|Wastewater|Account|Dist),")
        self.assertEqual([r["name"] for r in parse_2026() if titles.match(r["name"])], [])


class ParseEarlierYears(unittest.TestCase):
    def test_suffix_after_the_comma_is_kept(self):
        got = parse_row("Anderson, Jr., Richard Detective Grade II 164,101.77$")
        self.assertIsNotNone(got)
        self.assertEqual((got[0], got[2]), ("Anderson Jr., Richard", "Detective Grade II"))

    def test_other_names_unchanged(self):
        self.assertEqual(parse_row("Seal Jr., John Police Officer 146,683.57$")[0], "Seal Jr., John")
        self.assertEqual(parse_row("Baier, Joseph H. Member 10,800.00$")[0], "Baier, Joseph H")


class Matching(unittest.TestCase):
    def test_suffix_does_not_block_a_match(self):
        # The schedules print the suffix; the payroll mostly does not.
        for k in (key, match_key):
            self.assertEqual(k("Seal Jr., John"), k("Seal, John W"))
            self.assertEqual(k("DeLong, Angelo"), k("DeLong Jr., Angelo B"))
            self.assertEqual(k("West, John"), k("West II, John R"))
            self.assertNotEqual(k("Seal, Jayme E"), k("Seal, John W"))


class Datasets(unittest.TestCase):
    def test_every_record_is_a_named_person(self):
        for path in sorted(SALARY.glob("authorized-20*.json")):
            for r in json.loads(path.read_text())["records"]:
                where = f"{path.name}: {r['name']!r} / {r['title']!r}"
                self.assertEqual(r["name"].count(","), 1, where)
                self.assertFalse(r["name"].rstrip().endswith(","), where)
                self.assertIsNone(re.match(r"[A-Z]\.? ", r["title"]), where)
                self.assertIsNone(FUND_CODE.search(r["title"]), where)

    def test_each_row_is_the_pay_the_board_had_set(self):
        """Worked out again here from the lists and the votes, person by person."""
        lines = {(r["person"], r["year"], r["amount"]) for r in jr.rows()}
        self.assertEqual(len(RAISES), len({r["name"] for r in RAISES}))
        by_name = {(r["name"], r["year"]): r["person"] for r in jr.rows()}
        for r in RAISES:
            person = by_name.get((r["name"], 2026)) or next(p for (n, y), p in by_name.items() if y == 2026 and key(n) == key(r["name"]))
            for year in (2025, 2026):
                pay, printed = r[f"annual{year}"], r.get(f"listed{year}", r[f"annual{year}"])
                if pay is None:
                    continue
                self.assertIn((person, year, printed), lines, r["name"])
                # Where the figures differ, a vote that took effect by the night of the list explains it.
                if pay != printed:
                    votes = [v for v in jr.pay_votes().get(person, []) if printed and v["effective"][:4] == str(year) or v["effective"] < LISTED[year]]
                    moves = [c for c in jr.changes_by_person().get(person, []) if jr.starts(c) <= LISTED[year] and "pay" in c]
                    self.assertTrue(votes or moves, r["name"])
            if r["comparable"]:
                self.assertGreaterEqual(min(r["annual2025"], r["annual2026"]), MIN_COMPARED)
                self.assertAlmostEqual(r["raise"], r["annual2026"] - r["annual2025"], places=2)
        # The only one paid less in 2026 retired and kept a seat on a board, so there is no raise to measure.
        self.assertEqual([r["name"] for r in RAISES if r["comparable"] and r["raise"] < 0], [])

    def test_a_promotion_is_a_vote(self):
        promoted = [r for r in RAISES if r.get("promoted") and r["comparable"]]
        self.assertEqual((len(promoted), SUMMARY["promotions"]), (23, 23))
        for r in promoted:
            self.assertIn(r["how"], ("promoted", "appointed"), r["name"])
            self.assertGreater(r["raise"], 0, r["name"])
            self.assertNotEqual(r["title2025"], r["title2026"], r["name"])
        # Six jobs the Board reclassified, each called a promotion before.
        retitled = {r["name"] for r in RAISES if r.get("how") == "reclassified"}
        self.assertEqual(retitled, {"Witt, Jeffrey", "Berry, Justin", "Ruales, Hernan", "Sheppard, Joseph", "Pressgrove, Andrew", "Hodun, Heather"})
        self.assertFalse([r["name"] for r in RAISES if r["name"] in retitled and r["promoted"]])
        # A title that changed has a vote behind it.
        for r in RAISES:
            if r["comparable"] and r["title2025"] != r["title2026"]:
                self.assertTrue(r.get("resolution") and LISTED[2025] < r["changed"] <= LISTED[2026], r["name"])

    def test_the_summary_adds_up(self):
        raised = [r for r in RAISES if r["comparable"] and r["raise"] > 1]
        self.assertEqual((SUMMARY["count2026"], SUMMARY["compared"], SUMMARY["raised"]), (len(RAISES), sum(r["comparable"] for r in RAISES), len(raised)))
        self.assertAlmostEqual(SUMMARY["totalRaise"], sum(r["raise"] for r in raised), places=1)
        self.assertAlmostEqual(SUMMARY["avgRaise"], SUMMARY["totalRaise"] / len(raised), places=1)
        self.assertEqual(SUMMARY["medianRaisePct"], sorted(r["raisePct"] for r in raised)[len(raised) // 2])

    def test_2026_matches_the_officers_it_used_to_miss(self):
        by_name = {r["name"]: r for r in RAISES}
        for name in ("Seal Jr., John", "Perez Avalos, Nelson", "Anderson Jr., Richard", "Tam, Christopher", "Adla, Taleb", "Stasiukiewicz, Allison"):
            self.assertIn(name, by_name)
            self.assertIsNotNone(by_name[name]["annual2025"], f"{name} should match a 2025 salary")


if __name__ == "__main__":
    unittest.main(verbosity=1)
