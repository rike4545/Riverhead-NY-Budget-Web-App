#!/usr/bin/env python3
"""web/public/data/payroll/job-history.json, the data behind /job-history/ (build_job_history.py)."""
import json
import re
import unittest
from collections import Counter

import build_job_history as b
import job_records as jr

DOC = json.loads(b.OUT.read_text(encoding="utf-8"))
PEOPLE = {p["id"]: p for p in DOC["people"]}
TITLES = DOC["titles"]
JOBS = [(p, i, j) for p in DOC["people"] for i, j in enumerate(p["j"])]
SHORT = re.compile(r"^(?:Seasonal|Temporary|Call-In)\b")
MOVES = [(p, i, j) for p, i, j in JOBS if i and j["k"] not in b.STARTS and not SHORT.match(TITLES[j["t"]])]
YEARS = [(p, y) for p in DOC["people"] for y in p["y"]]


def of(person):
    return [(TITLES[j["t"]], j["s"], j["k"]) for j in PEOPLE[person]["j"]]


def in_(person, year):
    return next(y for y in PEOPLE[person]["y"] if y["y"] == year)


class JobHistory(unittest.TestCase):
    def test_file_is_what_the_records_give(self):
        self.assertEqual(b.as_text(b.build()), b.OUT.read_text(encoding="utf-8"), "run python3 etl/build_job_history.py")

    def test_everyone_with_a_job_on_record_is_here_once(self):
        """On staff on a January list, or given a job by a vote, though gone before the next list."""
        listed = {p for p in jr.by_person() if jr.on_staff(p)}
        voted = {c["person"] for c in jr.record()["changes"] if c.get("resolution") and not c.get("second")}
        self.assertEqual(sorted(PEOPLE), sorted(listed | voted))
        self.assertGreater(len(voted - listed), 190)
        self.assertEqual(len(PEOPLE), len(DOC["people"]))
        for p in DOC["people"]:
            self.assertTrue(p["j"], p["id"])
            self.assertEqual([j["s"] for j in p["j"]], sorted(j["s"] for j in p["j"]), p["id"])

    def test_nobody_in_payroll_is_missed_without_a_reason(self):
        """Everyone the Town paid since 2018 is here, or worked only for the recreation program or as an intern, or only sat on a board."""
        rows = json.loads(b.PAYROLL.read_text(encoding="utf-8"))["records"]
        here = {n for p in jr.record()["people"] if p["id"] in PEOPLE for n in p.get("payroll", [])}
        for year, n in DOC["covered"].items():
            self.assertEqual(n["paid"], sum(n[k] for k in ("here", "program", "boards", "other")), year)
            self.assertEqual((n["paid"], n["here"]), (len(names := {r["n"] for r in rows if str(r["y"]) == year}), len(names & here)), year)
            # In 2018, two people whose job payroll doesn't say and whose appointment isn't on file, and that year's first Town Budget Officer.
            self.assertEqual(n["other"], 3 if year == "2018" else 0, year)

    def test_every_vote_is_here(self):
        """Each vote on a job, each on pay alone and each leaving the Board accepted."""
        shown = Counter((p["id"], v["r"]) for p, _, j in JOBS for v in [j, *j.get("z", [])] if "r" in v)
        shown += Counter((p["id"], v["r"]) for p in DOC["people"] for x in p.get("x", []) for v in [x, *x.get("z", [])] if "r" in v)
        votes = Counter((c["person"], c["resolution"]) for c in jr.record()["changes"] if c.get("resolution") and c["person"] in PEOPLE)
        self.assertEqual(shown, votes)
        self.assertEqual(Counter((p["id"], q["r"], q["s"]) for p in DOC["people"] for q in p.get("q", [])),
                         Counter((x["person"], x["resolution"], x["effective"]) for x in jr.record()["left"] if x["person"] in PEOPLE))
        raises = {(p["id"], r["r"], r["s"]) for p in DOC["people"] for r in p.get("r", [])}
        with_a_job = {(c["person"], jr.starts(c)) for c in jr.record()["changes"]}
        for v in jr.record()["pay"]:
            if v["person"] in PEOPLE and (v["person"], v["effective"]) not in with_a_job:
                self.assertIn((v["person"], v["resolution"], v["effective"]), raises)

    def test_a_vote_points_to_its_page(self):
        for vote in [v for _, _, j in JOBS for v in [j, *j.get("z", [])] if "r" in v] + [r for p in DOC["people"] for r in p.get("r", []) + p.get("q", [])]:
            event, meeting, title = DOC["docs"][vote["d"]]
            self.assertTrue(isinstance(event, int) and vote["g"] > 0 and title in ("Agenda packet", "Minutes"), vote)
            self.assertRegex(meeting, r"^20\d\d-\d\d-\d\d$")
            self.assertIn(int(vote["r"][:4]) - int(meeting[:4]), (0, -1), vote)

    def test_kinds(self):
        self.assertEqual({j["k"] for _, _, j in JOBS} - set(DOC["kinds"]), set())
        for p, i, j in JOBS:
            at = f"{p['id']} {j['s']}"
            if i == 0:
                self.assertIn(j["k"], b.STARTS + ("elected",), at)
            else:
                self.assertNotIn(j["k"], ("here", "first", "listed"), at)
                if j["k"] != "again":  # someone can come back to the job they left
                    self.assertNotEqual(j["t"], p["j"][i - 1]["t"], at)
            self.assertTrue("r" in j or j["k"] in ("here", "listed", "list", "elected"), at)

    def test_when_each_job_ended(self):
        for p, i, j in JOBS:
            at = f"{p['id']} {j['s']}"
            start = int(j["s"][:4])
            if "to" not in j:  # nothing says when: only seasonal, temporary and call-in work
                self.assertRegex(TITLES[j["t"]], SHORT, at)
            elif j["to"]:
                last = max([DOC["last"], *(int(q["s"][:4]) for q in p.get("q", []))])  # a retirement can be set for next January
                self.assertTrue(start <= j["to"] <= last, at)
            else:
                self.assertEqual(i, len(p["j"]) - 1, at)
                self.assertFalse([q for q in p.get("q", []) if q["s"] >= j["s"]], at)
        now = {p["id"] for p, _, j in JOBS if j.get("to") == 0}
        for person, last in ((p, max(y)) for p in jr.by_person() if (y := jr.on_staff(p))):
            if last == DOC["last"] and not any(x["effective"] > f"{last}-01-01" for x in jr.leavings().get(person, [])) and "ends" not in jr.changes_by_person().get(person, [{}])[-1]:
                self.assertIn(person, now)
        # Away for years between two elected jobs: the first ended when the person left it, not when the next began.
        self.assertEqual([j["to"] for j in PEOPLE["walter-sean"]["j"]], [2010, 2017, 0] if len(PEOPLE["walter-sean"]["j"]) == 3 else [2017, 0])
        self.assertEqual([j["to"] for j in PEOPLE["merrifield-denise"]["j"]], [2020, 0])

    def test_seasonal_and_temporary_work_is_no_promotion(self):
        self.assertFalse([p["id"] for p, _, j in JOBS if SHORT.match(TITLES[j["t"]]) and j["k"] == "promoted"])
        quick = PEOPLE["quick-richard"]["j"]
        self.assertEqual((len(quick), TITLES[quick[0]["t"]], len(quick[0]["z"])), (1, "Seasonal Pump-Out Boat Operator", 15))
        ends = [v["e"] for _, _, j in JOBS for v in [j, *j.get("z", [])] if "e" in v]
        self.assertGreater(len(ends), 60)

    def test_from_part_time_to_full_time(self):
        """Marked where part-time, call-in or hourly work led to a yearly full-time salary, and nowhere else."""
        full = [(p["id"], TITLES[j["t"]]) for p, _, j in MOVES if "ft" in j]
        self.assertGreater(len(full), 50)
        for person, job in (("trojanowski-donna", "Assistant Senior Citizens Center Manager"), ("occhiogrosso-karen", "Confidential Secretary to the Town Attorney's Office"), ("weiss-mark", "Probationary Police Officer")):
            self.assertIn((person, job), full)
        for p, i, j in MOVES:
            before = p["j"][i - 1]
            part = re.search(r"Part-Time|Call-In|Seasonal", TITLES[before["t"]]) or before.get("u") == "h"
            if "ft" in j:
                self.assertTrue(part and "u" not in j and not re.search(r"Part-Time|Call-In|Seasonal", TITLES[j["t"]]), (p["id"], j["s"]))

    def test_lower_pay_is_only_a_sum(self):
        down = [(p["id"], j["s"][:4]) for p, _, j in MOVES if j.get("down")]
        for p, _, j in MOVES:
            if j.get("down"):
                self.assertLess(j["p"], j["w"] - 1)
                self.assertNotIn("u", j)
                self.assertNotIn("Part-Time", TITLES[j["t"]])
        self.assertEqual(sorted(down), sorted([
            ("oneill-juliann", "2009"), ("burgess-sarah", "2010"), ("mccabe-sean", "2011"), ("schunk-james", "2011"), ("niewadomski-john", "2012"), ("hanley-richard", "2015"), ("kruger-thomas", "2019"),
            ("greenwood-frank", "2021"), ("hazzard-rebecca", "2021"), ("richards-lisa", "2021"), ("wooten-travis", "2021"), ("dahlem-john", "2022")]))

    def test_known_people(self):
        self.assertEqual(of("greenwood-frank"), [
            ("Senior Cook", "2015-02-09", "first"), ("Automotive Equipment Operator", "2016-06-21", "appointed"), ("Fire Marshal I", "2020-08-10", "appointed"),
            ("Automotive Equipment Operator", "2021-01-29", "appointed"), ("Heavy Equipment Operator", "2024-10-06", "promoted")])
        self.assertEqual([k for _, _, k in of("hubbard-timothy")], ["here", "elected", "elected"])
        self.assertEqual([(t, k) for t, _, k in of("testa-kenneth")][-1], ("Town Engineer", "promoted"))
        # A resolution that reclassifies a job and promotes its holder is a promotion.
        self.assertEqual([(t, k) for t, _, k in of("del-vecchio-carol")][-1], ("Senior Account Clerk", "promoted"))
        # The Clerk's index names the wrong person for Resolution 2020-379, so it is on one card only.
        self.assertEqual([p["id"] for p, _, j in JOBS if j.get("r") == "2020-379"], ["greenwood-frank"])

    def test_what_a_salary_comes_to(self):
        """The year's pay by December 31: the days worked at each rate, and nothing where the record doesn't cover them."""
        # A deputy supervisor who resigned on January 16, 2020: 16 of 366 days at $82,694.
        self.assertEqual({k: in_("merrifield-denise", 2020)[k] for k in "pte"}, {"p": 82694.0, "t": "2020-01-16", "e": round(82694 * 16 / 366)})
        # A raise in the middle of a year counts from its own day.
        smith = in_("smith-james", 2025)
        self.assertEqual(smith["e"], round((74661.61 * 165 + 77744.96 * 200) / 365))
        # Hired during the year.
        self.assertEqual({k: in_("froehlich-daniel", 2021)[k] for k in "pfe"}, {"p": 62969.92, "f": "2021-03-15", "e": round(62969.92 * 292 / 365)})
        # A job given without its pay: the next January list's stands in, and the figure is marked.
        self.assertEqual({k: in_("greenwood-frank", 2016)[k] for k in "ea"}, {"e": round((35393.75 * 172 + 46545.94 * 194) / 366), "a": 1})
        self.assertGreater(sum("a" in y for _, y in YEARS), 200)
        for p, y in YEARS:
            at = f"{p['id']} {y['y']}"
            if "e" in y:
                self.assertTrue(("p" in y or "a" in y) and "u" not in y and "o" not in y, at)
                whole = "f" not in y and "t" not in y
                same = not any(str(y["y"]) == x["s"][:4] and not x["s"].endswith("-01-01") for x in p["j"] + p.get("r", []))
                if whole and same and "a" not in y:
                    self.assertAlmostEqual(y["e"], y["p"], delta=0.51, msg=at)
            if "m" in y:
                self.assertTrue("e" in y and "a" not in y, at)
            if "o" in y:
                self.assertNotIn("e", y, at)
                self.assertFalse([q for q in p.get("q", []) if q["s"][:4] == str(y["y"])], at)

    def test_a_police_officer_on_the_way_up_the_steps(self):
        """A step comes partway through the year, so the January pay is the least the year came to. The top step is a whole year's."""
        self.assertEqual({k: in_("anderson-peter", 2022)[k] for k in "pem"}, {"p": 75061.9, "e": 75062, "m": 1})
        self.assertEqual(b.TOP[2025], 146683.57)
        for p, y in YEARS:
            if "m" in y:
                held = {DOC["titles"][j["t"]] for j in p["j"] if int(j["s"][:4]) <= y["y"]}
                self.assertTrue(held & {"Police Officer", "Probationary Police Officer"}, (p["id"], y))
        self.assertNotIn("m", in_("mowdy-michael", 2025))
        self.assertGreater(sum("m" in y for _, y in YEARS), 150)

    def test_what_the_town_paid(self):
        """Every person's pay from the Gross Earnings reports, under each name they had, and nobody else's."""
        rows, who = json.loads(b.PAYROLL.read_text(encoding="utf-8"))["records"], jr.payroll_names()
        paid = Counter()
        for r in rows:
            if who.get(r["n"]) in PEOPLE:
                paid[who[r["n"]], r["y"]] += r["g"]
        shown = {(p["id"], y["y"]): y["g"] for p, y in YEARS if "g" in y}
        self.assertEqual(set(shown), set(paid))
        for k, g in shown.items():
            self.assertAlmostEqual(g, paid[k], delta=0.51, msg=k)
        for p, y in YEARS:
            if "c" in y or "q" in y:  # payroll's own title, or pay after leaving: only where no job is on record that year
                self.assertTrue("g" in y and "p" not in y and "e" not in y and not ("c" in y and "q" in y), (p["id"], y))
        # A year that pays far less than its salary is rare: someone on leave, or in the first weeks of a job.
        whole = [y["g"] / y["e"] for _, y in YEARS if "g" in y and y.get("e") and "f" not in y and "t" not in y]
        self.assertGreater(len(whole), 2_000)
        self.assertLess(sum(r < 0.9 for r in whole), 0.01 * len(whole))

    def test_individual_contracts(self):
        """Payroll's "Contractual" class, in the years its own report has classes, without the Council, who are elected."""
        under = {p["id"]: p["c"] for p in DOC["people"] if "c" in p}
        self.assertGreater(len(under), 30)
        self.assertGreaterEqual(min(c[0] for c in under.values()), 2022)
        self.assertEqual(under["howard-erik"], [2022, 2025])
        for person in ("rothwell-kenneth", "waski-joann", "kern-robert", "merrifield-denise"):
            self.assertNotIn(person, under)

    def test_the_yearly_counts(self):
        by_year = Counter((j["s"][:4], "moves") for _, _, j in MOVES) + Counter((j["s"][:4], "promoted") for _, _, j in MOVES if j["k"] == "promoted") + Counter((j["s"][:4], "fulltime") for _, _, j in MOVES if "ft" in j)
        for y, n in DOC["years"].items():
            self.assertEqual((n["moves"], n["promoted"], n["fulltime"]), (by_year[y, "moves"], by_year[y, "promoted"], by_year[y, "fulltime"]), y)
            self.assertEqual(n["moves"], sum(n[k] for k in ("promoted", "appointed", "retitled", "back", "list")), y)

    def test_nothing_private(self):
        text = b.OUT.read_text(encoding="utf-8")
        self.assertNotRegex(text, r"@|\(\d{3}\) ?\d{3}-\d{4}|\bP\.O\. Box\b")
        self.assertNotRegex(text.lower(), r"demot|disciplin|suspen|terminat|hearing officer")
        self.assertNotIn('"words"', text)


if __name__ == "__main__":
    unittest.main()
