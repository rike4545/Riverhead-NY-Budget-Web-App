"""Who held which job at the Town, and when, from the Town Board's own records since 2009.

Two files hold the records, both read from the agenda packets and minutes on CivicClerk:

- etl/data/salary/january-lists.csv: every line of the salary lists the Board adopts each January, 2009 to 2026;
- etl/data/salary/job-changes.json: every vote in between that gave someone a job, changed their pay or accepted that they were
  leaving, with the resolution's words, document and page. Its "behind" list names the lists that still print a job the Board had
  already changed. Its "failed" list names votes that were tabled, withdrawn, voted down or rescinded: nothing may rest on one.

A list says who held a job on one day. Someone can start a year in one job and be promoted, retitled or returned to an earlier job
later in it, so a year's jobs are its list plus the votes that took effect that year. Others are hired and gone between two lists, or
work a season at a time and are never on one. in_year() puts a year together, and payroll_titles.py uses it for the titles on
/payroll/. spells() follows one person day by day. build_job_history.py makes the page.

To add a year: append its list's lines and its votes. etl/test_job_records.py checks both files.
"""
from __future__ import annotations

import csv
import json
import re
from collections import defaultdict
from datetime import date, timedelta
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
    """year -> someone's main line on each January list that has them on staff.

    A list with only a board seat, a stipend or a small post kept after leaving (a Sub-Registrar's $300) is not a year on staff.
    """
    return {y: main_line(lines) for y, lines in sorted(by_person().get(person, {}).items())
            if any(r["group"] != "Boards" and r["per"] != "stipend" and not (SECOND.search(r["title"]) and r["amount"] < 1000 and r["per"] == "year") for r in lines)}


def on_record(person: str) -> bool:
    """Whether /job-history/ has someone: on staff on a January list, or given a job by a vote."""
    return bool(on_staff(person)) or any(c.get("resolution") and not c.get("second") for c in changes_by_person().get(person, []))


@lru_cache(maxsize=1)
def leavings() -> dict[str, list[dict]]:
    """person -> each retirement, resignation or transfer to another employer the Board accepted, in order.

    A job that ended any other way is not here, and nothing says so: the record simply stops.
    """
    out = defaultdict(list)
    for x in record()["left"]:
        out[x["person"]].append(x)
    return {p: sorted(xs, key=lambda x: x["effective"]) for p, xs in out.items()}


def still_listed(person: str) -> set[int]:
    """The January lists that print someone who had left before the year began and has no vote bringing them back."""
    return {y for x in leavings().get(person, []) for y in x.get("listed", [])}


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
    for person in {**by_person(), **changes_by_person()}:
        years = by_person().get(person, {})
        lines = years.get(year)
        votes = [c for c in changes_by_person().get(person, []) if c.get("resolution") and starts(c)[:4] == str(year)]
        if not lines and not votes:
            # Given a job after one list and on the next, or gone before it: the job was held in the year between, though neither shows it.
            before = [c for c in changes_by_person().get(person, []) if c.get("resolution") and not c.get("second") and starts(c) < f"{year}-01-01"]
            last_list = max((y for y in years if y < year), default=0)
            stayed = any(y > year for y in years) or any(x["effective"][:4] == str(year) for x in leavings().get(person, []))
            if before and starts(before[-1])[:4] >= str(max(last_list, year - 1)) and stayed and before[-1].get("ends", "9999") >= f"{year}-01-01":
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


