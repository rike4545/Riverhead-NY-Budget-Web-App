#!/usr/bin/env python3
"""The 2018 to 2021 job titles on /payroll/: the January lists, the year's other resolutions, and the match to the payroll."""
import json
import re
import unittest
from collections import Counter, defaultdict
from pathlib import Path

import january_titles as lists
import payroll_titles as titles
from parse_salary_schedule import match_key

ROOT = Path(__file__).resolve().parent.parent
PAYROLL = json.loads((ROOT / "web/public/data/payroll/records.json").read_text())["records"]
RECORDS = json.loads(titles.RECORDS.read_text(encoding="utf-8"))
YEARS = lists.LIST_YEARS
ROWS = {y: lists.rows(y) for y in YEARS}
AUTHORIZED = {y: json.loads((ROOT / f"web/public/data/salary/authorized-{y}.json").read_text())["records"] for y in range(2018, 2027)}
SHORTHAND = re.compile(r"&|'t\b|\b(?:A\.?E\.?O|C\.?E\.?O|H\.?E\.?O|Oper|Plnt|Tmt|Trt|Dist|Maint|Mech|Sr|Asst|Dev|Admin|Mgr|Equip|Wtr|Sys|Rec|Spec|WSI|PSD|PT)\b|P/T|\bll\b")


def of(year, name):
    return next(r for r in PAYROLL if r["y"] == year and r["n"] == name)


class JanuaryLists(unittest.TestCase):
    def test_every_person_on_the_older_reading_is_here(self):
        for y in YEARS:
            here = {match_key(r["name"]) for r in ROWS[y]}
            lost = [r["name"] for r in AUTHORIZED[y] if match_key(r["name"]) not in here]
            self.assertEqual(lost, [], y)
            self.assertGreater(len(here), 350, y)

    def test_hourly_staff_and_wrapped_rows(self):
        got = {(y, r["name"]): r["title"] for y in YEARS for r in ROWS[y]}
        for y, name, title in [
            (2018, "Daniels, Kelly", "Crossing Guard"), (2018, "Bennett, Jenese", "Part-Time Police Officer"), (2021, "Lagun, Magdalena", "Part-Time Homemaker"),
            (2019, "Mansibang, Randy John", "Part-Time Court Officer"), (2018, "Schandel, Ashley", "Assistant Recreation Program Coordinator"),
            (2018, "Stotsky-Urevich, Catherine", "Public Safety Dispatcher I"), (2018, "Lescenski, Christopher", "Automotive Equipment Operator"),
            (2018, "Anderson, Richard", "Police Officer"), (2018, "Allen, Timothy", "Assistant Wastewater District Superintendent"),
            (2018, "Tam, Christopher", "Police Officer"), (2021, "Occhiogrosso, Karen", "Secretary"),
        ]:
            self.assertEqual(got.get((y, name)), title, name)

    def test_no_shorthand_is_left(self):
        printed = {r["printed"] for y in YEARS for r in ROWS[y]}
        self.assertEqual(sorted(k for k in lists.SPELLED if k not in printed), [], "spelled-out titles that no list prints")
        self.assertEqual(sorted({r["title"] for y in YEARS for r in ROWS[y] if SHORTHAND.search(r["title"])}), [])

    def test_highway_shorthand_means_what_the_2020_list_spells_out(self):
        later = {match_key(r["name"]): r["printed"] for r in ROWS[2020]}
        for letters, words in (("A.E.O.", "Automotive Equip Operator"), ("C.E.O.", "Construction Equip Operator"), ("H.E.O.", "Heavy Equipment Operator")):
            same = Counter(later[match_key(r["name"])] for r in ROWS[2019] if r["printed"] == letters and match_key(r["name"]) in later)
            self.assertEqual(same.most_common(1)[0][0], words, same)

    def test_a_seat_s_pay_says_which_board(self):
        """The 2018 list prints each board's name over its rows, so the pay rule can be checked there."""
        board, seats = None, 0
        names = {"ARCHITECTURAL REVIEW BOARD": "Architectural Review Board", "ASSESSMENT REVIEW BOARD": "Board of Assessment Review", "CONSERVATION ADVISORY COUNCIL": "Conservation Advisory Council",
                 "PLANNING BOARD": "Planning Board", "ZONING BOARD OF APPEALS": "Zoning Board of Appeals"}
        for line, res in lists.lines_of(2018):
            board = names.get(line, board)
            m = re.search(r"(Member\s?-\s?Vice Chair|Member\s?-\s?Chair|Board Member|Member) \$ ([\d,]+\.\d\d)$", line)
            if res == "2" and m:
                self.assertIn(float(m[2].replace(",", "")), lists.BOARD_PAY[board], line)
                seats += 1
        self.assertGreater(seats, 20)
        for y in YEARS:
            self.assertFalse([r["name"] for r in ROWS[y] if r["title"] in lists.SEAT], "a seat with no board")


