#!/usr/bin/env python3
"""The job titles on /payroll/: each year's own, from the January lists, the votes that changed a job, the year's other resolutions and the export."""
import csv
import json
import re
import unittest
from collections import Counter
from pathlib import Path

import january_titles as lists
import job_records as jr
import parse_payroll as pp
import payroll_titles as titles
from parse_salary_schedule import match_key

ROOT = Path(__file__).resolve().parent.parent
PAYROLL = json.loads((ROOT / "web/public/data/payroll/records.json").read_text())["records"]
RECORDS = json.loads(titles.RECORDS.read_text(encoding="utf-8"))
YEARS = lists.LIST_YEARS
ALL_YEARS = range(2018, 2026)
ROWS = {y: lists.rows(y) for y in YEARS}
AUTHORIZED = {y: json.loads((ROOT / f"web/public/data/salary/authorized-{y}.json").read_text())["records"] for y in range(2018, 2027)}
WHO = jr.payroll_names()
SHORTHAND = re.compile(r"&|'t\b|\b(?:A\.?E\.?O|C\.?E\.?O|H\.?E\.?O|Oper|Plnt|Tmt|Trt|Dist|Maint|Mech|Sr|Asst|Dev|Admin|Mgr|Equip|Wtr|Sys|Rec|Spec|WSI|PSD|PT)\b|P/T|\bll\b")


def of(year, name):
    return next(r for r in PAYROLL if r["y"] == year and r["n"] == name)


def held(row):
    return row["t"].split("; ")


class JanuaryLists(unittest.TestCase):
    def test_every_person_on_the_older_reading_is_here(self):
        for y in YEARS:
            here = {match_key(r["name"]) for r in ROWS[y]}
            # The sewer district's table defeats this reading too; january-lists.csv has it from the printed page.
            lost = [r["name"] for r in AUTHORIZED[y] if match_key(r["name"]) not in here and r["group"] != "Sewer / Scavenger Waste"]
            self.assertLess(len(lost), 4, (y, lost))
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
            self.assertRegex(r["resolution"], r"^20(1[7-9]|2[0-6])-\d+$")
            self.assertGreater(r["page"], 0)
            self.assertIn(r["basis"], RECORDS["basis"])
            self.assertFalse(SHORTHAND.search(r["title"]), r["title"])
            self.assertNotRegex(json.dumps(r, ensure_ascii=False), r"@|\bP\.?O\.? Box\b")
        keys = Counter((r["year"], r["name"], r["title"], r["resolution"]) for r in RECORDS["records"])
        self.assertEqual([k for k, n in keys.items() if n > 1], [])

    def test_each_record_is_of_someone_paid_that_year(self):
        for y in YEARS:
            paid = {r["n"] for r in PAYROLL if r["y"] == y}
            # A few were hired in a year and first paid in the next. Their record says when the job began.
            early = {r["name"] for r in RECORDS["records"] if r["year"] == y} - paid
            self.assertLess(len(early), 3, (y, early))
            self.assertEqual(sorted(early - {r["n"] for r in PAYROLL}), [], y)

    def test_the_january_list_comes_first(self):
        """Someone on the year's list has the list's job. A record here for the same year doesn't change it."""
        for y in YEARS:
            listed = jr.in_year(y)
            for r in RECORDS["records"]:
                one = listed.get(WHO.get(r["name"])) if r["year"] == y else None
                if one and one["january"]:
                    self.assertNotIn("t", of(y, r["name"])["i"], r["name"])
                    self.assertEqual(held(of(y, r["name"]))[0], one["titles"][0], (y, r["name"]))


