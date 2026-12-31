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
MOVES = [(p, i, j) for p, i, j in JOBS if i and j["k"] not in b.STARTS]


def of(person):
    return [(TITLES[j["t"]], j["s"], j["k"]) for j in PEOPLE[person]["j"]]


class JobHistory(unittest.TestCase):
    def test_file_is_what_the_records_give(self):
        self.assertEqual(b.as_text(b.build()), b.OUT.read_text(encoding="utf-8"), "run python3 etl/build_job_history.py")

    def test_everyone_ever_on_staff_is_here_once(self):
        self.assertEqual(sorted(PEOPLE), sorted(p for p in jr.by_person() if jr.on_staff(p)))
        self.assertEqual(len(PEOPLE), len(DOC["people"]))
        for p in DOC["people"]:
            self.assertTrue(p["j"], p["id"])
            self.assertEqual([y for y, *_ in p["l"]], sorted(jr.on_staff(p["id"])), p["id"])
            self.assertEqual([j["s"] for j in p["j"]], sorted(j["s"] for j in p["j"]), p["id"])

    def test_every_vote_is_here(self):
        """Each vote on a job, and each on pay alone, for someone who has been on a list."""
        shown = Counter((p["id"], j["r"]) for p, _, j in JOBS if "r" in j) + Counter((p["id"], x["r"]) for p in DOC["people"] for x in p.get("x", []) if "r" in x)
        votes = Counter((c["person"], c["resolution"]) for c in jr.record()["changes"] if c.get("resolution") and c["person"] in PEOPLE)
        self.assertEqual(shown, votes)
        raises = {(p["id"], r["r"], r["s"]) for p in DOC["people"] for r in p.get("r", [])}
        with_a_job = {(c["person"], jr.starts(c)) for c in jr.record()["changes"]}
        for v in jr.record()["pay"]:
            if v["person"] in PEOPLE and (v["person"], v["effective"]) not in with_a_job:
                self.assertIn((v["person"], v["resolution"], v["effective"]), raises)

    def test_a_vote_points_to_its_page(self):
        for vote in [j for _, _, j in JOBS if "r" in j] + [r for p in DOC["people"] for r in p.get("r", [])]:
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
            self.assertEqual("r" in j, j["k"] not in ("here", "listed", "list", "elected") or "r" in j, at)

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

    def test_the_yearly_counts(self):
        by_year = Counter((j["s"][:4], "moves") for _, _, j in MOVES) + Counter((j["s"][:4], "promoted") for _, _, j in MOVES if j["k"] == "promoted")
        for y, n in DOC["years"].items():
            self.assertEqual((n["moves"], n["promoted"]), (by_year[y, "moves"], by_year[y, "promoted"]), y)
            self.assertEqual(n["moves"], sum(n[k] for k in ("promoted", "appointed", "retitled", "back", "list")), y)

    def test_nothing_private(self):
        text = b.OUT.read_text(encoding="utf-8")
        self.assertNotRegex(text, r"@|\(\d{3}\) ?\d{3}-\d{4}|\bP\.O\. Box\b")
        self.assertNotRegex(text.lower(), r"demot|disciplin|suspen|terminat|hearing officer")
        self.assertNotIn('"words"', text)


if __name__ == "__main__":
    unittest.main()
