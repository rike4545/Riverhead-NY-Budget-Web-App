#!/usr/bin/env python3
"""The Town Board's record of who held which job since 2009: january-lists.csv and job-changes.json (job_records.py)."""
import json
import re
import unittest
from collections import Counter, defaultdict
from pathlib import Path

import january_titles
import job_records as jr

ROOT = Path(__file__).resolve().parent.parent
ROWS = jr.rows()
RECORD = jr.record()
VOTES = [c for c in RECORD["changes"] if c.get("resolution")]
LEFT = RECORD["left"]
FAILED = {x["resolution"]: x for x in RECORD["failed"]}
YEARS = sorted(map(int, RECORD["lists"]))
PEOPLE = {p["id"]: p for p in RECORD["people"]}
ISO = re.compile(r"^20\d\d-\d\d-\d\d$")
SHORTHAND = re.compile(r"&|'t\b|\b(?:A\.?E\.?O|C\.?E\.?O|H\.?E\.?O|Oper|Plnt|Tmt|Trt|Dist|Maint|Mech|Sr|Asst|Dev|Admin|Mgr|Equip|Wtr|Sys|Rec|Spec|WSI|PSD|PT)\b|P/T|\bll\b")
# What some resolutions print about the person they hire. None of it belongs here.
PRIVATE = re.compile(r"@|\bP\.? ?O\.? ?Box\b|\b\d{1,5} [A-Z][a-z]+ (?:Street|Avenue|Road|Lane|Drive|Court|Boulevard)\b|\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b|\b(?:residing|social security)\b", re.I)
letters = lambda s: re.sub(r"[^a-z]", "", s.lower())


class JanuaryLists(unittest.TestCase):
    def test_every_year_is_whole(self):
        self.assertEqual(YEARS, list(range(2009, 2027)))
        for y in YEARS:
            rows = [r for r in ROWS if r["year"] == y]
            self.assertGreater(len(rows), 320, y)
            self.assertGreater(sum(r["group"] == "Police" for r in rows), 75, y)
            self.assertEqual({r["resolution"][:4] for r in rows}, {str(y)})
            self.assertEqual({r["per"] for r in rows} - {"year", "hour", "stipend"}, set())
        for r in ROWS:
            self.assertTrue(r["title"] and r["group"] and r["amount"] > 0, r)
            self.assertIn(r["person"], PEOPLE)
            self.assertEqual(r["name"].count(","), 1, r["name"])
            self.assertFalse(SHORTHAND.search(r["title"]), r["title"])
            self.assertRegex(r["step"], r"^$|^(?:\d{1,2}|[A-F])/(?:\d{1,2}A?|P)$")
            if r["per"] == "hour":
                self.assertLess(r["amount"], 150, r)

    def test_two_readings_of_2018_to_2021_agree(self):
        """january_titles.py reads the same four years from the resolutions' text. The checked lists differ where that text is wrong or cut short."""
        plain = lambda r: letters(r["name"])
        mine, theirs = Counter(), Counter()
        for y in january_titles.LIST_YEARS:
            mine.update((y, plain(r), r["title"]) for r in ROWS if r["year"] == y)
            theirs.update((y, plain(r), r["title"]) for r in january_titles.rows(y))
        apart = lambda a, b: sorted((y, n) for (y, n, t), k in (a - b).items() for _ in range(k))
        # The Councilwoman the 2018 list calls "Council woman", a recreation title a list prints short, and people whose names the text has wrong.
        self.assertLessEqual(len(apart(theirs, mine)), 14, theirs - mine)
        self.assertLessEqual(len(apart(mine, theirs)), 22, mine - theirs)
        self.assertGreater(sum((mine & theirs).values()), 1_480)

    def test_pay_is_the_salary_files(self):
        """The site's salary files are read by two other parsers. Every yearly salary in them is here, and the other way round."""
        both = {(2024, "prevette-natalie")}  # the 2024 list prints a full-time salary beside this part-time job's $25.00 an hour
        for y in range(2018, 2027):
            theirs = [r for r in json.loads((ROOT / f"web/public/data/salary/authorized-{y}.json").read_text())["records"] if (y, r["person"]) not in both]
            mine = Counter((r["person"], r["amount"], r["per"] == "stipend") for r in ROWS if r["year"] == y and r["per"] != "hour" and not r["since"])
            self.assertEqual(mine, Counter((r["person"], r["annual"], r["isStipend"]) for r in theirs), y)

    def test_an_office_has_one_holder(self):
        # Since October 2024 two people have the title of Town Engineer (Resolution 2024-851), so it is not one of these.
        one = ("Town Clerk", "Town Supervisor", "Chief of Police", "Town Attorney", "Receiver of Taxes", "Superintendent of Highways", "Police Captain")
        for y in YEARS:
            held = defaultdict(set)
            for person, years in jr.by_person().items():
                if y in years:
                    held[jr.job_on(person, f"{y}-01-01")].add(person)
            for office in one:
                self.assertLessEqual(len(held[office]), 1, (y, office, held[office]))
            for office in one[:3]:
                self.assertEqual(len(held[office]), 1, (y, office))


