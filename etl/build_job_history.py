#!/usr/bin/env python3
"""Every title and promotion since 2009, person by person, for /job-history/ and the apps.

Writes web/public/data/payroll/job-history.json from the Board's January salary lists and the votes between them
(job_records.py). For each person it gives the jobs in order, each with the day it began, the resolution behind it, the
document and page, and the pay before and after; then the pay year by year, the votes that changed the pay alone, second posts,
and the day the person left where the Board accepted a retirement, a resignation or a transfer.

A move is called what its resolution calls it. "down" marks one from a yearly salary to a lower one, worked out from the pay
before and after and nothing else: no resolution since 2009 says it demotes anyone, and none is read as saying why. A job that
ended any other way than by leaving simply stops: the file doesn't say it was ended.

THE YEAR'S PAY has two figures. "e" is what the salary the Board set comes to for the days worked from January 1 to December 31,
the end of the Town's budget year. It is worked out only where the record covers every one of those days: not for pay by the hour,
and not for the last year of someone who is gone by the next January list with no leaving date on record. Where a vote gives a new
job without its pay, the next January list's pay for that job stands in and "a" marks the figure as only about right. "g" is everything the Town paid that year, from its Gross Earnings reports, 2018 to 2025.

Left out: people who have only ever worked for the recreation program or as student interns, many of them teenagers; people who
have only ever sat on an appointed board; and people who were given a job from 2018 on and never appear in payroll. covered() counts
everyone in payroll and says which they are. Outside contractors are not employees and were never here.
"""
from __future__ import annotations

import json
import re
from calendar import isleap
from datetime import date, timedelta
from pathlib import Path

import job_records as jr

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/public/data/payroll/job-history.json"
PAYROLL = ROOT / "web/public/data/payroll/records.json"
FIRST = min(map(int, jr.record()["lists"]))
LAST = max(map(int, jr.record()["lists"]))

# What the page calls each kind of change. "how" in job-changes.json is the resolution's own verb.
KINDS = {
    "here": "already in the job on the first list the site has, January 2009",
    "first": "first job on record, by a vote",
    "listed": "first seen on a January list, with no vote found",
    "again": "came back to work for the Town after time away, by a vote",
    "promoted": "the resolution promotes the person, or says the move is a promotion",
    "appointed": "the resolution appoints someone who already worked for the Town to another job",
    "elected": "voters elected the person",
    "transferred": "the resolution transfers or reassigns the person",
    "retitled": "the resolution gives the job, or its holder, a new title",
    "back": "the resolution returns the person to a job held before",
    "list": "a January list prints another job than the one before, with no vote found",
}
ELECTED = {"Town Supervisor", "Councilman", "Councilwoman", "Town Clerk", "Town Justice", "Receiver of Taxes", "Superintendent of Highways", "Assessor"}
VERBS = {"promoted": "promoted", "appointed": "appointed", "elected": "elected", "transferred": "transferred", "reassigned": "transferred",
         "reclassified": "retitled", "reinstated": "back", "list": "list"}


STARTS = ("here", "first", "listed", "again")  # the start of a stretch of work for the Town, not a move within it


def hire_dates() -> dict[str, str]:
    """The hire date in payroll for each person it has, from the latest year that gives one."""
    people = jr.payroll_names()
    rows = json.loads(PAYROLL.read_text())["records"]
    return {people[r["n"]]: r["h"] for r in sorted(rows, key=lambda r: r["y"]) if r.get("h") and r["n"] in people}


def by_contract() -> dict[str, list[int]]:
    """The first and last year payroll puts someone in a "Contractual" class: the Town Board sets the terms in a contract or resolution for that one person, not in a union's agreement. Payroll has classes from 2022, and puts Council members in this one too, who are elected."""
    people, out = jr.payroll_names(), {}
    for r in json.loads(PAYROLL.read_text())["records"]:
        own = "c" not in r.get("i", "")  # not carried over from another year's report
        if own and r["c"].startswith("Contractual") and r["n"] in people and jr.job_on(people[r["n"]], f"{r['y']}-12-31") not in ELECTED:
            years = out.setdefault(people[r["n"]], [r["y"], r["y"]])
            years[:] = [min(years[0], r["y"]), max(years[1], r["y"])]
    return out


def rate(row: dict) -> tuple[float, str]:
    return row["amount"], "h" if row["per"] == "hour" else "y"


