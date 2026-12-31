#!/usr/bin/env python3
"""Checks on web/public/data/salary/pay-and-inflation.json (etl/build_pay_and_inflation.py)."""
import collections
import json
import re
import unittest
from pathlib import Path

import build_pay_and_inflation as b
import job_records as jr
import pay_scale
import salary_draft_2027 as draft

ROOT = Path(__file__).resolve().parent.parent
DOC = json.loads(b.OUT.read_text())
ROWS = {r["name"]: r for r in DOC["salaries"]}
flat = lambda s: re.sub(r"\s+", " ", s)
RECORD = flat((ROOT / b.EXCERPT).read_text())
# The lists as the Town printed them, for the checks that read no parser's work.
PRINTED = {2019: ROOT / "etl/data/salary/minutes-2019-01-03.txt", 2026: ROOT / "etl/data/salary/agenda-packet-2026.txt"}
PAGE_END = re.compile(r"Packet Pg\. \d+|Page \d+ of \d+")


def listed(year, person):
    return next(r for r in b.salaries(year) if r["person"] == person)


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

    def test_a_job_that_changed_pay_group_is_not_compared(self):
        """The lists shorten a title one year and not another, so jobs are matched by what the title means."""
        group = lambda r: r["step"].split("/")[0]
        then = collections.defaultdict(set)
        for r in jr.rows():
            if r["year"] in (2018, 2019) and b.STEP.match(r["step"]):
                then[r["title"].replace(" Typist", "")].add(group(r))
        moved = {r["person"] for r in jr.rows() if r["year"] == b.NOW and b.STEP.match(r["step"]) and r["amount"] >= b.MIN_ANNUAL
                 and then.get(r["title"].replace(" Typist", "")) and group(r) not in then[r["title"].replace(" Typist", "")]}
        # One of them has the new job's pay beside the old title. The page gives the job the Board voted.
        self.assertIn("tedesco-robert", moved)
        self.assertEqual((ROWS["Tedesco, Robert"]["title"], ROWS["Tedesco, Robert"]["step"]), ("Construction Equipment Operator", "Group 9, step 13"))
        self.assertEqual({r["person"] for r in DOC["salaries"] if r["note"] == b.MOVED_GROUP}, moved - {"tedesco-robert"})
        # "Asst Comm Dev Pro Sup" in group 7 in 2019, "Asst Community Dev Project Super" in group 9 now.
        self.assertIn("maiorana-joseph", moved)

    def test_an_old_title_stands_where_the_old_pay_does(self):
        """Two others were given new jobs the night the 2026 list was adopted, and it has their old jobs' pay."""
        self.assertEqual(ROWS["Berry, Justin"]["title"], "Maintenance Mechanic III")
        self.assertEqual(ROWS["Hodun, Mark"]["title"], "Wastewater Treatment Plant Operator Trainee")
        coming = {r["name"]: r for r in DOC["next"]["salaries"]}
        self.assertEqual((coming["Berry, Justin"]["title"], coming["Hodun, Mark"]["title"]), ("Maintenance Mechanic IV", "Wastewater Treatment Plant Operator IIA"))
        self.assertEqual(coming["Hodun, Mark"]["step"], "Group 14, step 6")

    def test_raises_reproduce_every_list(self):
        for c in DOC["checked"]["lists"]:
            self.assertGreaterEqual(c["matched"], 15, c)
            self.assertLess(c["largestMiss"], b.CENTS, c)
        # Without the raises between them, 2018 and 2019 are the same list: the 2019 raise came that July.
        self.assertEqual(DOC["checked"]["lists"][0], {"list": 2019, "matched": 32, "largestMiss": 0.0})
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
                # The two older packets print "Resolution # 363" with no year; the page's heading has the date.
                self.assertTrue(n in RECORD or n == "2025-674" or f"Resolution # {n.split('-')[1]} " in page or n == "2009-363" and "Resolution # 363 " in RECORD, n)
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
            who = r["person"]
            y = r["first"]["year"]
            rec = listed(y, who)
            self.assertAlmostEqual(r["first"]["pay"], b.settled(rec, y), places=2, msg=who)
            for earlier in range(b.START, y):
                self.assertNotIn(who, {x["person"] for x in b.salaries(earlier)}, who)
            self.assertEqual(r["own"][str(y)], r["first"]["pay"], who)
            self.assertEqual(min(r["own"]), str(y), who)
        for r in DOC["salaries"]:
            self.assertEqual(r["own"][str(b.NOW)], r["pay"], r["name"])

    def test_a_first_salary_can_go_back_to_2009(self):
        """'began' is the pay the person's first January list gives, whatever the job was."""
        before = 0
        for r in DOC["salaries"]:
            start, who = r["began"], r["person"]
            if not start:
                self.assertFalse(r["first"], who)
                continue
            lines = [x for x in jr.by_person()[who][start["year"]] if x["per"] == "year" and x["group"] != "Boards"] if start["year"] < b.START else []
            if lines:
                before += 1
                self.assertIn(start["title"], {x["title"] for x in lines}, who)
                self.assertAlmostEqual(start["pay"], max(x["amount"] for x in lines), delta=0.01 if len(lines) == 1 else 30_000, msg=who)
                # No earlier list has a yearly salary for them.
                for y, rows in jr.by_person()[who].items():
                    if y < start["year"]:
                        self.assertFalse([x for x in rows if x["per"] == "year" and x["group"] != "Boards" and x["amount"] >= b.MIN_ANNUAL], (who, y))
            else:
                self.assertEqual((start["year"], start["pay"]), (r["first"]["year"], r["first"]["pay"]), who)
        self.assertGreater(before, 150)
        known = {r["person"]: r["began"] for r in DOC["salaries"]}
        self.assertEqual(known["frost-edward"]["year"], 2009)
        self.assertGreater(sum(x is not None and x["year"] == 2009 for x in known.values()), 80)

    def test_raises_before_2019_reproduce_the_lists(self):
        long = DOC["long"]
        self.assertEqual([(x["list"], x["percent"]) for x in long["raises"]], [(y, p) for y, p in b.LISTED_RAISES.items()])
        for c in long["checked"]:
            self.assertGreaterEqual(c["matched"], 20, c)
            self.assertLessEqual(c["largestMiss"], 0.02, c)
        self.assertEqual([c["list"] for c in long["checked"]], list(range(2010, 2019)))
        # The contract behind the 2010 list says the same, for each of three years, so the 2009 list is at settled pay.
        for y in (2009, 2010):
            self.assertIn(f"Effective January 1, {y}, each step of the {y - 1} salary schedule shall be increased 3.8%", RECORD)

    def test_the_long_series_are_the_lists(self):
        long = {s["id"]: s["pay"] for s in DOC["long"]["series"]}
        self.assertEqual(set(long), {"civilian", "officer", "sergeant", "council", "supervisor"})
        for name, titles in (("officer", {"Police Officer"}), ("sergeant", {"Police Sergeant"}), ("council", {"Councilman", "Councilwoman"}), ("supervisor", {"Town Supervisor"})):
            for y in range(2009, 2019):
                printed = {r["amount"] for r in jr.rows() if r["year"] == y and r["title"] in titles and r["per"] == "year"}
                self.assertEqual(long[name][str(y)], max(printed), (name, y))
        # From 2019 on they are the same figures as the shorter comparison's.
        for s in DOC["series"]:
            self.assertEqual({y: long[s["id"]][y] for y in s["pay"]}, s["pay"], s["id"])
        # The Supervisor's office kept one salary, to the dollar, from 2009 through 2024.
        self.assertLess(max(long["supervisor"][str(y)] for y in range(2009, 2025)) - long["supervisor"]["2009"], 1)

    def test_everyone_is_one_person_through_the_years(self):
        people = [r["person"] for r in DOC["salaries"]]
        self.assertEqual(len(people), len(set(people)))
        for r in DOC["salaries"]:
            self.assertIn(b.NOW, jr.by_person()[r["person"]], r["name"])
            if r["hired"]:
                self.assertRegex(r["hired"], r"^(?:19|20)\d\d(?:-\d\d-\d\d)?$")

    def test_no_salary_is_missing_from_the_first_and_last_lists(self):
        # Every amount of $20,000 or more in a salary table of the record, read here without either parser.
        for year in (b.START, b.NOW):
            text = PRINTED[year].read_text(errors="ignore")
            printed = []
            for page in PAGE_END.split(text):
                # Two lists, the police one and the water district's, run on without a column header.
                table = re.search(r"ANNUAL\s+SALARY|GROUP/STEP|WATER DISTRICT\s*\n", page) or re.search(r"(?m)^\s*[A-Z][\w'’.-]+, [A-Z][a-z]+ (?:Police Officer|Detective|Sergeant)", page)
                for line in page.split("\n") if table else []:
                    amounts = re.findall(r"\d{2,3},\d{3}\.\d{2}", line)
                    pay = float(amounts[-1].replace(",", "")) if amounts else 0
                    if 20_000 <= pay <= 400_000 and "Stipend" not in line:
                        printed.append(pay)
            if year == 2019:  # the sewer superintendent's pay, printed in two parts
                printed = [p for p in printed if p not in (105_105.55, 23_924.97)] + [129_030.52]
            self.assertEqual(sorted(printed), sorted(r["annual"] for r in b.salaries(year)), year)
        self.assertEqual([(x["year"], x["salaries"]) for x in DOC["lists"]], [(y, len(b.salaries(y))) for y in (b.START, b.NOW)])
        for row in DOC["lists"]:
            self.assertAlmostEqual(row["pay"], sum(b.settled(r, row["year"]) for r in b.salaries(row["year"])), delta=0.02)

    def test_sewer_names_and_pay_belong_together(self):
        # From 2025 the names and the pay are on separate pages. Matched right, each step's pay fits its group's old entries.
        old = collections.defaultdict(set)
        for r in b.salaries(2018) + b.salaries(2019):
            if b.grade(r):
                group, step, a, probation = b.STEP.match(b.grade(r)).groups()
                old[int(group)].add((None if probation else 2 * int(step) + bool(a), r["annual"]))
        rows = [r for r in b.salaries(2026) if r["group"] == "Sewer / Scavenger Waste" and b.grade(r)]
        fits = lambda pays: sum(b.on_the_line(r, b.step_pay(p)[2019], old) for r, p in zip(rows, pays))
        pays = [r["annual"] for r in rows]
        self.assertEqual(len(rows), 14)
        self.assertGreaterEqual(fits(pays), 12)
        # One row out of step and nearly nothing fits.
        self.assertLess(fits(pays[1:] + pays[:1]), 4)


