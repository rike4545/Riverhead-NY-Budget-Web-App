"""The Town's pay scales, step by step, and the hours in a year of work.

Civilian staff are on one of four schedules in the CSEA contract for 2026 to 2029: 61 groups of 33 steps. The contract prints
every one for all four years (agenda packet of December 16, 2025, pages 94 to 117, scanned tables), and
etl/data/salary/csea-scale-2026-2029.json keeps them. The January lists give a group and step ("9/14A") but not the schedule.
The pay settles that: find() returns the one schedule that pays that amount at that group and step.

HOURS. The contract has two work weeks, 35 hours and 40 hours (articles 3 and 4), and the Town counts 261 work days a year:
1,827 hours or 2,088. The Water District's January 2026 list is the one that prints both yearly and hourly pay, and 15 of its
16 hourly rates are the yearly pay over one of those. (The sixteenth, a maintenance mechanic's, is over 1,827 hours, though
payroll and everyone else in the title are on 40.) Payroll gives each person's own week in its pay class: "CSEA 7-35" is seven
hours a day and 35 a week, "Highway CSEA 8-40" eight and 40, "Contractual 7" a manager on seven-hour days.
"""
from __future__ import annotations

import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RECORD = ROOT / "etl/data/salary/csea-scale-2026-2029.json"
PAYROLL = ROOT / "etl/data/payroll"
SCALE = json.loads(RECORD.read_text())
SCHEDULES = {s["id"]: {**s, "groups": {g["group"]: g for g in s["groups"]}} for s in SCALE["schedules"]}

HOURS = {35: 261 * 7, 40: 261 * 8}
# Each year's schedule is the one before, raised by the percentage and then the flat amount (contract, article 15).
TERMS = {2027: (2.5, 1000), 2028: (3, 500), 2029: (3.5, 0)}
STEPS = ["P", "3A"] + [f"{n}{half}" for n in range(4, 20) for half in ("", "A")][:-1]
GRADE = re.compile(r"^([A-D]|\d{1,2})/(P|\d{1,2}A?)$")
CENTS = 0.05


def rate(schedule: str, group: str, step: str, year: int = 2026) -> float | None:
    """What a step pays in a year, to within a few cents of the printed table."""
    g = SCHEDULES[schedule]["groups"].get(group)
    if g is None or step not in STEPS:
        return None
    at = STEPS.index(step)
    pay = g["from11A"] + (at - 17) * g["half"] if at > 16 and "from11A" in g else g["start"] + at * g["half"]
    for y in range(2027, year + 1):
        percent, flat = TERMS[y]
        pay = pay * (1 + percent / 100) + flat
    return pay


def find(grade: str, pay: float, year: int = 2026) -> str:
    """The schedule a salary is on. There is always one, and only one."""
    group, step = GRADE.match(grade).groups()
    hits = [s for s in SCHEDULES if (r := rate(s, group, step, year)) is not None and abs(r - pay) < CENTS]
    if len(hits) != 1:
        raise SystemExit(f"{grade} at ${pay:,.2f} in {year} is on {len(hits)} schedules")
    return hits[0]


def weeks() -> dict[tuple[str, str], int]:
    """Hours a week for each person in payroll, by surname and first name, from the latest year that says."""
    out: dict[tuple[str, str], int] = {}
    for path in sorted(PAYROLL.glob("gross-earnings-20*.csv")):
        for r in csv.DictReader(path.read_text().splitlines()):
            m = re.search(r"\b\d+-(35|40)\b", r.get("pay_class") or "")
            c = re.match(r"Contractual (7|8)\b", r.get("pay_class") or "")
            week = int(m[1]) if m else {"7": 35, "8": 40}[c[1]] if c else None
            if week:
                last, _, first = r["name"].partition(",")
                out[re.sub(r"\s+(Jr|Sr|II|III|IV)\.?$", "", last.strip()).lower(), (first.split() or [""])[0].lower()] = week
    return out


if __name__ == "__main__":
    for s in SCHEDULES.values():
        print(f"{s['name']:<28} {len(s['groups']):>2} groups, {s['week']}-hour week")