class Changes(unittest.TestCase):
    def test_each_vote_says_where_it_is(self):
        self.assertGreater(len(VOTES), 900)
        self.assertGreater(len(RECORD["pay"]), 280)
        for c in VOTES + RECORD["pay"] + LEFT:
            at = f"{c['person']} {c['resolution']}"
            doc = RECORD["documents"][c["doc"]]
            # A vote put off to another meeting can have its text on file only in the first one's packet.
            self.assertIn(doc["meeting"], (c["voted"], c.get("tabled")), at)
            self.assertLess(c.get("tabled", ""), c["voted"], at)
            self.assertTrue(doc["event"] and doc["file"] and len(doc["sha256"]) == 64, at)
            self.assertRegex(c["resolution"], r"^20(?:09|1\d|2[0-6])-\d+[A-Z]?$", at)
            self.assertGreater(c["page"], 0, at)
            self.assertRegex(c["effective"], ISO, at)
            # A vote can ratify a job already begun or fill one ahead of time, but not by years. One put a superintendent's pay right back to 2020.
            self.assertLess(abs(int(c["effective"][:4]) - int(c["voted"][:4])), 3 if c["resolution"] == "2022-69" else 2, at)
            self.assertIn(c["person"], PEOPLE)
        self.assertEqual({c["doc"] for c in VOTES + RECORD["pay"] + LEFT} | {c["corrected"]["doc"] for c in VOTES + RECORD["pay"] if "corrected" in c} | {x["doc"] for x in RECORD["lists"].values()}, set(RECORD["documents"]))

    def test_nothing_rests_on_a_vote_that_failed(self):
        """Six jobs once did: a tabled fire marshal, a legislative secretary, two attorneys. The Clerk's index doesn't always say how a vote came out."""
        self.assertGreaterEqual(len(FAILED), 25)
        for x in FAILED.values():
            self.assertIn(x["what"], ("tabled", "withdrawn", "not adopted", "defeated", "rescinded"), x)
            self.assertRegex(x["meeting"], ISO)
            if "then" in x:
                self.assertNotIn(x["then"], FAILED, x)
        for c in VOTES + RECORD["pay"] + LEFT:
            self.assertNotIn(c["resolution"], FAILED, c["person"])
            self.assertNotIn(c.get("corrected", {}).get("resolution"), FAILED, c["person"])
        for r in json.loads((ROOT / "etl/data/salary/title-records.json").read_text())["records"]:
            self.assertNotIn(r["resolution"], FAILED, r["name"])

    def test_the_words_name_the_person_and_nothing_private(self):
        votes = VOTES + RECORD["pay"] + LEFT
        unnamed = []
        for c in votes:
            self.assertFalse(PRIVATE.search(c["words"]), f"{c['person']} {c['resolution']}: {c['words'][:200]}")
            p = PEOPLE[c["person"]]
            names = [p["name"], *p.get("also", []), *p.get("payroll", [])]
            words = letters(c["words"])
            # A scan or the resolution itself can misspell a name, so either name will do.
            if not any(letters(part) and letters(part)[:5] in words for n in names for part in re.split(r"[, ]+", n) if len(part) > 2):
                unnamed.append((c["person"], c["resolution"]))
        # Votes for a group ("the employees listed below") name no one in the words quoted. The page they point to does.
        self.assertLess(len(unnamed), 0.13 * len(votes), unnamed)

    def test_pay_is_the_amount_the_words_give(self):
        """A salary the resolution calls annual was once filed as the hourly rate for a few days before it began (2020-56)."""
        checked = 0
        for c in VOTES + RECORD["pay"]:
            words = re.sub(r"\s+", " ", c["words"])
            for unit, pattern in (("pay", r"annual salary (?:of|at|to be|to) \$ ?([\d,]+(?:\.\d\d)?)\b(?! per hour)"), ("hourly", r"(?:hourly rate|rate) of \$ ?(\d\d(?:\.\d+)?)\b(?![,.]\d)")):
                found = [float(x.replace(",", "")) for x in re.findall(pattern, words)]
                if len(found) != 1 or "corrected" in c or unit == "pay" and found[0] < 10_000:
                    continue
                self.assertEqual(c.get(unit), found[0], f"{c['person']} {c['resolution']}: {words[:300]}")
                checked += 1
            self.assertFalse("pay" in c and "hourly" in c, c["person"])
        self.assertGreater(checked, 160)

    def test_how_and_titles(self):
        self.assertEqual({c["how"] for c in RECORD["changes"]}, set(RECORD["how"]))
        for c in RECORD["changes"]:
            self.assertFalse(SHORTHAND.search(c["to"]), c["to"])
            self.assertNotEqual("resolution" in c, "list" in c, c)
            if c["how"] != "elected":  # an election has no vote of the Board, though one says when a justice could start
                self.assertEqual("list" in c, c["how"] == "list", c)
        # /job-history/ says a promotion is one the resolution calls a promotion, and no other vote's words say so.
        said = {"promoted": r"promot", "appointed": r"^(?!.*promot(?:es|ed|ing|ion)\b)", "reclassified": r"^(?!.*promot(?:es|ed|ing|ion)\b).*(?:reclassif|title|amend|chang|upgrad)", "transferred": r"transfer", "reassigned": r"reassign|assign"}
        for c in VOTES:
            if c["how"] in said:
                self.assertRegex(c["words"].lower(), said[c["how"]], f"{c['person']} {c['resolution']}")

    def test_each_job_follows_the_one_before(self):
        """Each change is to a different job from the one before, and a day has one."""
        for person, changes in jr.changes_by_person().items():
            days = Counter(jr.starts(c) for c in changes if not c.get("second"))
            # Two votes on February 22, 2012, made Craig Zitek a fire marshal again and then Chief Fire Marshal, both from March 5.
            self.assertEqual([d for d, n in days.items() if n > 1], ["2012-03-05"] if person == "zitek-craig" else [], person)
            for c in changes:
                self.assertNotEqual(c.get("from"), c["to"], (person, c.get("resolution")))

    def test_a_list_that_lags_behind(self):
        """Each of these lists prints a job the Board had already changed, by a vote that took effect before the list."""
        for b in RECORD["behind"]:
            lines = jr.by_person()[b["person"]][b["year"]]
            self.assertIn(b["printed"], {r["title"] for r in lines}, b)
            vote = next(c for c in jr.changes_by_person()[b["person"]] if c.get("resolution") == b["resolution"])
            self.assertEqual(vote["to"], b["held"], b)
            self.assertLessEqual(jr.starts(vote), RECORD["lists"][str(b["year"])]["date"], b)
        self.assertEqual(len(jr.behind()), len(RECORD["behind"]))

    def test_corrected_votes_quote_both(self):
        fixed = [c for c in VOTES if "corrected" in c]
        self.assertGreater(len(fixed), 10)
        for c in fixed:
            self.assertGreaterEqual(c["corrected"]["voted"], c["voted"])
            self.assertTrue(c["corrected"]["words"] and c["corrected"]["page"], c["person"])
            self.assertFalse(PRIVATE.search(c["corrected"]["words"]), c["person"])


