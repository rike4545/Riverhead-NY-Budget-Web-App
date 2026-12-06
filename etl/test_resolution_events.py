#!/usr/bin/env python3
"""Checks on personnel_terms (etl/parse_fiscal_impact.py) and
web/public/data/meetings/resolution-events.json (etl/build_resolution_events.py).

The parser cases quote the Town's own resolutions."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "etl"))
from parse_fiscal_impact import personnel_terms  # noqa: E402

DOC = json.loads((ROOT / "web/public/data/meetings/resolution-events.json").read_text())


class PersonnelTermsTest(unittest.TestCase):
    def test_annual_salary_and_step(self):
        # 2026-1003, November 17, 2026.
        t = personnel_terms(
            "Appoints an Automotive Equipment Operator to the Highway Department (Elliot Ward)",
            "NOW, THEREFORE, BE IT RESOLVED, that the Town Board accepts the Highway Personnel Request, to wit: the "
            "appointment of Elliot Ward effective December 7, 2026 to the position of Automotive Equipment Operator and "
            "sets his salary at Group 6, Step 4A of the CSEA Operational and Technical Salary Schedule which is "
            "$57,912.70 per annum; and be it RESOLVED, that the Personnel Officer and Financial Administrator are hereby directed",
        )
        self.assertEqual(t["kind"], "appointment")
        self.assertEqual(t["effective"], "2026-12-07")
        self.assertEqual(t["pay"]["basis"], "annual")
        self.assertEqual(t["pay"]["amount"], 57912.70)
        self.assertEqual((t["pay"]["group"], t["pay"]["step"]), ("6", "4A"))
        self.assertEqual(t["position"], "Automotive Equipment Operator")

    def test_hourly_rate(self):
        # 2026-1005, November 17, 2026.
        t = personnel_terms(
            "Appoints a Call-In Mini Bus Driver",
            "RESOLVED, that effective November 18, 2026 this Town Board hereby appoints Michael Mowdy to the position of "
            "Call-In Mini Bus Driver, to be paid the rate of $19.25 per hour to the Seniors Department. RESOLVED, all Town "
            "Hall Departments may review and obtain a copy of this resolution",
        )
        self.assertEqual((t["pay"]["basis"], t["pay"]["amount"]), ("hourly", 19.25))
        self.assertEqual(t["effective"], "2026-11-18")
        self.assertTrue(t["partTime"])

    def test_three_people_listed_with_dates(self):
        # 2026-484, May 20, 2026.
        t = personnel_terms(
            "Appoints Public Safety Dispatchers to the Police Department",
            "RESOLVED, that pending the results of a successfully completed drug and alcohol test administered by the Town, "
            "this Town Board hereby appoints: Courtney Hulse effective May 21, 2026 Bryce Reid effective May 21, 2026 "
            "Christopher Fleming effective May 22, 2026 and sets their salaries at a rate of pay as found on Group 1, Step 5 "
            "of the CSEA Public Safety Dispatcher Schedule which is $59,654.31 per annum;",
        )
        self.assertEqual(t["people"], 3)
        self.assertEqual(t["pay"]["amount"], 59654.31)

    def test_board_term(self):
        # 2026-124, February 3, 2026.
        t = personnel_terms(
            "Reappoints Megan Carrick to the Town of Riverhead Architectural Review Board",
            "RESOLVED, the Town Board hereby reappoints Megan Carrick to the Architectural Review Board for a three (3) year "
            "term deemed to have commenced on January 1, 2026 and set to expire on December 31, 2028; and be it further,",
        )
        self.assertEqual(t["kind"], "board-reappointment")
        self.assertEqual(t["board"], "Architectural Review Board")
        self.assertEqual((t["termStart"], t["termEnd"], t["termYears"]), ("2026-01-01", "2028-12-31", 3))

    def test_misprinted_term_end_is_left_blank(self):
        # 2026-307, April 7, 2026: "March 31, 20127".
        t = personnel_terms(
            "Appointes Georgia Malone to the Parking District Advisory Committee",
            "RESOLVED, that the Town Board hereby reappoints Georgia Malone to the Parking District Advisory Committee for a "
            "one (1) year term, commencing April 1, 2026, and expires on March 31, 20127; and be it further",
        )
        self.assertIsNone(t["termEnd"])
        self.assertEqual(t["termEndAsPrinted"], "March 31, 20127")

    def test_termination_carries_no_name(self):
        # 2026-316, April 7, 2026.
        t = personnel_terms(
            "Ratifies the Termination of an Employee",
            "RESOLVED, that the employment of employee GFZ001651, is hereby terminated effective close of business, "
            "March 10, 2026; and BE IT FURTHER RESOLVED, all Town Hall Departments may review",
        )
        self.assertEqual(t["kind"], "termination")
        self.assertEqual(t["effective"], "2026-03-10")
        self.assertIsNone(t["quote"])

    def test_professionals_are_not_jobs(self):
        self.assertIsNone(personnel_terms("Appoints Bond Counsel", "RESOLVED, that the Town Board hereby appoints the firm"))


class EventsFileTest(unittest.TestCase):
    def test_counts_add_up(self):
        c = DOC["counts"]
        self.assertEqual(c["events"], len(DOC["events"]))
        self.assertEqual(sum(c["byKind"].values()), c["events"])

    def test_only_adopted_and_dates_plausible(self):
        for e in DOC["events"]:
            for key in ("effective", "through", "termStart", "termEnd"):
                v = e.get(key)
                if v:
                    self.assertTrue("2020" <= v[:4] <= "2035", (e["number"], key, v))

    def test_departures_carry_no_names(self):
        for e in DOC["events"]:
            if e["group"] == "departure":
                self.assertNotIn("person", e)
                if e["kind"] == "termination":
                    self.assertIsNone(e.get("quote"))

    def test_amendment_moves_the_start_date(self):
        # 2026-656 amends 2026-605 "to reflect an effective date of August 1, 2026".
        e = next(e for e in DOC["events"] if e["number"] == "2026-605")
        self.assertEqual(e["effective"], "2026-08-01")
        self.assertIn("2026-656", e["amendedBy"])

    def test_board_roster_has_terms(self):
        self.assertIn("Zoning Board of Appeals", DOC["boards"])
        seats = [s for seats in DOC["boards"].values() for s in seats]
        self.assertGreater(len(seats), 50)
        self.assertGreater(sum(1 for s in seats if s["termEnd"]), len(seats) * 0.8)

    def test_committee_appointment_without_term_words_is_a_board_seat(self):
        # 2026-294 names a committee and no term.
        e = next(e for e in DOC["events"] if e["number"] == "2026-294")
        self.assertEqual(e["kind"], "board-appointment")
        self.assertIn("Working Waterfront Committee", e["board"])


class HeadcountLedgerTest(unittest.TestCase):
    H = DOC["headcount"]

    def test_totals_add_up(self):
        h = self.H
        self.assertEqual(h["hired"], sum(t["hired"] for t in h["titles"]))
        self.assertEqual(h["left"], sum(t["left"] for t in h["titles"]) + h["leftTitleNotStated"])
        self.assertEqual(h["now"], h["january"] + h["hired"] - h["left"])
        moved_in = sum(t["movedIn"] for t in h["titles"])
        self.assertEqual(moved_in, sum(t["movedOut"] for t in h["titles"]))

    def test_no_title_goes_below_zero(self):
        for t in self.H["titles"]:
            self.assertGreaterEqual(t["now"], 0, t)

    def test_base_title_finds_grade_one(self):
        # "Public Safety Dispatcher" hires land on the January list's "Public Safety Dispatcher I".
        row = next(t for t in self.H["titles"] if t["title"].startswith("Public Safety Dispatcher"))
        self.assertTrue(row["onJanuaryList"])
        self.assertGreater(row["january"], 0)

    def test_departures_priced_only_from_the_january_list(self):
        for e in DOC["events"]:
            if e.get("estimatedSalary"):
                self.assertEqual(e["group"], "departure")
                self.assertGreater(e["estimatedSalary"]["amount"], 20000)


if __name__ == "__main__":
    unittest.main()
