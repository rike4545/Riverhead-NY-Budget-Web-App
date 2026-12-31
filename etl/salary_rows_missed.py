"""Salaries on the January lists that the two list parsers can't read.

parse_salary_schedule.py (2018 to 2025) and parse_salary_2026.py write the salary files the site's pages use. They miss three
kinds of row, and /pay-and-inflation/ needs every salary:

- the sewer district. Its table has a column the others don't, the share of each salary charged to the sewer, scavenger waste
  and Calverton districts ("70/25/5"). From 2025 the Town also prints the names on one page and the titles and pay on the next.
- a police officer, now a sergeant, whose line has no comma between surname and first name in any year.
- one line that wraps onto three in the January 2026 packet.

rows(year) reads them from the same records those parsers use. Rows of $20,000 or more only, like the rest of the page.
etl/test_pay_and_inflation.py checks that nothing else that size is missing from the 2019 and 2026 lists.
"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SEWER = "Sewer / Scavenger Waste"
SOURCES = {
    2018: "etl/data/salary/packet-2018-01-03.txt",
    2019: "etl/data/salary/minutes-2019-01-03.txt",
    2020: "etl/data/salary/minutes-2020-01-07.txt",
    2021: "etl/data/salary/minutes-2021-01-05.txt",
    2022: "etl/data/meetings/2022-01-04-minutes.txt",
    2023: "etl/data/meetings/2023-01-04-minutes.txt",
    2024: "etl/data/meetings/2024-01-03-minutes.txt",
    2025: "etl/data/meetings/2025-01-07-minutes.txt",
    2026: "etl/data/salary/agenda-packet-2026.txt",
}
PAGE_END = re.compile(r"Packet Pg\. \d+|Page \d+ of \d+")
SPLIT = r"(?:\d{1,3}/\d{1,3}/\d{1,3}|50/50)"
GRADE = r"\d{1,2}/(?:\d{1,2}A?|P)"
NAME = r"[A-Z][\w'’.]*(?: [\w'’.]+)*, [A-Z][a-z]+"
# "Okula Kevin" is printed without its comma from 2023 on.
PERSON = re.compile(rf"^(?P<name>{NAME}|Okula Kevin)(?:\s+(?P<split>{SPLIT}))?(?:\s+(?P<grade>{GRADE}))?\s*(?P<rest>.*)$")
PAY = re.compile(r"\$?\s*(?P<pay>\d{2,3},\d{3}\.\d{2})\$?\s*$")
MIN_ANNUAL = 20_000


def pay_of(line: str) -> tuple[str, float] | None:
    """'Maintenance Mechanic II $ 56,748.57' -> the words before the amount, and the amount."""
    m = PAY.search(line)
    return (line[:m.start()].strip(" $"), float(m["pay"].replace(",", ""))) if m else None


def two_halves(names: list[str], pays: list[str], where: str) -> list[dict]:
    """A list printed as names on one page and titles and pay on the next, in the same order."""
    if len(names) != len(pays):
        raise SystemExit(f"{where}: {len(names)} names for {len(pays)} titles")
    out = []
    for n, p in zip(names, pays):
        m = PERSON.match(n)
        found = pay_of(p)
        if not m:
            raise SystemExit(f"{where}: can't read the name in “{n}”")
        if found:
            out.append({"name": m["name"].replace("Okula Kevin", "Okula, Kevin"), "grade": m["grade"] or "", "title": found[0], "annual": found[1]})
    return out


def sewer(year: int, text: str) -> list[dict]:
    """The sewer district's table, from its column header to the foot of the page (or of the next one)."""
    start = text.index("RS/SCA/CS") + len("RS/SCA/CS")
    page = PAGE_END.split(text[start:start + 9000])
    lines = [" ".join(x.split()) for x in page[0].split("\n") if x.strip()]
    lines = [x for x in lines if PERSON.match(x)]
    if any(pay_of(x) for x in lines):
        rows = []
        for x in lines:
            m, found = PERSON.match(x), pay_of(x)
            if found:
                title = PERSON.match(found[0])["rest"].strip() if PERSON.match(found[0]) else ""
                rows.append({"name": m["name"].replace("Okula Kevin", "Okula, Kevin"), "grade": m["grade"] or "", "title": title, "annual": found[1]})
    else:
        after = re.split(r"TITLE\s+ANNUAL SALARY(?:\s+HOURLY)?", text[start:start + 9000], maxsplit=1)[1]
        titles = [" ".join(x.split()) for x in PAGE_END.split(after)[0].split("\n")]
        titles = [x for x in titles if re.search(r"\d\.\d{2,4}\$?$|^P/T Clerk$", x)]
        rows = two_halves(lines, titles, f"sewer list, {year}")
    return rows


def rows(year: int) -> list[dict]:
    """Every salary the parsers miss in the year, in the shape of their records."""
    text = (ROOT / SOURCES[year]).read_text(errors="ignore")
    out = []
    if year != 2018:  # 2018 is typed in another way, and only its pay steps are used
        merged: dict[str, dict] = {}
        for r in sewer(year, text):
            if r["annual"] < MIN_ANNUAL:
                continue
            # In 2019 the superintendent's pay is in two parts, the second for the Calverton sewer. One salary since.
            if r["name"] in merged and not r["grade"]:
                merged[r["name"]]["annual"] = round(merged[r["name"]]["annual"] + r["annual"], 2)
            else:
                merged[r["name"]] = r
        out += [{**r, "group": SEWER, "isStipend": False} for r in merged.values()]
    for m in re.finditer(r"(?m)^\s*Tam Christopher\s+(Police Officer|Sergeant)\s+\$?\s*([\d,]+\.\d{2})", text):
        if year != 2026:  # the 2026 parser has this row, as "Christopher, Tam"
            out.append({"name": "Tam, Christopher", "grade": "", "title": m[1], "annual": float(m[2].replace(",", "")), "group": "Police", "isStipend": False})
    if year == 2026:
        m = re.search(r"West, John\s*\n\s*(Network and Systems Specialist II;)\s*\n\s*(Acting Deputy) ([\d,]+\.\d{2})", text)
        out.append({"name": "West, John", "grade": "", "title": f"{m[1]} {m[2]}", "annual": float(m[3].replace(",", "")), "group": "General Fund", "isStipend": False})
    return out