class Leaving(unittest.TestCase):
    """The retirements, resignations and moves to another employer the Board accepted ("left")."""

    def test_each_is_what_its_resolution_says(self):
        self.assertGreater(len(LEFT), 450)
        self.assertEqual({x["how"] for x in LEFT}, {"retired", "resigned", "transferred"})
        says = {"retired": r"retir", "resigned": r"resign", "transferred": r"transfer"}
        for x in LEFT:
            at = f"{x['person']} {x['resolution']}"
            self.assertRegex(x["words"].lower(), says[x["how"]], at)
            self.assertEqual("to" in x, x["how"] == "transferred", at)
            # The day is in the words, or the entry says it isn't.
            y, m, d = x["effective"].split("-")
            month = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][int(m)]
            dated = re.search(rf"{month}[a-z.]* ?0?{int(d)}\b|\b0?{int(m)}/0?{int(d)}/", x["words"], re.I)
            self.assertTrue(dated or x.get("undated") or x["effective"] == x["voted"], f"{at}: {x['effective']} {x['words']}")
            if "undated" in x:
                self.assertEqual(x["effective"], x["voted"], at)
        # Nobody leaves twice without coming back.
        for person, xs in jr.leavings().items():
            for a, b in zip(xs, xs[1:]):
                back = any(a["effective"] < jr.starts(c) <= b["effective"] for c in jr.changes_by_person().get(person, [])) or any(a["effective"] < f"{y}-12-31" and y < int(b["effective"][:4]) + 1 and y > int(a["effective"][:4]) for y in jr.by_person().get(person, {}))
                self.assertTrue(back, (person, a["effective"], b["effective"]))

    def test_never_how_a_job_ended_otherwise(self):
        for x in LEFT:
            self.assertNotRegex(x["words"].lower(), r"terminat|charges|hearing officer|misconduct|disciplin|suspen|settlement", f"{x['person']} {x['resolution']}")

    def test_a_list_that_still_prints_them(self):
        """Eleven people are on a January list after the day they left, before any vote that brought them back."""
        late = {(p, y) for p in jr.leavings() for y in jr.still_listed(p)}
        self.assertEqual(len({p for p, _ in late}), 11)
        for person, year in late:
            self.assertIn(year, jr.by_person()[person])
            self.assertFalse(any(s["start"] <= f"{year}-01-01" <= s["end"] for s in jr.spells(person)), (person, year))