class OtherResolutions(unittest.TestCase):
    WORDS = [(r"\brec\.? ?", "recreation "), (r"\bspec\.", "specialist"), (r"\bwsi\b", "water safety instructor"), (r"\bsr\. ?", "senior "), (r"\basst\.", "assistant"), (r"mini ?bus", "mini-bus"),
             (r"waste water", "wastewater"), (r"\bpsd\b", "public safety dispatcher"), (r"\s\|", " i"), (r"\bil\b", "ii"), (r"\baide 1\b", "aide i"), (r"councilman", "council member")]

    def test_each_title_is_in_the_words_it_quotes(self):
        for r in RECORDS["records"]:
            words = r["words"].lower().replace("’", "'")
            for a, b in self.WORDS:
                words = re.sub(a, b, words)
            for w in re.findall(r"[a-z]+", titles.core(r["title"])):
                if w == "member":  # a seat on a board
                    continue
                self.assertRegex(words, rf"\b{w}(?:s|'s)?\b", f"{r['name']} {r['resolution']}: “{r['title']}”")

    def test_each_record_says_where_it_is(self):
        self.assertGreater(len(RECORDS["records"]), 900)
        for r in RECORDS["records"]:
            self.assertIn(str(r["file"]), RECORDS["documents"])
            self.assertRegex(r["resolution"], r"^20(18|19|20|21)-\d+$")
            self.assertGreater(r["page"], 0)
            self.assertIn(r["basis"], RECORDS["basis"])
            self.assertFalse(SHORTHAND.search(r["title"]), r["title"])
            self.assertNotRegex(json.dumps(r, ensure_ascii=False), r"@|\bP\.?O\.? Box\b")
        keys = Counter((r["year"], r["name"], r["title"], r["resolution"]) for r in RECORDS["records"])
        self.assertEqual([k for k, n in keys.items() if n > 1], [])

    def test_no_one_on_the_january_list_is_repeated_here(self):
        for y in YEARS:
            paid = [r["n"] for r in PAYROLL if r["y"] == y]
            january = titles.january(y, paid)
            mine = {r["name"] for r in RECORDS["records"] if r["year"] == y}
            self.assertEqual(sorted(mine & set(january)), [], y)
            self.assertEqual(sorted(mine - set(paid)), [], y)


class SamePerson(unittest.TestCase):
    def test_both_names_are_on_record(self):
        listed = {r["name"] for y in YEARS for r in ROWS[y]}
        paid = {r["n"] for r in PAYROLL}
        for a, b in titles.SAME_PERSON.items():
            self.assertIn(a, listed)
            self.assertIn(b, paid)

    def test_one_employee_number_covers_two_surnames(self):
        import csv
        number = {r["Payroll Name"]: r["File Number"] for r in csv.DictReader((ROOT / "etl/data/payroll/gfz-code-lookup.csv").read_text(encoding="utf-8-sig").splitlines())}
        for a, b in (("Boden, Melissa M", "Coome, Melissa B"), ("Lenox, Laura J", "Calamita, Laura J"), ("Weber, Courtney E", "Altman, Courtney E")):
            self.assertEqual(number[a], number[b])

    def test_a_changed_surname_continues_at_the_next_step(self):
        """9/18A as Kozakiewicz in 2018, 9/19 as Kornafel in 2019: the same group, half a step on."""
        def step(year, name):
            row = next(r for r in AUTHORIZED[year] if r["name"] == name)
            group, at = row["grade"].split("/")
            return row["title"], int(group), 2 * int(at.rstrip("A")) + at.endswith("A")
        for old, new, year in (("Kozakiewicz, Cheryl", "Kornafel, Cheryl", 2018), ("Manarel, Sarah", "Burgess, Sarah", 2018), ("Flood, Elizabeth", "Keller, Elizabeth", 2018),
                               ("Sweeney, Theresa", "DeFilippis, Theresa", 2020), ("Brown, Penelope", "Magee, Penelope", 2020)):
            (t1, g1, s1), (t2, g2, s2) = step(year, old), step(year + 1, new)
            self.assertEqual((t1, g1, s1 + 1), (t2, g2, s2), f"{old} and {new}")
            self.assertFalse([r for r in AUTHORIZED[year + 1] if r["name"] == old])