def pay_at(change: dict) -> tuple[float, str] | None:
    """The pay a resolution gives with a job, and whether it is by the year or the hour."""
    return (change["pay"], "y") if "pay" in change else (change["hourly"], "h") if "hourly" in change else None


HOURS = re.compile(r"\b(Part-Time|Call-In|Seasonal|Temporary)\b ?")
SHORT = re.compile(r"^(?:Seasonal|Temporary|Call-In)\b")  # work by the season, for a set time or as needed: never counted as a move
PART = re.compile(r"\b(?:Part-Time|Call-In|Seasonal)\b")
# One post under two names with no word in common.
ALIASES = {("Town Board Coordinator", "Legislative Secretary"), ("Temporary Town Board Coordinator", "Temporary Legislative Secretary"), ("Deputy Financial Administrator", "Principal Accountant")}


def same_job(voted: str, listed: str) -> bool:
    """Whether a list's title is another name for the job a resolution gave, and worth saying: not just "Part-Time" left off."""
    a, b = (HOURS.sub("", t).strip() for t in (voted, listed))
    return a != b and ((voted, listed) in ALIASES or bool(set(re.findall(r"[A-Za-z]{4,}", a)) & set(re.findall(r"[A-Za-z]{4,}", b))))


def is_move(titles: list[str], i: int, job: dict) -> bool:
    """Whether a job is a change of job: not the start of a stretch of work, and not seasonal, temporary or call-in work, which the page lists on its own."""
    return i > 0 and job["k"] not in STARTS and not SHORT.match(titles[job["t"]])


def officers_top() -> dict[int, float]:
    """The top police officer's salary on each January list. Anyone under it still has steps to climb."""
    out: dict[int, float] = {}
    for r in jr.rows():
        if r["title"] == "Police Officer" and r["per"] == "year":
            out[r["year"]] = max(out.get(r["year"], 0), r["amount"])
    return out


OFFICER = re.compile(r"^(?:Probationary )?Police Officer$")
TOP = officers_top()


def climbing(stretch: dict, year: int) -> bool:
    """Whether a police officer is on the way up the pay steps that year. Each step comes a year after the last, counted from the end of
    the Academy (PBA contract, Article XXXVI), on a day the lists don't give, so the January pay is less than the year's."""
    return bool(OFFICER.match(stretch["title"]) and stretch["rate"] and stretch["rate"][0] < TOP[year] - 1)


def days(a: str, b: str) -> int:
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