class PayScaleTest(unittest.TestCase):
    """The civilian contract's step tables, and the hours behind each hourly rate."""

    def test_every_civilian_salary_is_a_printed_step(self):
        # find() stops unless a salary is on one schedule, and only one, to within 5 cents.
        now = [(b.grade(r), r["annual"]) for r in b.salaries(2026) if b.grade(r)]
        coming = [(r["grade"], r["annual"]) for r in draft.lists() + draft.raises() if r["grade"]]
        self.assertEqual((len(now), len(coming)), (185, 263))
        found = {pay_scale.find(g, p, y) for y, rows in ((2026, now), (2027, coming)) for g, p in rows}
        self.assertEqual(found, set(pay_scale.SCHEDULES))
        with self.assertRaises(SystemExit):
            pay_scale.find("9/14", 74_000.00)

    def test_the_tables_as_printed(self):
        self.assertEqual([len(s["groups"]) for s in pay_scale.SCHEDULES.values()], [20, 14, 24, 3])
        self.assertEqual((len(pay_scale.STEPS), pay_scale.STEPS[:4], pay_scale.STEPS[-1]), (33, ["P", "3A", "4", "4A"], "19"))
        # Read by eye from the scans: first and last steps, and the one break in the spacing.
        for schedule, group, step, pay in [
            ("dispatch", "3", "P", 58_759.91), ("dispatch", "3", "19", 82_866.11),
            ("operational", "13", "P", 62_698.26), ("operational", "13", "19", 88_585.03), ("operational", "20", "19", 98_380.91),
            ("administrative", "1", "P", 47_427.91), ("administrative", "1", "19", 69_721.70), ("administrative", "12", "11", 131_714.15),
            ("administrative", "2", "11", 64_794.28), ("administrative", "2", "11A", 65_581.60), ("administrative", "2", "19", 77_310.19),
            ("clerical", "14", "19", 83_355.40), ("clerical", "16", "P", 61_786.12), ("clerical", "16", "19", 87_716.18),
        ]:
            self.assertAlmostEqual(pay_scale.rate(schedule, group, step), pay, delta=0.03, msg=f"{schedule} {group}/{step}")
        terms = (ROOT / "web/lib/raises-2027.ts").read_text()
        self.assertEqual({int(y): (round(float(p) * 100, 4), int(f.replace("_", ""))) for y, p, f in re.findall(r"\{ year: (\d+), pct: ([\d.]+), flat: ([\d_]+) \}", terms) if y != "2026"},
                         pay_scale.TERMS)

    def test_the_water_districts_printed_hourly_rates(self):
        text = PRINTED[2026].read_text(errors="ignore")
        page = text[text.index("Albee, Keith"):]
        staff = re.findall(r"(?m)^([A-Z][\w' ]+, [A-Z][a-z]+) \d+/\w+ .*?\$ ([\d,]+\.\d{2})", page[:1500])[:16]
        rates = [float(x) for x in re.findall(r"(?m)^\$ (\d+\.\d{4})", page[:2500])]
        self.assertEqual((len(staff), len(rates)), (16, 16))
        off = [name for (name, pay), rate in zip(staff, rates)
               if f"{float(pay.replace(',', '')) / pay_scale.HOURS[ROWS[name]['week']]:.4f}" != f"{rate:.4f}"]
        self.assertEqual(off, ["Horl, Dennis"])  # printed over 1,827 hours; payroll has the job on a 40-hour week

    def test_work_weeks_come_from_payroll(self):
        payroll = pay_scale.weeks()
        names = collections.defaultdict(list)
        for name, person in jr.payroll_names().items():
            names[person].append(name)
        seen = {}
        for r in DOC["salaries"]:
            own = next((payroll[draft.key(n)] for n in [r["name"], *names[r["person"]]] if draft.key(n) in payroll), None)
            if r["kind"] == "civilian" and own:
                self.assertEqual(r["week"], own, r["name"])
                seen.setdefault(r["scale"], []).append((own, r["title"]))
        self.assertGreaterEqual(sum(map(len, seen.values())), 175)
        # Each schedule has one work week, but for one job.
        apart = {t for s, rows in seen.items() for w, t in rows if w != pay_scale.SCHEDULES[s]["week"]}
        self.assertEqual(apart, {"Building Maintenance Manager"})
        none = {r["title"] for r in DOC["salaries"] if r["week"] is None and r["kind"] != "elected"}
        self.assertEqual(none, {"Chief of Police", "Police Captain", "Legislative Secretary", "Secretary, Supervisor’s office", "Network and Systems Specialist II, acting deputy"})
        self.assertEqual({r["week"] for r in DOC["salaries"] if r["kind"] == "elected"}, {None})