class Terms(unittest.TestCase):
    """Seasonal, temporary and call-in work, which doesn't last a year."""

    def test_the_last_day(self):
        with_end = [c for c in VOTES if "ends" in c]
        self.assertGreater(len(with_end), 60)
        for c in with_end:
            self.assertRegex(c["ends"], ISO, c)
            self.assertGreaterEqual(c["ends"], jr.starts(c), c)
            self.assertLess(int(c["ends"][:4]) - int(jr.starts(c)[:4]), 2, c)
            self.assertNotIn("limit", c, c)
        for c in VOTES:
            if "limit" in c:
                self.assertRegex(c["limit"], r"^\d+ (?:(?:working|business) )?days$", c)

    def test_a_season_is_not_a_year(self):
        # A pump-out boat operator since 2009, from spring to fall each year.
        seasons = jr.spells("quick-richard")
        self.assertGreater(len(seasons), 14)
        self.assertEqual([(s["start"], s["end"]) for s in seasons[:2]], [("2009-05-18", "2009-09-15"), ("2010-05-15", "2010-09-15")])
        self.assertIsNone(jr.rate_on("quick-richard", "2010-01-15"))


class Following(unittest.TestCase):
    """What job_records.py makes of the two files."""

    def test_a_year_can_hold_two_jobs(self):
        y2020 = jr.in_year(2020)
        # Resolution 2020-379 made Frank Greenwood a fire marshal on August 10. The Clerk's index names another person, which the site once followed.
        self.assertEqual(y2020["greenwood-frank"]["titles"], ["Automotive Equipment Operator", "Fire Marshal I"])
        self.assertEqual(y2020["greenwood-frank"]["resolutions"], ["2020-379"])
        self.assertNotIn("Fire Marshal I", str(y2020.get("herold-michael")))
        self.assertEqual(jr.longest(y2020["greenwood-frank"], 2020), "Automotive Equipment Operator")
        self.assertEqual(jr.job_on("greenwood-frank", "2020-08-09"), "Automotive Equipment Operator")
        self.assertEqual(jr.job_on("greenwood-frank", "2020-08-10"), "Fire Marshal I")

    def test_pay_follows_every_vote(self):
        # January 2025's list has $130,321.83. A corrected contract and a 4% raise took effect the same day.
        self.assertAlmostEqual(jr.pay_on("hurley-danielle", "2025-01-07"), 136_608.76, places=2)
        # An elected job after a police one: the pay is the office's, not the officer's.
        self.assertEqual(jr.pay_on("hubbard-timothy", "2016-01-01"), 48_955.00)
        self.assertEqual(jr.rate_on("richards-lisa", "2020-01-21"), (41_500.00, "y"))
        # A vote on a step of the pay scale, taken before the January list was adopted: the list has its pay.
        self.assertEqual(jr.rate_on("smith-james", "2018-06-01"), (60_153.53, "y"))
        # Nobody has pay after the day they left, or between two seasons.
        self.assertIsNone(jr.rate_on("merrifield-denise", "2021-01-01"))
        # A month before the first list there is nothing to say.
        self.assertIsNone(jr.rate_on("greenwood-frank", "2008-12-31"))

    def test_stretches_of_work_follow_one_another(self):
        """spells(): each day has one job, and a stretch ends before the next begins."""
        for person in PEOPLE:
            days = jr.spells(person)
            for a, b in zip(days, days[1:]):
                self.assertLess(a["end"], b["start"], (person, a, b))
            for s in days:
                self.assertLessEqual(s["start"], s["end"], (person, s))
                self.assertTrue(s["title"], (person, s))
            for x in jr.leavings().get(person, []):
                self.assertFalse(any(s["start"] <= x["effective"] < s["end"] for s in days), (person, x["effective"]))

    def test_one_person_two_surnames(self):
        """Found by a hire date in payroll, the same job on the next list, or a resolution with both names. Two people who share one stay apart."""
        for pid, other in (("oliver-beatrice", "Normoyle"), ("boulier-stamintina", "Poulos"), ("merrifield-denise", "Timmons"), ("altman-courtney", "Weber")):
            p = PEOPLE[pid]
            self.assertTrue(any(other in n for n in [p["name"], *p.get("also", []), *p.get("payroll", [])]), pid)
        self.assertTrue({"breitenbach-emil", "breitenbach-emil-jr"} <= set(PEOPLE))

    def test_names_in_payroll_belong_to_one_person(self):
        names = [n for p in RECORD["people"] for n in p.get("payroll", [])]
        self.assertEqual([n for n, k in Counter(names).items() if k > 1], [])
        paid = {r["n"] for r in json.loads((ROOT / "web/public/data/payroll/records.json").read_text())["records"]}
        self.assertEqual(sorted(set(names) - paid), [])
        self.assertEqual(sorted(p for p in PEOPLE if p not in jr.by_person() and p not in jr.changes_by_person()), [])

    def test_what_was_read(self):
        read = RECORD["read"]
        self.assertGreater(read["meetings"], 500)
        self.assertGreaterEqual(read["resolutions"], len({c["resolution"] for c in VOTES + RECORD["pay"]}))
        self.assertLess(read["unread"], 0.02 * read["indexed"])
        self.assertLessEqual(read["first"], min(c["voted"] for c in VOTES))
        self.assertGreaterEqual(read["last"], max(c["voted"] for c in VOTES))


if __name__ == "__main__":
    unittest.main()