class Person:
    def __init__(self, record: dict, titles: dict[str, int], docs: dict[str, int], payroll: dict):
        self.id = record["id"]
        self.record = record
        self.titles, self.docs, self.payroll = titles, docs, payroll
        self.lists = {y: lines for y, lines in sorted(jr.by_person().get(self.id, {}).items())}
        self.staff = {y: r for y, r in jr.on_staff(self.id).items() if y not in jr.still_listed(self.id)}
        self.votes = [c for c in jr.changes_by_person().get(self.id, []) if not c.get("second")]
        self.left = jr.leavings().get(self.id, [])
        self.spells = jr.spells(self.id)

    def title(self, name: str) -> int:
        return self.titles.setdefault(name, len(self.titles))

    def before(self, day: str, since: str) -> tuple[float, str] | None:
        """The pay just before a day, in the stretch of work that began on `since`."""
        eve = (date.fromisoformat(day) - timedelta(days=1)).isoformat()
        return jr.rate_on(self.id, eve, since)

    def lagging(self, year: int) -> bool:
        return (self.id, year) in jr.behind()

    def after(self, change: dict) -> tuple[tuple[float, str], bool] | None:
        """The pay with a new job: what the Board set for it, or the next list's if nothing else changed first. The flag says which."""
        start = jr.starts(change)
        # A later vote can set another figure from the same day, so it comes first.
        votes = [v for v in jr.pay_votes().get(self.id, []) if v["effective"] == start and "pay" in v]
        if votes:
            return (votes[-1]["pay"], "y"), False
        given = pay_at(change)
        if given:
            return given, False
        later = [c for c in self.votes if jr.starts(c) > start]
        ends = min([x["effective"] for x in self.left if x["effective"] > start] + [change.get("ends", "9999")])
        for y, r in self.staff.items():
            if start <= f"{y}-01-01" <= ends and not self.lagging(y) and not any(jr.starts(c) <= f"{y}-01-01" for c in later):
                return rate(r), True
        return None

    def source(self, vote: dict) -> dict:
        """A vote's resolution, document and page."""
        doc = jr.record()["documents"][vote["doc"]]
        return {"r": vote["resolution"], "d": self.docs.setdefault(vote["doc"], len(self.docs)), "g": vote["page"]} if doc else {}

    def away(self, last_start: str, start: str) -> bool:
        """Whether someone had been away before a day: the Board had accepted that they were leaving, or the job before had run out."""
        if any(last_start <= x["effective"] <= start for x in self.left):
            return True
        ran = [s["end"] for s in self.spells if s["end"] < start]
        return bool(ran) and days(max(ran), start) > 10

    def jobs(self) -> list[dict]:
        out: list[dict] = []
        year = min(self.staff, default=None)
        night = jr.record()["lists"][str(year)]["date"] if year else None
        hired_by_vote = bool(self.votes) and self.votes[0].get("resolution") and (year is None or jr.starts(self.votes[0]) <= night)
        since = None
        if year and not hired_by_vote:
            row = self.staff[year]
            late = jr.behind().get((self.id, year))
            title = late["held"] if late else row["title"]
            pay, unit = rate(row)
            kind = "here" if year == FIRST else "elected" if title in ELECTED else "listed"
            since = f"{year}-01-01"
            out.append({"t": self.title(title), "s": f"{year}-01-01", "k": kind, "p": pay, **({"u": "h"} if unit == "h" else {})})
        names = lambda j: list(self.titles)[j["t"]]
        for c in self.votes:
            start = jr.starts(c)
            now = self.after(c)
            terms = {**({"e": c["ends"]} if "ends" in c else {}), **({"lim": c["limit"]} if "limit" in c else {})}
            elected = c["how"] == "elected"
            again = bool(out) and not elected and (self.away(out[-1].get("last", out[-1]["s"]), start) or c.get("from") is None and not SHORT.match(names(out[-1])))
            gone = any(out[-1].get("last", out[-1]["s"]) <= x["effective"] <= start for x in self.left) if out else False
            if out and not gone and SHORT.match(c["to"]) and names(out[-1]) == c["to"]:  # the same seasonal or temporary job, given again
                more = {"s": start, **terms, **self.source(c)}
                if now and not now[1]:
                    more["p"] = now[0][0]
                out[-1].setdefault("z", []).append(more)
                out[-1]["last"] = start
                continue
            job = {"t": self.title(c["to"]), "s": start, "k": "elected" if elected else "first" if not out else "again" if again else VERBS[c["how"]], **terms}
            if c.get("undated"):
                job["about"] = 1  # the resolution gives no day, so this is the day of the vote
            if c.get("resolution"):
                job.update(self.source(c))
                if "corrected" in c:
                    job["fix"] = self.source(c["corrected"])
            if now:
                (pay, unit), from_list = now
                job["p"] = pay
                if unit == "h":
                    job["u"] = "h"
                if from_list:
                    job["n"] = 1  # the next January list's pay, not the resolution's
                was = self.before(job["s"], since) if job["k"] not in STARTS else None
                if was and was[1] == unit:
                    job["w"] = was[0]
                    if unit == "y" and pay < was[0] - 1 and "Part-Time" not in c["to"] and not elected:
                        job["down"] = 1
                if job["k"] not in STARTS and not elected and unit == "y" and not PART.search(c["to"]) and (PART.search(names(out[-1])) or out[-1].get("u") == "h"):
                    job["ft"] = 1  # from part-time, call-in or hourly work to a full-time salary
            if job["k"] in STARTS:
                since = job["s"]
            out.append(job)
        self.as_listed(out)
        self.until(out)
        return out

    def as_listed(self, jobs: list[dict]) -> None:
        """What the January lists call a job, where it is not what the resolution called it: "Legislative Secretary" for a "Town Board Coordinator"."""
        names = list(self.titles)
        for i, job in enumerate(jobs):
            ends = jobs[i + 1]["s"] if i + 1 < len(jobs) else "9999"
            before = {names[j["t"]] for j in jobs[:i]}  # a list still printing the job before this one is behind, not another name for it
            seen = [r["title"] for y, r in self.staff.items() if job["s"][:4] <= str(y) and job["s"] <= jr.record()["lists"][str(y)]["date"] < ends and not self.lagging(y)]
            other = [t for t in dict.fromkeys(seen) if t not in before and same_job(names[job["t"]], t)]
            if other:
                job["b"] = [self.title(t) for t in other]

    def until(self, jobs: list[dict]) -> None:
        """The year each job ended: "to", 0 for a job still held, or none where the record doesn't say. A job that led straight to the next ends when that begins."""
        for i, job in enumerate(jobs):
            job.pop("last", None)
            nxt = jobs[i + 1] if i + 1 < len(jobs) else None
            mine = [s for s in self.spells if s["start"] >= job["s"] and (nxt is None or s["start"] < nxt["s"])]
            if nxt and nxt["k"] != "again" and (not mine or days(mine[-1]["end"], nxt["s"]) <= 10):
                job["to"] = int(nxt["s"][:4])
                continue
            if not mine:  # an elected office that began on January 1, or a job whose first list is a day away
                job["to"] = 0 if max(self.staff, default=0) == LAST else int(job["s"][:4])
                continue
            last = mine[-1]
            if last["end"] == f"{LAST}-12-31" and not last["open"]:
                job["to"] = 0
            elif not (last["open"] and SHORT.match(last["title"] or "")):
                job["to"] = int(last["end"][:4])

    def second_posts(self, jobs: list[dict]) -> list[dict]:
        """Jobs held along with the main one: by a vote, or on a January list beside it."""
        names = list(self.titles)
        plain = lambda t: HOURS.sub("", t).strip()
        out: list[dict] = []
        for c in jr.changes_by_person().get(self.id, []):
            if not c.get("second"):
                continue
            same = next((p for p in out if list(self.titles)[p["t"]] == c["to"]), None)
            if same:
                same.setdefault("z", []).append({"s": jr.starts(c), **self.source(c)})
            else:
                out.append({"t": self.title(c["to"]), "s": jr.starts(c), **self.source(c)})
        known = {plain(list(self.titles)[p["t"]]) for p in out} | {plain(names[t]) for j in jobs for t in [j["t"], *j.get("b", [])]}
        for y, lines in self.lists.items():
            for r in lines if y in self.staff and not self.lagging(y) else []:
                if r["per"] != "stipend" and plain(r["title"]) not in known and not any(same_job(names[j["t"]], r["title"]) for j in jobs):
                    known.add(plain(r["title"]))
                    out.append({"t": self.title(r["title"]), "s": f"{y}-01-01"})
        return sorted(out, key=lambda x: x["s"])

    def raises(self) -> list[dict]:
        """Votes that changed the pay and not the job."""
        moved = {jr.starts(c) for c in self.votes}
        out = []
        for v in jr.pay_votes().get(self.id, []):
            if v["effective"] in moved:
                continue  # its pay is on the new job already
            one = {"s": v["effective"], **self.source(v)}
            if "hourly" in v:
                one.update({"p": v["hourly"], "u": "h"})
            elif v.get("undated"):
                one.update({"p": v["pay"], "about": 1})
            elif pay := jr.pay_on(self.id, v["effective"]):
                one["p"] = pay
            if "step" in v:
                one["step"] = v["step"]
            out.append(one)
        return out

    def left_before(self, day: str) -> bool:
        """Whether the last thing on record before a day is that the person was leaving: pay after it is what the Town still owed."""
        last = max((x["effective"] for x in self.left if x["effective"] < day), default="")
        return bool(last) and not any(last < s["start"] < day for s in self.spells)

    def payroll_title(self, year: int) -> str:
        """The job title payroll has for someone in a year with no job on record: a summer at the beach before a job at Town Hall, say."""
        return next((t for n in self.record.get("payroll", []) if (t := self.payroll["titles"].get((n, year)))), "")

    def salary(self, i: int) -> tuple[float, bool] | None:
        """The yearly salary of one stretch of work, and whether it is only about right: where a vote gave the job without its pay, the next January list's pay for the same job stands in."""
        this, after = self.spells[i], self.spells[i + 1] if i + 1 < len(self.spells) else None
        if this["rate"]:
            return (this["rate"][0], False) if this["rate"][1] == "y" else None
        if after and after["rate"] and after["rate"][1] == "y" and after["start"].endswith("-01-01") and days(this["end"], after["start"]) == 1 and (after["title"] == this["title"] or same_job(this["title"], after["title"])):
            return after["rate"][0], True
        return None

    def years(self) -> list[dict]:
        """Each year's pay: the rate at the start, what a salary comes to by December 31, and what the Town paid."""
        paid = jr.paid(self.id)
        # Someone can retire early in the year after the last list, whose pay is not on file yet.
        worked = {y for s in self.spells for y in range(int(s["start"][:4]), min(int(s["end"][:4]), LAST) + 1)}
        out = []
        for y in sorted(worked | set(paid)):
            first, last = f"{y}-01-01", f"{y}-12-31"
            at = [i for i, s in enumerate(self.spells) if s["start"] <= last and s["end"] >= first]
            here = [self.spells[i] for i in at]
            one: dict = {"y": y}
            if here:
                known = next((s["rate"] for s in here if s["rate"]), None)
                if known:
                    one["p"] = known[0]
                    if known[1] == "h":
                        one["u"] = "h"
                begun, ended = max(here[0]["start"], first), min(here[-1]["end"], last)
                if begun > first:
                    one["f"] = begun
                if ended < last:
                    one["t"] = ended
                if here[-1]["open"] and here[-1]["end"][:4] == str(y):
                    if not PART.search(here[-1]["title"]) and not SHORT.match(here[-1]["title"]):  # the lists leave most part-time and seasonal staff out, so being gone from one says nothing
                        one["o"] = 1
                elif all(pay := [self.salary(i) for i in at]):
                    year = 366 if isleap(y) else 365
                    one["e"] = round(sum(p * (days(max(s["start"], first), min(s["end"], last)) + 1) / year for s, (p, _) in zip(here, pay)))
                    if any(about for _, about in pay):
                        one["a"] = 1
                    elif any(climbing(s, y) for s in here):
                        one["m"] = 1
            if y in paid:
                one["g"] = round(paid[y])
                if not here and self.left_before(first):
                    one["q"] = 1
                elif not here and (name := self.payroll_title(y)):
                    one["c"] = self.title(name)
            out.append(one)
        return out

    def build(self) -> dict | None:
        if not jr.on_record(self.id):
            return None
        names = [s if "," in s else f"{s}, {self.record['name'].split(', ', 1)[-1]}" for s in self.record.get("also", [])]
        names += [n for n in self.record.get("payroll", []) if n.lower() != self.record["name"].lower()]
        jobs = self.jobs()
        out = {"id": self.id, "n": self.record["name"], "j": jobs, "y": self.years()}
        if names:
            out["a"] = list(dict.fromkeys(names))
        if self.record.get("payroll"):
            out["k"] = self.record["payroll"][0]
        if self.id in self.payroll["hired"]:
            out["h"] = self.payroll["hired"][self.id]
        if self.id in self.payroll["contract"]:
            out["c"] = self.payroll["contract"][self.id]
        if posts := self.second_posts(jobs):
            out["x"] = posts
        if raises := self.raises():
            out["r"] = raises
        if self.left:
            out["q"] = [{"s": x["effective"], "k": x["how"], **({"at": x["to"]} if "to" in x else {}), **({"by": 1} if x.get("by") else {}), **({"about": 1} if x.get("undated") else {}), **self.source(x)} for x in self.left]
        if late := sorted(jr.still_listed(self.id)):
            out["late"] = late
        return out