class Draft2027Test(unittest.TestCase):
    """The salaries in the draft agenda for January 5, 2027, before any vote."""

    book = draft.pages()
    lists = draft.lists()
    raises = draft.raises()
    coming = DOC["next"]
    people = {draft.key(r["name"]): r for r in coming["salaries"]}

    def test_every_salary_in_the_lists_is_read(self):
        # Every amount of $20,000 or more on the list pages is a salary here, but for one stipend.
        pages = [p for _, _, ps in draft.LISTS.values() for p in ps]
        printed = [draft.amount(x) for p in pages for x in self.book[p] if (draft.amount(x) or 0) >= 20_000]
        self.assertEqual(sorted(printed), sorted([r["annual"] for r in self.lists] + [20_000.00]))
        self.assertEqual(len(self.lists), len(self.people))
        self.assertEqual(sum(x["salaries"] for x in self.coming["lists"]), len(self.lists))
        for item, (_, page, _) in draft.LISTS.items():
            self.assertIn(item + ".", self.book[page][0])
            self.assertIn("FOR THE YEAR 2027", " ".join(self.book[page]))

    def test_civilian_steps_rise_by_the_contract(self):
        terms = (ROOT / "web/lib/raises-2027.ts").read_text()
        m = re.search(r"\{ year: 2027, pct: ([\d.]+), flat: ([\d_]+) \}", terms)
        self.assertEqual((float(m[1]) * 100, int(m[2].replace("_", ""))), b.CSEA_NEXT)
        now = {(b.clean(r["title"]), b.grade(r)): r["annual"] for r in b.salaries(2026) if b.grade(r)}
        both = [(now[k], r["annual"]) for r in self.lists if r["grade"] for k in [(b.clean(r["title"]), r["grade"])] if k in now]
        self.assertGreaterEqual(len(both), 45)
        for was, pay in both:
            self.assertAlmostEqual(b.raise_by(was, b.CSEA_NEXT), pay, delta=0.03)

    def test_police_rates_are_the_approved_contracts(self):
        record = flat((ROOT / "etl/data/meetings/2026-11-17-police-stipulations-excerpt.txt").read_text())
        rates = {r["annual"] for r in self.lists if r["item"] == "X.11" and r["title"] not in ("Chief", "Captain")}
        self.assertGreater(len(rates), 10)
        for rate in rates:
            self.assertIn(f"{rate:,.2f}", record)
        site = (ROOT / "web/lib/police-stipulations-2027.ts").read_text().replace("_", "")
        for rate in b.OFFICER_NEXT:
            self.assertIn(f"{rate:.2f}", site)

    def test_no_raise_for_elected_offices(self):
        now = {r["name"]: r["annual"] for r in b.salaries(2026) if r["title"] in b.ELECTED}
        self.assertEqual({r["name"]: r["annual"] for r in self.lists if r["item"] == "X.8"}, now)
        self.assertEqual({r["next"] - r["pay"] for r in DOC["salaries"] if r["kind"] == "elected"}, {0})
        self.assertIn("* reduced from budgeted amount of $118,919", " ".join(self.book[120]))

    def test_raises_land_on_the_pay_scale(self):
        # Every step's 2027 rate on file: the draft's, and the 2026 list's with the contract's raise.
        rates = {}
        last_year = [{"grade": b.grade(r), "annual": b.raise_by(r["annual"], b.CSEA_NEXT)} for r in b.salaries(2026) if b.grade(r)]
        for r in self.lists + self.raises + last_year:
            if r["grade"]:
                rates.setdefault(int(r["grade"].split("/")[0]), {}).setdefault(r["grade"], set()).add(r["annual"])
        by_person = {draft.key(r["name"]): r for r in self.lists}
        for x in self.raises:
            person = by_person.get(draft.key(x["name"])) or by_person[("wignington", "james")]
            self.assertGreater(x["annual"], person["annual"], x["name"])
            if x["percent"]:
                self.assertAlmostEqual(person["annual"] * (1 + x["percent"] / 100), x["annual"], delta=0.05, msg=x["name"])
                continue
            # A step's rate: someone else on it is paid the same, or it is on the line through two others in the group.
            self.assertTrue(x["grade"], x["name"])
            group, step, a, probation = b.STEP.match(x["grade"]).groups()
            half = lambda g: (lambda m: None if m[4] else 2 * int(m[2]) + bool(m[3]))(b.STEP.match(g))
            others = [(half(g), p) for g, ps in rates[int(group)].items() for p in ps if half(g) is not None and g != x["grade"]]
            shared = sum(r["grade"] == x["grade"] and r["annual"] == x["annual"] for r in self.lists + self.raises) > 1
            line = any(h1 != h2 and abs(p1 + (p2 - p1) * (half(x["grade"]) - h1) / (h2 - h1) - x["annual"]) < 1.5 for h1, p1 in others for h2, p2 in others)
            self.assertTrue(shared or line, x)

    def test_people_and_counts(self):
        self.assertEqual((len(self.coming["raises"]["one"]), [g["people"] for g in self.coming["raises"]["groups"]]), (13, [17, 33, 2, 10]))
        self.assertEqual(self.coming["raises"]["people"], sum(r["raised"] is not None for r in self.coming["salaries"]))
        self.assertEqual(self.coming["raises"]["people"], 74)
        now = {r["name"]: r["annual"] for r in b.salaries(2026)}
        for r in self.coming["salaries"]:
            if r["was"] is not None:
                name = r["name"] if r["name"] in now else b.SAME_NEXT.get(r["name"]) or next(n for n in now if draft.key(n) == draft.key(r["name"]))
                self.assertEqual(r["was"], now[name], r["name"])
        # The three people the draft has under another surname keep the title they had.
        titles = {r["name"]: r["title"] for r in b.salaries(2026)}
        for new, old in b.SAME_NEXT.items():
            if "Wigington" not in new:
                self.assertEqual(next(r["title"] for r in self.lists if r["name"] == new), titles[old])
        self.assertIn("Rachel Ellwood", " ".join(self.book[158]))
        self.assertIn("Tax Receiver", " ".join(self.book[158]))

    def test_the_words_and_the_file(self):
        self.assertIn(draft.WHY["words"], flat(" ".join(self.book[draft.WHY["page"]])))
        head = (ROOT / draft.EXCERPT).read_text()[:900]
        for part in (str(draft.SOURCE["file"]), str(draft.SOURCE["event"]), draft.SOURCE["packet"]):
            self.assertIn(part, head)
        self.assertNotRegex((ROOT / draft.EXCERPT).read_text(), r"@|\(\d{3}\) ?\d{3}-\d{4}")
        for x in self.raises:
            if x["group"] is None:
                self.assertIn("in addition to the salary set forth in resolution setting salaries for 2027" if not x["percent"] else "salary set forth in resolution setting salaries for 2027",
                              flat(" ".join(self.book[x["page"]])), x["item"])


if __name__ == "__main__":
    unittest.main()