class SamePerson(unittest.TestCase):
    """A list's name and a payroll name for one person. job-changes.json has each match, made by hand where the names differ."""

    def test_one_employee_number_covers_two_surnames(self):
        with (ROOT / "etl/data/payroll/gfz-code-lookup.csv").open(encoding="utf-8-sig", newline="") as f:
            number = {r["Payroll Name"]: r["File Number"] for r in csv.DictReader(f)}
        for a, b in (("Boden, Melissa M", "Coome, Melissa B"), ("Lenox, Laura J", "Calamita, Laura J"), ("Weber, Courtney E", "Altman, Courtney E")):
            self.assertEqual(number[a], number[b])
            self.assertEqual(WHO[a], WHO[b])
        # Two names that one number covers are one person here, and no number covers two people.
        people = {}
        for name, n in number.items():
            if name in WHO:
                people.setdefault(n, set()).add(WHO[name])
        self.assertEqual({n: ids for n, ids in people.items() if len(ids) > 1}, {})

    def test_a_name_written_two_ways_is_one_person(self):
        """parse_payroll.who_is_who: the job records join names first, then the file number, then the same name with the same hire date."""
        row = lambda name, hired=None: {"name": name, "hire_date": hired}
        ids = pp.who_is_who([
            row("Allen, Timothy"), row("Allen, Timothy M"), row("Smith, Christie L"), row("Cassidy, Christie L"),  # the job records
            row("Same, Number A"), row("Changed, Number A"),  # one file number
            row("Milton, Kae'son Jaheim", "2018-05-01"), row("Milton, Kae'son", "2018-05-01"),  # one hire date
            row("Fox, Robert A", "1999-07-04"), row("Fox, Robert H", "2009-10-20"),  # two people
        ], {"SAME, NUMBER A": "000001", "CHANGED, NUMBER A": "000001"})
        for a, b in (("Allen, Timothy", "Allen, Timothy M"), ("Smith, Christie L", "Cassidy, Christie L"), ("Same, Number A", "Changed, Number A"), ("Milton, Kae'son Jaheim", "Milton, Kae'son")):
            self.assertEqual(ids[a], ids[b])
        self.assertNotEqual(ids["Fox, Robert A"], ids["Fox, Robert H"])
        self.assertEqual(len(set(ids.values())), 6)

    def test_the_published_records_join_them_and_give_no_file_number(self):
        self.assertFalse([r for r in PAYROLL if "f" in r])
        later = {(r["n"], r["w"]) for r in PAYROLL if "w" in r}
        self.assertIn(("Smith, Christie L", "Cassidy, Christie L"), later)
        self.assertGreater(len(later), 40)
        # Nobody is paid twice in a year under two names.
        years = Counter((r.get("w", r["n"]), r["y"]) for r in PAYROLL)
        self.assertEqual([k for k, n in years.items() if n > 1], [])

    def test_a_changed_surname_continues_at_the_next_step(self):
        """9/18A as Kozakiewicz in 2018, 9/19 as Kornafel in 2019: the same group, half a step on."""
        def step(year, name):
            row = next(r for r in AUTHORIZED[year] if r["name"] == name)
            group, at = row["grade"].split("/")
            return row["title"], int(group), 2 * int(at.rstrip("A")) + at.endswith("A"), row["person"]
        for old, new, year in (("Kozakiewicz, Cheryl", "Kornafel, Cheryl", 2018), ("Manarel, Sarah", "Burgess, Sarah", 2018), ("Flood, Elizabeth", "Keller, Elizabeth", 2018),
                               ("Sweeney, Theresa", "DeFilippis, Theresa", 2020), ("Brown, Penelope", "Magee, Penelope", 2020)):
            (t1, g1, s1, p1), (t2, g2, s2, p2) = step(year, old), step(year + 1, new)
            self.assertEqual((t1, g1, s1 + 1, p1), (t2, g2, s2, p2), f"{old} and {new}")
            self.assertFalse([r for r in AUTHORIZED[year + 1] if r["name"] == old])

    def test_two_people_with_one_name_stay_apart(self):
        for a, b in (("Vail, John H", "Vail, John B"), ("Smith, Michael J", "Smith, Michael John")):
            self.assertNotEqual(WHO.get(a), WHO.get(b))