REC = re.compile(r"Summer|Lifeguard|Beach|Recreation|\bRec\b|Park Attend|Gate Attend|Chaperone|Scorekeeper|Instructor|Water Safety|\bWSI\b|Skate|Camp|Parking Attend|Nurse|Sports|Volleyball", re.I)
STUDENT = re.compile(r"Student|Intern\b|Law Clerk", re.I)
SEAT = re.compile(r"Member|Chair\b|Chairperson|Commission|\bBoard\b(?! Coordinator)", re.I)


def covered(people: list[dict]) -> dict:
    """Everyone in payroll, year by year: on this page, or why not. "other" is anyone the rest leaves over, so that it can't pass unseen."""
    here = {n for p in jr.record()["people"] if any(x["id"] == p["id"] for x in people) for n in p.get("payroll", [])}
    rows = json.loads(PAYROLL.read_text())["records"]
    ever = {}
    for r in rows:
        ever.setdefault(r["n"], set()).add(f"{r['t']} | {r['d']}")
    out: dict[str, dict] = {}
    for y in sorted({r["y"] for r in rows}):
        one = {"paid": 0, "here": 0, "program": 0, "boards": 0, "other": 0}
        for n in {r["n"] for r in rows if r["y"] == y}:
            what = " ".join(sorted(ever[n]))
            one["paid"] += 1
            one["here" if n in here else "program" if REC.search(what) or STUDENT.search(what) else "boards" if SEAT.search(what) else "other"] += 1
        out[str(y)] = one
    return out


