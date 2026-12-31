"""Who held which job at the Town, and when, from the Town Board's own records since 2009.

Two files hold the records, both read from the agenda packets and minutes on CivicClerk:

- etl/data/salary/january-lists.csv: every line of the salary lists the Board adopts each January, 2009 to 2026;
- etl/data/salary/job-changes.json: every vote in between that gave one of those people a job or changed their pay, with the
  resolution's words, document and page. Its "behind" list names the lists that still print a job the Board had already changed.

A list says who held a job on one day. Someone can start a year in one job and be promoted, retitled or returned to an earlier job
later in it, so a year's jobs are its list plus the votes that took effect that year. in_year() puts them together, and
payroll_titles.py uses it for the titles on /payroll/. build_job_history.py makes the page.

To add a year: append its list's lines and its votes. etl/test_job_records.py checks both files.
"""
from __future__ import annotations

import csv
import json
import re
from collections import defaultdict
from datetime import date
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LISTS = ROOT / "etl/data/salary/january-lists.csv"
CHANGES = ROOT / "etl/data/salary/job-changes.json"

# Posts held along with a main job. When someone has one of these and another line on the list, the other line is the job.
SECOND = re.compile(r"Stipend|Deputy Registrar|Sub-Registrar|Registrar of Vital|Bingo Inspector|Emergency Services Coord|Deputy Tax Receiver$|Deputy Building Inspector|Calverton Sewer Super|Manager, Municipal Garage")


@lru_cache(maxsize=1)
def rows() -> tuple[dict, ...]:
    with LISTS.open(encoding="utf-8", newline="") as f:
        out = [{**r, "year": int(r["year"]), "amount": float(r["pay"])} for r in csv.DictReader(f)]
    return tuple(out)


@lru_cache(maxsize=1)
def record() -> dict:
    return json.loads(CHANGES.read_text(encoding="utf-8"))


@lru_cache(maxsize=1)
def by_person() -> dict[str, dict[int, list[dict]]]:
    out: dict[str, dict[int, list[dict]]] = defaultdict(lambda: defaultdict(list))
    for r in rows():
        out[r["person"]][r["year"]].append(r)
    return {p: dict(y) for p, y in out.items()}


def main_line(lines: list[dict]) -> dict:
    """The main job among someone's lines on one list: the best-paid yearly salary that is not a second post, a stipend or a board seat."""
    jobs = [r for r in lines if r["group"] != "Boards" and r["per"] != "stipend"] or [r for r in lines if r["per"] != "stipend"] or lines
    first = [r for r in jobs if not SECOND.search(r["title"]) and not r["since"]] or [r for r in jobs if not r["since"]] or jobs
    yearly = [r for r in first if r["per"] == "year"]
    return max(yearly or first, key=lambda r: r["amount"])


def second_posts(lines: list[dict]) -> list[str]:
    """The other jobs on someone's list lines: a second post such as Registrar, or a hourly worker's other job."""
    main = main_line(lines)
    return list(dict.fromkeys(r["title"] for r in lines if r["per"] != "stipend" and r["title"] != main["title"]))


@lru_cache(maxsize=None)
def on_staff(person: str) -> dict[int, dict]:
    """year -> someone's main line on each January list that has them on staff. /job-history/ has everyone with at least one.

    A list with only a board seat, a stipend or a small post kept after leaving (a Sub-Registrar's $300) is not a year on staff.
    """
    return {y: main_line(lines) for y, lines in sorted(by_person().get(person, {}).items())
            if any(r["group"] != "Boards" and r["per"] != "stipend" and not (SECOND.search(r["title"]) and r["amount"] < 1000 and r["per"] == "year") for r in lines)}


def starts(change: dict) -> str:
    """The day a change took effect; the day of the vote where the resolution gives no other."""
    return change.get("effective") or change.get("voted") or f"{change['list']}-01-01"


@lru_cache(maxsize=1)
def behind() -> dict[tuple[str, int], dict]:
    return {(b["person"], b["year"]): b for b in record()["behind"]}


@lru_cache(maxsize=1)
def changes_by_person() -> dict[str, list[dict]]:
    out = defaultdict(list)
    for c in record()["changes"]:
        out[c["person"]].append(c)
    return {p: sorted(cs, key=starts) for p, cs in out.items()}


