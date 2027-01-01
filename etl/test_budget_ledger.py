#!/usr/bin/env python3
"""Checks on the budget-adjustment table reader (etl/parse_fiscal_impact.py
budget_tables, table_sides) and on web/public/data/budget-ledger-2026.json
(etl/build_budget_ledger.py). The table cases quote the Town's own resolutions."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "etl"))
from parse_fiscal_impact import budget_tables, table_sides  # noqa: E402
from build_budget_ledger import clean_name, effect, kind_of, source_of, zero_key  # noqa: E402

LEDGER = json.loads((ROOT / "web/public/data/budget-ledger-2026.json").read_text())
BASELINE = {l["account"]: l for l in json.loads((ROOT / "web/public/data/budget-supplement/current-lines.json").read_text())["lines"]}


class TableReaderTest(unittest.TestCase):
    def test_from_then_to(self):
        # 2026-934, October 20, 2026.
        t = budget_tables(
            "RESOLVED, that the Town Board be, and is hereby authorized to adopt the following\n"
            "budget adjustments;\n  FROM           TO\n"
            "DA1-9999-000-00000-0 Appropriated Fund Balance        $100,000\n"
            "DA1-5-5140-408-000-00000 Misc –R&M – Drainage                  $100,000\nAnd be it further"
        )
        self.assertEqual(len(t), 1)
        self.assertTrue(t[0]["read"])
        self.assertEqual([r["side"] for r in t[0]["rows"]], ["from", "to"])
        self.assertEqual(t[0]["rows"][0]["code"], "DA1-9999-000-00000-0")

    def test_one_source_many_lines(self):
        # 2026-936, October 20, 2026: property taxes pay for three lines.
        t = budget_tables(
            "RESOLVED, that the Town Board hereby authorizes the following adjustments to the\n"
            "2027 Preliminary Budget:\nFROM                    TO\n"
            "A01-1001-001-00000-A  Property Taxes                           $1,949\n"
            "A01-5-5010-101-NON-00000  Highway Admin Personal Services         $1,603\n"
            "A01-9-9010-801-NON-00000  NYS Retirement                                      $   223\n"
            "A01-9-9030-805-NON-00000  FICA                                                        $   123\n"
            "And be it further"
        )
        self.assertEqual([r["side"] for r in t[0]["rows"]], ["from", "to", "to", "to"])

    def test_blocks(self):
        self.assertEqual(table_sides([92059, 92059, 7212941, 7212941]), ["from", "to", "from", "to"])  # 2026-642
        self.assertEqual(table_sides([20000, 30000, 50000, 100000]), ["from", "from", "from", "to"])  # 2026-156
        self.assertEqual(table_sides([37500, 37500, 75000]), ["from", "from", "to"])  # 2026-272
        self.assertEqual(
            table_sides([5518376, 8100000, 1374609, 11297075, 946692, 481624, 41624, 440000]),  # 2026-1027
            ["from", "from", "to", "to", "to", "from", "to", "to"],
        )

    def test_unbalanced_table_is_not_guessed(self):
        self.assertIsNone(table_sides([1, 2, 4]))


class SignsTest(unittest.TestCase):
    def test_effects(self):
        self.assertEqual(effect("from", "revenue"), ("revenue", 1))
        self.assertEqual(effect("to", "revenue"), ("revenue", -1))
        self.assertEqual(effect("to", "appropriation"), ("appropriation", 1))
        self.assertEqual(effect("from", "appropriation"), ("appropriation", -1))

    def test_a_bracket_left_open_is_dropped(self):
        self.assertEqual(clean_name("Contingencies ("), "Contingencies")
        self.assertEqual(clean_name("Police - Supplies (Drone Maint.)"), "Police - Supplies (Drone Maint.)")
        self.assertIsNone(clean_name(None))

    def test_code_shapes(self):
        self.assertEqual(kind_of("A01-1-1010-101-NON-00000"), "appropriation")
        self.assertEqual(kind_of("A01-2705-000-00000-7"), "revenue")
        # 2026-23 takes $500 from the State's code for unassigned fund balance, where other tables print 9999.
        self.assertEqual((kind_of("A01-917-000-00000"), source_of("A01-917-000-00000")), ("revenue", "savings"))
        self.assertEqual(zero_key("A06-7-7310-415-00000-00000"), zero_key("A06-7-7310-415-000-00000"))


class LedgerTest(unittest.TestCase):
    def entry(self, number):
        return next(e for e in LEDGER["resolutions"] + LEDGER["otherBudgets"] if e["number"] == number)

    def test_every_applied_resolution_balances(self):
        # What a resolution adds to spending it adds to revenue or takes from another line.
        for e in LEDGER["resolutions"]:
            spend = sum(l["delta"] for l in e["lines"] if l["changes"] == "appropriation")
            revenue = sum(l["delta"] for l in e["lines"] if l["changes"] == "revenue")
            self.assertAlmostEqual(spend, revenue, delta=0.5, msg=e["number"])

    def test_drainage_transfer(self):
        e = self.entry("2026-934")
        self.assertEqual(e["method"], "resolution table")
        self.assertEqual({l["code"]: l["delta"] for l in e["lines"]},
                         {"DA1-9999-000-00000-0": 100000.0, "DA1-5-5140-408-000-00000": 100000.0})

    def test_the_voted_table_wins_over_section_g(self):
        # 2026-765: the table moves $280,000 of fund balance; section G says $150,000.
        e = self.entry("2026-765")
        self.assertEqual(next(l["delta"] for l in e["lines"] if l["code"] == "A01-9999-000-00000-0"), 280000.0)

    def test_next_years_budget_is_not_applied_to_2026(self):
        e = self.entry("2026-936")
        self.assertEqual(e["changesBudget"], "2027 preliminary")
        self.assertNotIn("2026-936", {e["number"] for e in LEDGER["resolutions"]})

    def test_amended_is_adopted_plus_changes(self):
        for a in LEDGER["accounts"]:
            start = BASELINE[a["code"]]["adopted"] if a["code"] in BASELINE else 0.0
            self.assertAlmostEqual(a["amended"], start + sum(c["delta"] for c in a["changes"]), delta=0.01, msg=a["code"])

    def test_a_replacing_resolution_is_counted_once(self):
        # 2026-63 (January 21, 2026) replaces 2026-17's table with the right project number.
        applied = {r["number"] for r in LEDGER["resolutions"]}
        self.assertIn("2026-63", applied)
        self.assertNotIn("2026-17", applied)
        self.assertEqual([(s["number"], s["replacedBy"]) for s in LEDGER["superseded"]], [("2026-17", "2026-63")])
        self.assertFalse(any(a["code"].endswith("82520") or "-82520-" in a["code"] for a in LEDGER["accounts"]))
        name = [l["name"] for r in LEDGER["resolutions"] if r["number"] == "2026-63" for l in r["lines"]][0]
        self.assertEqual(name, "Developer Fees")

    def test_counts_add_up(self):
        c = LEDGER["counts"]
        self.assertEqual(c["applied"], len(LEDGER["resolutions"]))
        self.assertEqual(c["needsReview"], len(LEDGER["needsReview"]))
        self.assertEqual(sum(c["byMethod"].values()), c["applied"])


if __name__ == "__main__":
    unittest.main()