class Payroll(unittest.TestCase):
    def test_most_titles_come_from_the_year_itself(self):
        for y in YEARS:
            rows = [r for r in PAYROLL if r["y"] == y]
            own = [r for r in rows if "T" in r.get("i", "")]
            self.assertGreater(len(own) / len(rows), 0.9, y)
            self.assertLess(len([r for r in rows if not r["t"]]), 25, y)

    def test_offices_with_one_holder(self):
        """A title carried back from a later year once made James Wooten Town Clerk in 2020 and 2021, alongside the Town Clerk."""
        one = {"Town Clerk", "Town Supervisor", "Chief of Police", "Town Attorney", "Town Engineer", "Receiver of Taxes", "Superintendent of Highways", "Police Captain", "Chief Accountant"}
        for y in YEARS:
            held = Counter(r["t"] for r in PAYROLL if r["y"] == y and r["r"] and r["t"] in one)
            self.assertEqual({t: n for t, n in held.items() if n != 1}, {}, y)
            self.assertEqual(sorted(one - set(held)), [], y)

    def test_known_people(self):
        for y, name, title in [
            (2020, "Wooten, James M", "Part-Time Executive Assistant, Supervisor’s Office"), (2020, "Timmons, Denise M", "Deputy Town Supervisor"), (2019, "Dahlem, John", "Electrical Inspector"),
            (2018, "Von Voigt, David", "Police Officer"), (2018, "Doll, Judith", "Senior Citizens Program Director"), (2019, "McCabe, Sean M", "Wastewater Treatment Plant Operator II"),
            (2018, "Smith, Michael J", "Heavy Equipment Operator"), (2018, "Vail, John H", "Police Sergeant"), (2018, "Vail, John B", "Temporary Student Intern II"),
            (2018, "Fox, Robert H", "Member, Conservation Advisory Council"), (2020, "Testa, Kenneth", "Assistant Town Engineer"), (2020, "Conklin, Mark", "Water District Superintendent"),
        ]:
            self.assertEqual(of(y, name)["t"], title, (y, name))
        self.assertEqual(of(2018, "Abrahamsen, Indira")["q"], "2018-522")
        self.assertNotIn("q", of(2018, "Von Voigt, David"))

    def test_the_export_s_own_titles_are_untouched(self):
        later = [r for r in PAYROLL if r["y"] >= 2022]
        self.assertFalse([r["n"] for r in later if "T" in r.get("i", "") or "q" in r])
        self.assertGreater(len([r for r in later if r["t"]]) / len(later), 0.99)


class Carrying(unittest.TestCase):
    def k(self, **years):
        return {int(y[1:]): {"titles": t, "appointed": a} for y, (t, a) in years.items()}

    def test_rules(self):
        c = titles.carried
        self.assertEqual(c(2020, self.k(y2019=(["Detention Attendant"], False), y2021=(["Detention Attendant"], False))), "Detention Attendant")
        # Two different jobs either side: which one held is not on record.
        self.assertIsNone(c(2020, self.k(y2019=(["Office Assistant"], False), y2021=(["Assessment Clerk"], False))))
        # The later job began with an appointment, so the earlier one still held.
        self.assertEqual(c(2020, self.k(y2019=(["Office Assistant"], False), y2021=(["Assessment Clerk"], True))), "Office Assistant")
        # Never back past the appointment that began the job.
        self.assertIsNone(c(2018, self.k(y2019=(["Bay Constable"], True))))
        # Paid after leaving: the last title held.
        self.assertEqual(c(2020, self.k(y2019=(["Detective Grade I"], False), y2022=(["Highway Labor Crew Leader"], False)), worked=False), "Detective Grade I")
        # Later years that disagree say nothing about an earlier one.
        self.assertIsNone(c(2018, self.k(y2020=(["Office Assistant"], False), y2022=(["Assessment Clerk"], False))))

    def test_one_job_written_two_ways(self):
        for a, b in [("Sr Waste Water Trmt Plant Operator IIIA", "Senior Wastewater Treatment Plant Operator IIIA"), ("Water Treatment Plant Operator Type II B", "Water Treatment Plant Operator IIB"),
                     ("Sergeant Police-Towns and Village", "Police Sergeant"), ("Maintenance Mechanic III HWY", "Maintenance Mechanic III"), ("Council Member", "Councilwoman"),
                     ("Call-In Recreation Aide II", "Recreation Aide"), ("Member of Zoning Board Of Appeals", "Member, Zoning Board of Appeals")]:
            self.assertEqual(titles.core(a), titles.core(b))
        self.assertNotEqual(titles.core("Maintenance Mechanic II"), titles.core("Maintenance Mechanic III"))
        self.assertNotEqual(titles.core("Water Treatment Plant Operator Trainee"), titles.core("Water Treatment Plant Operator IIB"))


if __name__ == "__main__":
    unittest.main()