@lru_cache(maxsize=None)
def spells(person: str, since: str = "") -> tuple[dict, ...]:
    """Someone's days at work, in stretches with one job and one rate of pay: {start, end, title, rate, open}.

    It starts from a January list and follows every vote after it. rate is (amount, "y" or "h"), or None where the record doesn't say:
    a vote that names only a step of the pay scale, or a new job with no figure in its resolution, leaves the pay unknown until the next
    vote or list that gives one. A stretch ends when the next begins, on the last day a vote gives for a seasonal or temporary job, or on
    the day the Board accepted that the person was leaving. "open" marks the last stretch of someone who isn't on the next January list
    and has no leaving date on record: it runs to December 31, though they may have left sooner. Nothing before `since` counts.
    """
    lists = record()["lists"]
    last = max(map(int, lists))
    mine = [y for y in on_staff(person) if y not in still_listed(person)]  # not a list with only a board seat, after the job
    events = [(f"{y}-01-01", 0, y) for y in mine]
    events += [(starts(c), 1, c) for c in changes_by_person().get(person, []) if c.get("resolution") and not c.get("second")]
    events += [(v["effective"], 2, v) for v in pay_votes().get(person, [])]
    events += [(x["effective"], 3, x) for x in leavings().get(person, [])]
    out: list[dict] = []
    rate, title, until, working = None, None, None, False
    day_before = lambda d: (date.fromisoformat(d) - timedelta(days=1)).isoformat()

    def close(end: str) -> None:
        if out and out[-1]["end"] is None:
            out[-1]["end"] = max(min(end, until) if until else end, out[-1]["start"])

    def last_seen(before: int) -> int:
        """The last year before this one that has the person at work: a January list, or for call-in work, which the lists mostly leave out, a year of wages."""
        begun = int(out[-1]["start"][:4])
        years = [y for y in mine if y < before] + [y for y in wages(person) if begun <= y < before and "Call-In" in (out[-1]["title"] or "")]
        return max([begun, *years])

    for start, kind, e in sorted((e for e in events if since <= e[0]), key=lambda e: e[:2]):  # a list, then a new job, then a vote on its pay
        if kind == 3:
            if working:
                close(start)
            working, until, title, rate = False, None, None, None
            continue
        if kind == 2 and (not working or until and until < start):
            continue  # a raise for a season with no vote of its own on file
        # A list or a job after an empty January: the stretch before ran out in the year it was last on record.
        if working and not until and kind < 2 and out[-1]["end"] is None:
            seen = last_seen(int(start[:4]))
            if int(start[:4]) > seen + 1:
                close(f"{seen}-12-31")
                out[-1]["open"] = True
                title, rate = None, None
        elif out and until and until < day_before(start) and kind < 2:
            title, rate = None, None
        close(day_before(start) if start > (out[-1]["start"] if out else "") else start)
        if kind == 0:  # its pay is current even where it still prints an old job (behind())
            line = main_line(by_person()[person][e])
            late = behind().get((person, e))
            if not (until and title and until >= start):
                until = None
            rate, title = (line["amount"], "h" if line["per"] == "hour" else "y"), late["held"] if late else line["title"]
        elif kind == 2 and e.get("undated"):
            rate = None  # the new pay is known and the day it began isn't
        elif "pay" in e:
            rate = (e["pay"], "y")
        elif "hourly" in e:
            rate = (e["hourly"], "h")
        elif "percent" in e or "plus" in e:
            rate = (round(rate[0] * (1 + e.get("percent", 0) / 100) + e.get("plus", 0), 2), "y") if rate and rate[1] == "y" else None
        elif kind == 2 and start in (f"{y}-01-01" for y in mine) and e["voted"] < lists[start[:4]]["date"]:
            pass  # the list adopted after the vote has the new pay
        elif kind == 2 or e["to"] != title:
            rate = None
        if kind == 1:
            title, until = e["to"], e.get("ends")
        working = True
        if out and out[-1]["start"] == start and out[-1]["end"] == start:
            out.pop()  # two things took effect the same day: the last one stands
        out.append({"start": start, "end": None, "title": title, "rate": rate, "open": False})
    if out and out[-1]["end"] is None:
        year = last_seen(9999)
        out[-1]["open"] = not until and year < last
        close(f"{year}-12-31")
    return tuple(out)


@lru_cache(maxsize=1)
def _paid() -> dict[str, dict[int, list[float]]]:
    """person -> year -> [regular pay, everything the Town paid], from its Gross Earnings reports (etl/data/payroll)."""
    who, out = payroll_names(), defaultdict(dict)
    for path in sorted((ROOT / "etl/data/payroll").glob("gross-earnings-20*.csv")):
        with path.open(encoding="utf-8", newline="") as f:
            for r in csv.DictReader(f):
                if r["name"] in who:
                    one = out[who[r["name"]]].setdefault(int(r["year"]), [0.0, 0.0])
                    one[0] += float(r["regular"] or 0)
                    one[1] += float(r["gross"] or 0)
    return dict(out)


def paid(person: str) -> dict[int, float]:
    """year -> everything the Town paid someone, 2018 to 2025."""
    return {y: round(g, 2) for y, (_, g) in sorted(_paid().get(person, {}).items()) if g}


def wages(person: str) -> list[int]:
    """The years someone earned regular pay, 2018 to 2025."""
    return [y for y, (r, _) in sorted(_paid().get(person, {}).items()) if r > 0]


def rate_on(person: str, day: str, since: str = "") -> tuple[float, str] | None:
    """The pay the Board had set for someone on a day, and whether it is by the year ("y") or the hour ("h"). None where the record doesn't say, or the person had left."""
    for one in reversed(spells(person, since)):
        if one["start"] <= day:
            return one["rate"] if day <= one["end"] else None
    return None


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


def capitals(name: str, person: str | None) -> str:
    """The surname as the person's record has it, where only its capitals differ: the lists print McDermott as "Mcdermott"."""
    last, comma, rest = name.partition(",")
    known = next((p["name"].partition(",")[0] for p in record()["people"] if p["id"] == person), last)
    return f"{known if known.lower() == last.lower() else last}{comma}{rest}"


def payroll_names() -> dict[str, str]:
    """The payroll export's name for someone -> the person."""
    return {n: p["id"] for p in record()["people"] for n in p.get("payroll", [])}
