"""The rows of the January salary lists that the two list parsers miss or misread, put right from the checked copy of the lists.

parse_salary_schedule.py (2018 to 2025) and parse_salary_2026.py read the lists from the text of the minutes and packets, and
write the salary files the site's pages use. Some rows defeat them:

- the sewer district's table has a column the others don't, the share of each salary charged to the sewer, scavenger waste and
  Calverton districts ("70/25/5"), and since 2025 it prints the names on one page and the titles and pay on the next;
- a line that wraps onto the next one, or a name printed without its comma;
- a few misspelled names, and two budget lines in the 2026 packet that look like people.

january-lists.csv has every line of the same lists, checked against the printed pages (job_records.py). complete() sets a parser's
rows beside it: it adds the rows the parser missed, corrects the names, and drops what is not on a list. A salary that differs from
the checked list, or a row that is on neither of the lists of exceptions here, stops the run, so neither copy can drift unseen.

Hourly and seasonal workers are on the lists too, at a rate and not a salary. They stay out of the salary files.
"""
from __future__ import annotations

import re
from collections import defaultdict

import job_records

# Names the parsers read as the list prints them, and the person's name as the Town's other records have it.
MISPRINTS = {
    "Rebecca, Adams-Korn": "Adams-Korn, Rebecca",
    "Christopher, Tam": "Tam, Christopher",
    "Wignington, James": "Wigington, James",
    "Stasiukiewiczi, Allison": "Stasiukiewicz, Allison",
    "Guerra, Joseph": "Bonilla Guerra, Joseph",
}
# Lines of the January 6, 2026 packet that a parser reads as a person: two $3,000 budget lines with their account codes.
NOT_PEOPLE = {2026: {"Developer, EW3-2130-000-82520-8", "Water, EW3-8-8320-435-000-82520"}}
SUFFIX = re.compile(r"\s+(?:jr|sr|ii|iii|iv)\.?$")


def key(name: str) -> tuple[str, str]:
    """'Seal Jr., John W' -> ('seal', 'john')."""
    last, _, first = re.sub(r"\s+", " ", name).strip().lower().replace("’", "'").partition(",")
    return SUFFIX.sub("", last.strip()), (first.split() or [""])[0]


def complete(year: int, records: list[dict]) -> list[dict]:
    """A parser's rows for a year, with every salaried row of the lists there once. Each gets "person", its key in job_records.py."""
    listed = [r for r in job_records.rows() if r["year"] == year]
    if not listed:
        print(f"  {year}: january-lists.csv has no lists for this year yet, so these rows are unchecked")
        return [{**r, "person": None} for r in records]
    waiting: dict[tuple, list[dict]] = defaultdict(list)
    for r in listed:
        waiting[(key(r["name"]), r["amount"])].append(r)
    out, unknown = [], []
    for rec in records:
        if rec["name"] in NOT_PEOPLE.get(year, ()):
            continue
        name = MISPRINTS.get(rec["name"], rec["name"])
        spots = waiting.get((key(name), rec["annual"])) or waiting.get((key(name), rec.get("hourly")))
        if not spots:
            unknown.append(f"{rec['name']} | {rec['title']} | {rec['annual']}")
            continue
        spot = spots.pop(0)
        out.append(shaped(year, spot, {**rec, "name": job_records.capitals(name, spot["person"])}))
    if unknown:
        raise SystemExit(f"{year}: the parser has rows the checked lists don't:\n  " + "\n  ".join(unknown))
    # A dated second salary on the 2021 list is a raise later in the year, not another job.
    missed = [r for spots in waiting.values() for r in spots if r["per"] != "hour" and not r["since"]]
    for r in missed:
        out.append(shaped(year, r, {"name": r["name"], "grade": r["step"], "title": r["printed"] or role(r), "department": None, "annual": r["amount"], "hourly": None}))
    print(f"  {year}: {len(records)} rows read, {len(missed)} added from the checked lists, {len(records) + len(missed) - len(out)} dropped")
    return out


def role(r: dict) -> str:
    """'Member, Planning Board' -> 'Member': a board's name goes in the department, as the 2026 file has it."""
    return r["title"].split(",")[0] if r["group"] == "Boards" else r["title"]


def shaped(year: int, row: dict, rec: dict) -> dict:
    stipend = row["per"] == "stipend"
    return {
        # Always text, empty where the list gives none: the iPhone app reads these files live, and a null stops it loading the list.
        "name": rec["name"], "grade": rec["grade"], "title": rec["title"], "department": rec["department"] or row["department"] or "",
        "group": row["group"], "resolution": row["resolution"], "annual": rec["annual"], "hourly": None if stipend else rec["hourly"],
        "isStipend": stipend, "person": row["person"],
    }