class Payroll(unittest.TestCase):
    def test_most_titles_come_from_the_year_itself(self):
        for y in YEARS:
            rows = [r for r in PAYROLL if r["y"] == y]
            own = [r for r in rows if "T" in r.get("i", "")]
            self.assertGreater(len(own) / len(rows), 0.94, y)
        self.assertEqual(sorted((r["y"], r["n"]) for r in PAYROLL if not r["t"]), [(2018, "Foschi, Krystal Kimberly"), (2018, "Harnig, Adam R"), (2021, "Goff, Monique R")])

    def test_offices_with_one_holder(self):
        """A title carried back from a later year once made James Wooten Town Clerk in 2020 and 2021, alongside the Town Clerk.

        A handover can leave two in a year: the Chief Accountant's was in June 2024.
        """
        one = {"Town Clerk": 1, "Chief of Police": 1, "Police Chief III": 1, "Receiver of Taxes": 1, "Town Tax Receiver": 1, "Town Supervisor": 1, "Supervisor": 1, "Superintendent of Highways": 1,
               "Police Captain": 1, "Captain Police-Towns and Village": 1, "Chief Accountant": 2, "Town Attorney": 1, "Fire Marshal I": 2}
        for y in ALL_YEARS:
            # By the job held longest, among people at work: an outgoing officer can be paid for unused leave the next year.
            at = Counter(" ".join((r.get("j") or held(r)[0]).split()).replace(" Of ", " of ") for r in PAYROLL if r["y"] == y and r["r"] > 30_000)
            self.assertEqual({t: at[t] for t, most in one.items() if at[t] > most}, {}, y)
            for either in (("Town Clerk",), ("Chief of Police", "Police Chief III"), ("Police Captain", "Captain Police-Towns and Village"), ("Receiver of Taxes", "Town Tax Receiver"), ("Superintendent of Highways",)):
                self.assertEqual(sum(at[t] for t in either), 1, (y, either))

    def test_every_vote_shows_in_its_year(self):
        """Whoever was paid in a year has each job the Board gave them during it, in order."""
        shown = 0
        for y in ALL_YEARS:
            for r in (r for r in PAYROLL if r["y"] == y and r["n"] in WHO):
                votes = [c for c in jr.changes_by_person().get(WHO[r["n"]], []) if c.get("resolution") and jr.starts(c)[:4] == str(y)]
                for c in votes:
                    if c["to"].startswith(("Member", "Chair", "Vice Chair")):
                        continue
                    # A secretary's own resolution can say whose: "Secretary to the Supervisor’s Office".
                    self.assertTrue(any(titles.same_job(c["to"], t) or titles.core(c["to"]) in titles.core(t) for t in held(r)), (y, r["n"], c["to"], r["t"]))
                    shown += 1
                if votes and len(held(r)) > 1:
                    self.assertTrue(r.get("q"), (y, r["n"]))
        self.assertGreater(shown, 350)

    def test_known_people(self):
        for y, name, title in [
            # Jobs held for the whole year.
            (2020, "Timmons, Denise M", "Deputy Supervisor"), (2018, "Von Voigt, David", "Police Officer"), (2018, "Doll, Judith", "Senior Citizens Program Director"),
            (2018, "Smith, Michael J", "Heavy Equipment Operator"), (2018, "Vail, John H", "Police Sergeant"), (2018, "Vail, John B", "Temporary Student Intern II"),
            (2018, "Fox, Robert H", "Member, Conservation Advisory Council"),
            # Promoted, moved or renamed during it.
            (2018, "Willsey, Danielle E", "Police Officer; Police Sergeant"), (2020, "Clements, Brian T", "Police Officer; Police Sergeant"),
            (2018, "Edwards, Susan M", "Account Clerk Typist; Building Permits Examiner"), (2019, "Schroeher, Kathleen", "Senior Account Clerk Typist; Senior Account Clerk; Principal Account Clerk"),
            (2020, "Greenwood, Frank", "Automotive Equipment Operator; Fire Marshal I"), (2021, "Greenwood, Frank", "Fire Marshal I; Automotive Equipment Operator"),
            (2021, "Burgess, Sarah A", "Justice Court Clerk; Senior Justice Court Clerk; Justice Court Director"), (2022, "Dahlem, John", "Fire Marshal I; Police Officer"),
            # The Clerk's index puts Resolution 2020-379 beside this name; the resolution is Frank Greenwood's.
            (2020, "Herold, Michael T", "Temporary Student Intern II; Part-Time Fire Prevention Inspector"),
        ]:
            self.assertEqual(of(y, name)["t"], title, (y, name))
        self.assertEqual(of(2018, "Abrahamsen, Indira")["q"], "2018-522")
        self.assertNotIn("q", of(2018, "Von Voigt, David"))

    def test_from_2022_the_export_s_later_titles_give_way(self):
        """The 2022 and 2023 exports have one title a person, the job held when the file was made: a 2024 captain is a captain in 2022."""
        willsey = of(2022, "Willsey, Danielle E")
        self.assertEqual((willsey["t"], willsey["x"]), ("Lieutenant  Police-Towns and Village", "Captain  Police-Towns and Village"))
        later = [r for r in PAYROLL if r["y"] >= 2022]
        with_x = [r for r in later if "x" in r]
        self.assertGreater(len(with_x), 90)
        self.assertFalse([r["n"] for r in PAYROLL if r["y"] < 2022 and "x" in r])
        for r in with_x:
            self.assertNotIn(r["x"], held(r), r["n"])
            self.assertIn("T", r["i"], r["n"])
        # Most titles are still the export's own.
        self.assertGreater(len([r for r in later if not re.search("[tT]", r.get("i", ""))]) / len(later), 0.85)
        self.assertFalse([r["n"] for r in later if not r["t"]])

    def test_the_marks_fit_the_titles(self):
        for r in PAYROLL:
            i = r.get("i", "")
            self.assertEqual("L" in i, "L" in i and "T" in i and "q" in r and len(held(r)) > 1, (r["y"], r["n"]))
            if "q" in r:
                self.assertIn("T", i, r["n"])
                self.assertRegex(r["q"], r"^20\d\d-\d+[A-Z]?(?:, 20\d\d-\d+[A-Z]?)*$")
            if "j" in r:
                self.assertIn(r["j"], held(r), r["n"])
                self.assertGreater(len(held(r)), 1, r["n"])
            self.assertFalse("t" in i and "T" in i, r["n"])
            self.assertEqual(len(held(r)), len(set(held(r))), r["n"])
            self.assertEqual("l" in r, jr.on_record(WHO.get(r["n"], "")), r["n"])

    def test_the_job_held_longest(self):
        dahlem = of(2022, "Dahlem, John")  # a police officer from July 20
        self.assertEqual(dahlem["j"], "Fire Marshal I")
        frost = of(2024, "Frost, Edward J")
        self.assertIn(frost["j"], held(frost))
        self.assertEqual(jr.longest({"titles": ["A", "B"], "since": ["2023-01-01", "2023-07-04"]}, 2023), "A")
        self.assertEqual(jr.longest({"titles": ["A", "B"], "since": ["2023-01-01", "2023-06-04"]}, 2023), "B")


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
