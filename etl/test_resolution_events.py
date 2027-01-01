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
from build_resolution_events import salaried_in_january, year_round  # noqa: E402
import job_records  # noqa: E402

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

    def test_six_officers_in_three_clauses(self):
        # 2026-1034, December 1, 2026.
        t = personnel_terms(
            "Appoints Police Officers to the Police Department",
            "NOW THEREFORE BE IT RESOLVED, effective December 2, 2026 Tyler Widercrantz is hereby appointed to the position of "
            "Probationary Police Officer for the Town of Riverhead Police Department; and BE IT FURTHER RESOLVED, effective "
            "December 2, 2026, Justine Kuhnle is hereby appointed to Probationary Police Officer; and BE IT FURTHER RESOLVED, "
            "effective December 2, 2026, Lauren Anasky, Matthew Crohan, Ryan Schlichting and Samantha Serio, are hereby appointed "
            "to the position of Probationary Police Officer and are immediately placed on an unpaid leave of absence until the "
            "commencement of the next scheduled recruit police officer training session at the Suffolk County Police Academy; and",
        )
        self.assertEqual((t["people"], t["onLeave"]), (6, 4))
        # The leave is unpaid. The job isn't, and the resolution doesn't state its pay.
        self.assertIsNone(t["pay"])

    def test_a_name_with_a_capital_inside(self):
        # 2026-651, July 7, 2026.
        t = personnel_terms(
            "Appoints Part-time Court Officers to the Police Department",
            "RESOLVED, effective July 8, 2026, Christopher Berardino, Brittany McGown and Ryan Seebeck are hereby appointed to the "
            "position of Part-time Court Officer; and",
        )
        self.assertEqual(t["people"], 3)

    def test_two_promotions(self):
        # 2026-602, June 16, 2026.
        t = personnel_terms(
            "Promotes two Police Officers to the Rank of Sergeant",
            "RESOLVED, that Cole Montefusco and Travis Wooten are hereby promoted to the rank of Police Sergeant in the Riverhead "
            "Police Department effective June 17, 2026.",
        )
        self.assertEqual((t["kind"], t["people"]), ("promotion", 2))

    def test_ending_provisional_status_is_not_a_hire(self):
        # 2026-200, March 3, 2026: its title is "Appoints an Account Clerk to the Recreation Department".
        t = personnel_terms(
            "Appoints an Account Clerk to the Recreation Department",
            "RESOLVED, this Town Board hereby removes the provisional status of Kaylee Petraco in the position of Account Clerk "
            "effective March 3, 2026 with no other changes to her compensation or benefits;",
        )
        self.assertEqual(t["kind"], "status-change")

    def test_an_attached_list_is_not_one_person(self):
        # 2026-425, May 5, 2026.
        t = personnel_terms(
            "Appoints Seasonal Personnel to the Recreation Department",
            "RESOLVED, that effective May 15, 2026 through and including September 15, 2026, this Town Board hereby appoints the "
            "attached list of Seasonal Personnel; and be it further,",
        )
        self.assertIsNone(t["people"])

    def test_a_newspaper_and_a_license_are_not_people(self):
        # 2026-1075 and 2026-1104, December 15, 2026.
        self.assertIsNone(personnel_terms(
            "Appoints Official Print Newspaper for The Town of Riverhead 2027",
            "RESOLVED, pursuant to New York State Town Law §64 (11), the Town Board hereby designates the News-Review as the "
            "Official Newspaper for the publication of a notice, local law, resolution, or other matters",
        ))
        self.assertIsNone(personnel_terms(
            "Terminates Agreement Authorized by Resolution # 2026-795 and Ratifies Authorization for the Supervisor to Sign "
            "Replacement License Agreement with Suffolk County Emergency Medical Service Division",
            "RESOLVED, that the Town Board hereby terminates the Agreement authorized by Resolution 2026-795 adopted on August 18, 2026",
        ))

    def test_a_counselor_is_not_counsel(self):
        # 2026-487, May 20, 2026. The date after "unpaid leave until" is when the pay starts, not when the job ends.
        t = personnel_terms(
            "Provisionally Appoints a Youth Counselor",
            "RESOLVED, that pending the results of a successfully completed background investigation, this Town Board hereby "
            "provisionally appoints Erin Adams to the position of Youth Counselor effective May 22, 2026 and immediately places her "
            "on an unpaid leave until June 8, 2026 and upon her return on June 8, 2026 her salary will be set at a rate of pay as "
            "found on Group 4, Step P of the CSEA Administrative Salary Schedule which is $62,880.48 per annum;",
        )
        self.assertEqual((t["kind"], t["position"], t["effective"], t["through"]), ("appointment", "Youth Counselor", "2026-05-22", None))
        self.assertEqual((t["pay"]["basis"], t["pay"]["amount"], t["partTime"]), ("annual", 62880.48, False))

    def test_a_hire_the_title_only_approves(self):
        # 2026-483, May 20, 2026: neither its title nor its clause says "appoints".
        t = personnel_terms(
            "Approves a Temporary Part-time Account Clerk",
            "RESOLVED, that Jacqueline DuBon will start as Part-Time Temporary Account Clerk on June 1, 2026 at a rate of pay of "
            "$22.00 per hour through July 31, 2026.",
        )
        self.assertEqual((t["kind"], t["position"], t["partTime"]), ("appointment", "Account Clerk", True))
        self.assertEqual((t["effective"], t["through"], t["pay"]["amount"]), ("2026-06-01", "2026-07-31", 22.0))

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

    def test_pay_that_starts_after_the_job(self):
        # 2026-487 hires a Youth Counselor from May 22, 2026, on unpaid leave until June 8.
        e = next(e for e in DOC["events"] if e["number"] == "2026-487")
        self.assertEqual((e["effective"], e["paidFrom"], e["through"]), ("2026-05-22", "2026-06-08", None))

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
        self.assertEqual(h["left"], sum(t["left"] for t in h["titles"]))
        self.assertEqual(h["now"], h["january"] + h["hired"] - h["left"])
        moved_in = sum(t["movedIn"] for t in h["titles"])
        self.assertEqual(moved_in, sum(t["movedOut"] for t in h["titles"]))

    def test_agrees_with_the_votes_read_by_hand(self):
        """Who came and went in 2026, counted from the checked records alone: people, not votes."""
        rec, staff = job_records.record(), set(salaried_in_january(2026))
        self.assertEqual(self.H["january"], len(staff))
        part = {e["number"] for e in DOC["events"] if not year_round(e)}
        in_2026 = lambda c: (c.get("resolution") or "").startswith("2026-")
        hired = {c["person"] for c in rec["changes"] if in_2026(c) and c["person"] not in staff and c["resolution"] not in part and not c.get("hourly")}
        # The one hire voted in 2026 for a job that starts in January 2027 is not in the records yet: they add it with that year's.
        later = [e for e in DOC["events"] if e["group"] == "hire" and e["kind"] == "appointment" and year_round(e) and (e.get("effective") or "") >= "2027"
                 and not any(c.get("resolution") == e["number"] for c in rec["changes"]) and e.get("position")]
        self.assertEqual(self.H["hired"], len(hired) + sum(e["people"] or 1 for e in later))
        left = {c["person"] for c in rec["left"] if in_2026(c) and c["effective"] >= "2026-01-01" and c["person"] in staff | hired}
        # The records leave out terminations, so those come from the votes that name the job.
        ended = [e for e in DOC["events"] if e["kind"] == "termination" and e["meeting"].startswith("2026") and e.get("position") and year_round(e)]
        self.assertEqual(self.H["left"], len(left) + len(ended))

    def test_every_checked_vote_has_its_people(self):
        rec = job_records.record()
        for e in DOC["events"]:
            people = {c["person"] for c in rec["changes"] if c.get("resolution") == e["number"]}
            if people and e["group"] == "hire" and e["kind"] != "salary-adjustment" and e["meeting"].startswith("2026"):
                self.assertEqual(e["people"], len(people), e["number"])

    def test_no_title_goes_below_zero(self):
        for t in self.H["titles"]:
            self.assertGreaterEqual(t["now"], 0, t)

    def test_base_title_finds_grade_one(self):
        # "Public Safety Dispatcher" departures land on the January list's "Public Safety Dispatcher I".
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
