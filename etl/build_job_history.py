#!/usr/bin/env python3
"""Every title and promotion since 2009, person by person, for /job-history/ and the apps.

Writes web/public/data/payroll/job-history.json from the Board's January salary lists and the votes between them
(job_records.py). For each person who has been on a list it gives the jobs in order, each with the day it began, the
resolution behind it, the document and page, and the pay before and after; then the pay on every January list, and the votes
that changed the pay alone.

A move is called what its resolution calls it. "down" marks one from a yearly salary to a lower one, worked out from the pay
before and after and nothing else: no resolution since 2009 says it demotes anyone, and none is read as saying why.

People who have only ever sat on an appointed board (Planning, Zoning and the like) are left out. So are workers who never
reached a January list: summer and call-in staff, and anyone hired since the last one.
"""
from __future__ import annotations

import json
import re
from datetime import date, timedelta
from pathlib import Path

import job_records as jr

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/public/data/payroll/job-history.json"
PAYROLL = ROOT / "web/public/data/payroll/records.json"
FIRST = min(map(int, jr.record()["lists"]))

# What the page calls each kind of change. "how" in job-changes.json is the resolution's own verb.
KINDS = {
    "here": "already in the job on the first list the site has, January 2009",
    "first": "first job with the Town on record, by a vote",
    "listed": "first seen on a January list, with no vote found",
    "again": "came back to work for the Town after time off its lists, by a vote",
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


def rate(row: dict) -> tuple[float, str]:
    return row["amount"], "h" if row["per"] == "hour" else "y"


def pay_at(change: dict) -> tuple[float, str] | None:
    """The pay a resolution gives with a job, and whether it is by the year or the hour."""
    return (change["pay"], "y") if "pay" in change else (change["hourly"], "h") if "hourly" in change else None


HOURS = re.compile(r"\b(Part-Time|Call-In|Seasonal|Temporary)\b ?")
# One post under two names with no word in common.
ALIASES = {("Town Board Coordinator", "Legislative Secretary"), ("Temporary Town Board Coordinator", "Temporary Legislative Secretary"), ("Deputy Financial Administrator", "Principal Accountant")}


def same_job(voted: str, listed: str) -> bool:
    """Whether a list's title is another name for the job a resolution gave, and worth saying: not just "Part-Time" left off."""
    a, b = (HOURS.sub("", t).strip() for t in (voted, listed))
    return a != b and ((voted, listed) in ALIASES or bool(set(re.findall(r"[A-Za-z]{4,}", a)) & set(re.findall(r"[A-Za-z]{4,}", b))))


class Person:
    def __init__(self, record: dict, titles: dict[str, int], docs: dict[str, int], hired: dict[str, str]):
        self.id = record["id"]
        self.record = record
        self.titles, self.docs, self.hired = titles, docs, hired
        self.lists = {y: lines for y, lines in sorted(jr.by_person().get(self.id, {}).items())}
        self.staff = jr.on_staff(self.id)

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
        later = [c for c in jr.changes_by_person().get(self.id, []) if not c.get("second") and jr.starts(c) > start]
        for y, r in self.staff.items():
            if f"{y}-01-01" >= start and not self.lagging(y) and not any(jr.starts(c) <= f"{y}-01-01" for c in later):
                return rate(r), True
        return None

    def source(self, vote: dict) -> dict:
        """A vote's resolution, document and page."""
        doc = jr.record()["documents"][vote["doc"]]
        return {"r": vote["resolution"], "d": self.docs.setdefault(vote["doc"], len(self.docs)), "g": vote["page"]} if doc else {}

    def jobs(self) -> list[dict]:
        out = []
        changes = [c for c in jr.changes_by_person().get(self.id, []) if not c.get("second")]
        year = min(self.staff, default=None)
        night = jr.record()["lists"][str(year)]["date"] if year else None
        hired_by_vote = bool(changes) and changes[0].get("resolution") and (year is None or jr.starts(changes[0]) <= night)
        if year and not hired_by_vote:
            row = self.staff[year]
            late = jr.behind().get((self.id, year))
            title = late["held"] if late else row["title"]
            pay, unit = rate(row)
            kind = "here" if year == FIRST else "elected" if title in ELECTED else "listed"
            since = f"{year}-01-01"
            out.append({"t": self.title(title), "s": f"{year}-01-01", "k": kind, "p": pay, **({"u": "h"} if unit == "h" else {})})
        for c in changes:
            back = bool(out) and c.get("from") is None and c["how"] != "elected"
            job = {"t": self.title(c["to"]), "s": jr.starts(c), "k": VERBS[c["how"]] if out and not back else "elected" if c["how"] == "elected" else "again" if out else "first"}
            if c.get("undated"):
                job["about"] = 1  # the resolution gives no day, so this is the day of the vote
            if c.get("resolution"):
                job.update(self.source(c))
                if "corrected" in c:
                    job["fix"] = self.source(c["corrected"])
            now = self.after(c)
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
                    if unit == "y" and pay < was[0] - 1 and "Part-Time" not in c["to"] and c["how"] != "elected":
                        job["down"] = 1
            if job["k"] in STARTS:
                since = job["s"]
            out.append(job)
        self.as_listed(out)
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

    def second_posts(self, jobs: list[dict]) -> list[dict]:
        """Jobs held along with the main one: by a vote, or on a January list beside it."""
        names = list(self.titles)
        plain = lambda t: HOURS.sub("", t).strip()
        out = [{"t": self.title(c["to"]), "s": jr.starts(c), **self.source(c)} for c in jr.changes_by_person().get(self.id, []) if c.get("second")]
        known = {plain(list(self.titles)[p["t"]]) for p in out} | {plain(names[t]) for j in jobs for t in [j["t"], *j.get("b", [])]}
        for y, lines in self.lists.items():
            for r in lines if y in self.staff and not self.lagging(y) else []:
                if r["per"] != "stipend" and plain(r["title"]) not in known and not any(same_job(names[j["t"]], r["title"]) for j in jobs):
                    known.add(plain(r["title"]))
                    out.append({"t": self.title(r["title"]), "s": f"{y}-01-01"})
        return sorted(out, key=lambda x: x["s"])

    def raises(self) -> list[dict]:
        """Votes that changed the pay and not the job."""
        moved = {jr.starts(c) for c in jr.changes_by_person().get(self.id, []) if not c.get("second")}
        out = []
        for v in jr.pay_votes().get(self.id, []):
            if v["effective"] in moved:
                continue  # its pay is on the new job already
            one = {"s": v["effective"], **self.source(v)}
            if "hourly" in v:
                one.update({"p": v["hourly"], "u": "h"})
            elif pay := jr.pay_on(self.id, v["effective"]):
                one["p"] = pay
            if "step" in v:
                one["step"] = v["step"]
            out.append(one)
        return out

    def build(self) -> dict | None:
        if not self.staff:
            return None
        names = [s if "," in s else f"{s}, {self.record['name'].split(', ', 1)[-1]}" for s in self.record.get("also", [])]
        names += [n for n in self.record.get("payroll", []) if n.lower() != self.record["name"].lower()]
        jobs = self.jobs()
        out = {"id": self.id, "n": self.record["name"], "j": jobs,
               "l": [[y, self.title(r["title"]), r["amount"], *(["h"] if r["per"] == "hour" else [])] for y, r in self.staff.items()]}
        if names:
            out["a"] = list(dict.fromkeys(names))
        if self.record.get("payroll"):
            out["k"] = self.record["payroll"][0]
        if self.id in self.hired:
            out["h"] = self.hired[self.id]
        if posts := self.second_posts(jobs):
            out["x"] = posts
        if raises := self.raises():
            out["r"] = raises
        return out


def build() -> dict:
    record = jr.record()
    titles: dict[str, int] = {}
    docs: dict[str, int] = {}
    hired = hire_dates()
    people = [p for one in sorted(record["people"], key=lambda p: p["name"]) if (p := Person(one, titles, docs, hired).build())]
    years = sorted(map(int, record["lists"]))
    moves = [{**j, "y": int(j["s"][:4])} for p in people for i, j in enumerate(p["j"]) if i and j["k"] not in STARTS]
    count = lambda rows, **is_: sum(all(r.get(k) == v for k, v in is_.items()) for r in rows)
    return {
        "title": "Titles and promotions of Town staff since 2009",
        "source": "Riverhead Town Board: January salary lists, 2009 to 2026, and the resolutions in between",
        "note": (
            "Each person on a January salary list since 2009, with every job on record. 'j' is the jobs in order: 't' the title (its place in "
            "'titles'), 's' the day it began, 'k' the kind of change (see 'kinds'), 'r' the resolution, 'd' its document and 'g' the page, 'p' the pay with "
            "it ('n' if that is the next January list's), 'w' the pay before, and 'down' a move to a lower-paid one. 'u' is 'h' for hourly pay. 'l' is the "
            "pay on each January list, 'r' the votes that changed the pay alone, 'x' second posts, 'a' other names, 'k' the name in payroll and 'h' the hire date there. "
            "'b' on a job is what the January lists call it, where that differs."
        ),
        "first": FIRST,
        "last": years[-1],
        "read": {k: v for k, v in record["read"].items() if k != "about"},
        "link": record["link"],
        "kinds": KINDS,
        "years": {str(y): {"moves": len(rows := [m for m in moves if m["y"] == y]), "promoted": count(rows, k="promoted"), "appointed": count(rows, k="appointed") + count(rows, k="elected") + count(rows, k="transferred"),
                           "retitled": count(rows, k="retitled"), "back": count(rows, k="back"), "list": count(rows, k="list"), "down": count(rows, down=1)} for y in years},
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
    moves = [j for p in doc["people"] for i, j in enumerate(p["j"]) if i and j["k"] not in STARTS]
    print(f"wrote {OUT.relative_to(ROOT)}: {len(doc['people'])} people, {len(doc['titles'])} titles, {len(moves)} changes of job, "
          f"{sum(len(p.get('r', [])) for p in doc['people'])} raises voted one at a time; {OUT.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