def in_year(year: int) -> dict[str, dict]:
    """person -> the jobs held in the year, in order: {titles, since, second, resolutions, january, changed}.

    titles: the January list's job (or the one the Board had already given, where the list is behind), then each job a vote gave
    later in the year. since: the day each began, January 1 for the first. second: posts held along with the main job.
    resolutions: the votes behind any title that is not simply the list's. january: whether the person is on the year's list.
    changed: whether a vote changed the job after January 1.
    """
    out: dict[str, dict] = {}
    for person, years in by_person().items():
        lines = years.get(year)
        votes = [c for c in changes_by_person().get(person, []) if c.get("resolution") and starts(c)[:4] == str(year)]
        if not lines and not votes:
            # Given a job after one list and on the next: the job was held in the year between, though neither shows it.
            before = [c for c in changes_by_person().get(person, []) if c.get("resolution") and not c.get("second") and starts(c) < f"{year}-01-01"]
            last_list = max((y for y in years if y < year), default=0)
            if before and starts(before[-1])[:4] >= str(max(last_list, year - 1)) and any(y > year for y in years):
                out[person] = {"titles": [before[-1]["to"]], "since": [f"{year}-01-01"], "second": [], "resolutions": [before[-1]["resolution"]], "january": False, "changed": False}
            continue
        one = {"titles": [], "since": [], "second": [], "resolutions": [], "january": bool(lines), "changed": False}
        if lines:
            late = behind().get((person, year))
            hourly = all(r["per"] == "hour" for r in lines)
            if late:
                one["titles"].append(late["held"])
                one["resolutions"].append(late["resolution"])
            elif hourly:
                one["titles"] += list(dict.fromkeys(r["title"] for r in lines))
            else:
                one["titles"].append(main_line(lines)["title"])
            one["since"] = [f"{year}-01-01"] * len(one["titles"])
            if not hourly:
                one["second"] = [t for t in second_posts(lines) if t not in one["titles"]]
        for c in votes:
            if c.get("second"):
                if c["to"] not in one["second"]:
                    one["second"].append(c["to"])
                    one["resolutions"].append(c["resolution"])
                continue
            if c["to"] in one["titles"]:
                continue
            one["titles"].append(c["to"])
            one["since"].append(starts(c))
            one["resolutions"].append(c["resolution"])
            one["changed"] = one["changed"] or bool(lines)
        if one["titles"] or one["second"]:
            one["resolutions"] = list(dict.fromkeys(one["resolutions"]))
            out[person] = one
    return out


@lru_cache(maxsize=None)
def ever(person: str) -> frozenset[str]:
    """Every job the lists and the votes give someone, in any year."""
    listed = {r["title"] for lines in by_person().get(person, {}).values() for r in lines}
    return frozenset(listed | {c["to"] for c in changes_by_person().get(person, [])})


def longest(one: dict, year: int) -> str:
    """The job held for most of the year, for counts that take one job a person."""
    ends = one["since"][1:] + [f"{year}-12-31"]
    days = [(date.fromisoformat(b) - date.fromisoformat(a)).days for a, b in zip(one["since"], ends)]
    return one["titles"][max(range(len(days)), key=lambda i: days[i])]


def job_on(person: str, day: str) -> str | None:
    """The main job someone held on a day: the last January list's, or the one a vote since has given."""
    years = by_person().get(person, {})
    year = max((y for y in years if f"{y}-01-01" <= day), default=None)
    late = behind().get((person, year))
    title = late["held"] if late else main_line(years[year])["title"] if year else None
    for c in changes_by_person().get(person, []):
        if c.get("resolution") and not c.get("second") and (f"{year}-01-01" if year else "") <= starts(c) <= day:
            title = c["to"]
    return title


def rate_on(person: str, day: str, since: str = "") -> tuple[float, str] | None:
    """The pay the Board had set for someone on a day, and whether it is by the year ("y") or the hour ("h"). None where the record doesn't say.

    It starts from a January list and follows every vote after it. A vote that names only a step of the pay scale, or a new job with
    no figure in its resolution, leaves the pay unknown until the next vote or list that gives one. Nothing before `since` counts.
    """
    events = [(f"{y}-01-01", 0, y) for y in by_person().get(person, {})]
    events += [(starts(c), 1, c) for c in changes_by_person().get(person, []) if c.get("resolution") and not c.get("second")]
    events += [(v["effective"], 2, v) for v in pay_votes().get(person, [])]
    rate, title = None, None
    for start, kind, e in sorted((e for e in events if since <= e[0] <= day), key=lambda e: e[:2]):  # a list, then a new job, then a vote on its pay
        if kind == 0:  # its pay is current even where it still prints an old job (behind())
            line = main_line(by_person()[person][e])
            rate, title = (line["amount"], "h" if line["per"] == "hour" else "y"), line["title"]
        elif "pay" in e:
            rate = (e["pay"], "y")
        elif "hourly" in e:
            rate = (e["hourly"], "h")
        elif "percent" in e or "plus" in e:
            rate = (round(rate[0] * (1 + e.get("percent", 0) / 100) + e.get("plus", 0), 2), "y") if rate and rate[1] == "y" else None
        elif kind == 2 or e["to"] != title:
            rate = None
        if kind == 1:
            title = e["to"]
    return rate


def pay_on(person: str, day: str) -> float | None:
    """The yearly pay the Board had set for someone on a day, or None where the record doesn't say or the pay was by the hour."""
    rate = rate_on(person, day)
    return rate[0] if rate and rate[1] == "y" else None


@lru_cache(maxsize=1)
def pay_votes() -> dict[str, list[dict]]:
    out = defaultdict(list)
    for v in record()["pay"]:
        out[v["person"]].append(v)
    # A vote that puts a list's figure right comes before a raise "in addition to" the list, though the Board took it up later.
    return {p: sorted(vs, key=lambda v: (v["effective"], "corrects" not in v, v["voted"])) for p, vs in out.items()}


def payroll_names() -> dict[str, str]:
    """The payroll export's name for someone -> the person."""
    return {n: p["id"] for p in record()["people"] for n in p.get("payroll", [])}