def build() -> dict:
    record = jr.record()
    titles: dict[str, int] = {}
    docs: dict[str, int] = {}
    payroll = {"hired": hire_dates(), "contract": by_contract(), "titles": {(r["n"], r["y"]): r["t"] for r in json.loads(PAYROLL.read_text())["records"]}}
    people = [p for one in sorted(record["people"], key=lambda p: p["name"]) if (p := Person(one, titles, docs, payroll).build())]
    years = sorted(map(int, record["lists"]))
    moves = [{**j, "y": int(j["s"][:4])} for p in people for i, j in enumerate(p["j"]) if is_move(list(titles), i, j)]
    count = lambda rows, **is_: sum(all(r.get(k) == v for k, v in is_.items()) for r in rows)
    return {
        "title": "Titles and promotions of Town staff since 2009",
        "source": f"Riverhead Town Board: January salary lists, {years[0]} to {years[-1]}, and the resolutions in between",
        "note": (
            "Each person who has worked for the Town since January 2009, with every job on record, except the recreation program's staff, student interns and people who only sat on an appointed board. "
            "'j' is the jobs in order: 't' the title (its place in 'titles'), 's' the day it began, 'k' the kind of change (see 'kinds'), 'r' the resolution, 'd' its document and 'g' the page, 'p' the pay with "
            "it ('n' if that is the next January list's), 'w' the pay before, 'down' a move to a lower-paid one, 'ft' a move from part-time, call-in or hourly work to a full-time salary, 'e' the last day the vote gives and 'lim' the longest it "
            "allows, 'z' the same seasonal or temporary job given again, and 'to' the year it ended (0 if still held, none if the record doesn't say). 'u' is 'h' for hourly pay. "
            "'y' is each year's pay: 'p' the rate, 'e' what the salary comes to for the days worked by December 31 ('a' if the pay of a new job is taken from the next January list, 'm' if a police officer moved up a pay step on a day the lists don't give, so it came to more), 'f' and 't' the first and last day where it wasn't the whole year, 'o' where the person was gone by the next list with no "
            "leaving date on record, 'g' everything the Town paid, 'q' where that came after the person had left, and 'c' the title payroll has for a year with no job on record. 'q' is the retirements, resignations and transfers the Board accepted, 'r' the votes that changed the pay alone, 'x' second posts, 'a' other names, 'k' the name in payroll, 'h' the "
            "hire date there and 'c' the years payroll has them under an individual contract. 'b' on a job is what the January lists call it, where that differs. 'late' is the lists that print someone who had left."
        ),
        "first": FIRST,
        "last": years[-1],
        "read": {**{k: v for k, v in record["read"].items() if k != "about"}, "failed": len(record["failed"])},
        "link": record["link"],
        "kinds": KINDS,
        "covered": covered(people),
        "years": {str(y): {"moves": len(rows := [m for m in moves if m["y"] == y]), "promoted": count(rows, k="promoted"), "appointed": count(rows, k="appointed") + count(rows, k="elected") + count(rows, k="transferred"),
                           "retitled": count(rows, k="retitled"), "back": count(rows, k="back"), "list": count(rows, k="list"), "down": count(rows, down=1), "fulltime": count(rows, ft=1)} for y in years},
        "docs": [[record["documents"][d]["event"], record["documents"][d]["meeting"], record["documents"][d]["title"]] for d in docs],
        "titles": list(titles),
        "people": people,
    }


def as_text(doc: dict) -> str:
    """One person to a line, so a change in the record shows as one line."""
    head = {k: v for k, v in doc.items() if k != "people"}
    rows = ",\n".join("  " + json.dumps(p, ensure_ascii=False, separators=(",", ":")) for p in doc["people"])
    return json.dumps(head, ensure_ascii=False, separators=(",", ":"))[:-1] + ',\n"people":[\n' + rows + "\n]}\n"


def main() -> None:
    doc = build()
    OUT.write_text(as_text(doc), encoding="utf-8")
    moves = [j for p in doc["people"] for i, j in enumerate(p["j"]) if is_move(doc["titles"], i, j)]
    print(f"wrote {OUT.relative_to(ROOT)}: {len(doc['people'])} people, {len(doc['titles'])} titles, {len(moves)} changes of job, "
          f"{sum(len(p.get('r', [])) for p in doc['people'])} raises voted one at a time, {sum(len(p.get('q', [])) for p in doc['people'])} leaving dates; {OUT.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
