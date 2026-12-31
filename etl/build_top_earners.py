"""Who the Town paid the most, for /top-earners/.

Newsday counts, each year, how many Long Island town employees were paid
$100,000 and $200,000 or more, how much of it came from overtime and from
payouts, and how much of it went to police. This file answers the same
questions for Riverhead from the Town's own Gross Earnings reports, as the site
keeps them (etl/data/payroll/gross-earnings-<year>.csv, written by
parse_payroll.py).

- Paid: anyone with gross pay in the year, including part-time and seasonal
  staff and people who left during it.
- Titles: the job each person held that year, as /payroll/ has it
  (records.json, written by parse_payroll.py from the Board's records). The
  reports have no titles before 2022, and after that give the job held when the
  file was made, which can be a later one.
- Police: a job naming the police or a detective rank, so the Chief and the
  captains outside any union count, and civilian dispatchers don't. Someone who
  changed jobs in the year counts by the one held longer.
- Buy-outs: the report's leave and termination buy-out codes (sick and
  vacation buy-backs, severance, health-insurance opt-out buy-backs).
- Other pay: everything that is not regular pay, overtime or a buy-out.
- Police department: everyone paid in the Police Department's units as the
  reports name them (the squads, COPE, Detectives, Headquarters, K-9 and the
  rest), so part-time officers and the civilian staff assigned there count too.
  Newsday's December 2026 story averages this group: its $152,158 for Riverhead
  in 2025 is this group's gross pay divided by its headcount. Departments are on
  file only from 2022.

Writes web/public/data/payroll/top-earners.json.
"""

from __future__ import annotations

import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAYROLL = ROOT / "etl/data/payroll"
RECORDS = ROOT / "web/public/data/payroll/records.json"
OUT = ROOT / "web/public/data/payroll/top-earners.json"
SOURCE = {"title": "Town of Riverhead Gross Earnings reports", "url": "https://www.townofriverheadny.gov/206/Financial-Reports"}
THRESHOLDS = (100_000, 200_000, 300_000)
FIRST_TITLED = 2022  # the first report with titles and departments
POLICE = re.compile(r"\b(police|detective)\b", re.I)
LEFT = {"Retired", "Terminated", "Deceased"}
# The Police Department's units: "Squad 1 - Police" to "Squad 5 - Police", "COPE
# Comm Oriented Police Enforce", "Detectives", "Headquarters", "K-9", "Juvenile
# Aide Bureau / Police", "P/T Police", "Police Clerical", "MES - Medical Eval Squad".
POLICE_UNITS = re.compile(r"\b(police|detectives?|squad)\b|^(headquarters|k-9)$", re.I)
PART_TIME = "Police Part Time"  # the pay class of the seasonal part-time officers
PARTS = ("holiday", "longevity", "stipend", "retro")  # the named codes within other pay
TOP = 15
LISTED = 10


def money(value: str | None) -> float:
    try:
        return float(value or 0)
    except ValueError:
        return 0.0


def titles() -> dict[tuple[int, str], tuple[str, str]]:
    """(year, name) -> every job the person held that year, as /payroll/ shows them, and the one to count them by: the one held longest.

    The reports from 2022 name nearly everyone's job. A title /payroll/ carries into those years from an earlier one is shown but not
    counted: it can be the job of someone the Town still pays long after they retired.
    """
    held = {}
    for r in json.loads(RECORDS.read_text(encoding="utf-8"))["records"]:
        carried = "t" in r.get("i", "") and r["y"] >= FIRST_TITLED
        held[r["y"], r["n"]] = (r["t"], "" if carried else r.get("j") or r["t"])
    return held


def load(path: Path, held: dict[tuple[int, str], tuple[str, str]] | None = None) -> list[dict]:
    """The year's rows with any pay, as numbers, with the titles in `held`. Without it, the report's own titles stand."""
    rows = []
    with path.open(newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            gross = money(r.get("gross"))
            if gross <= 0:
                continue
            regular, overtime, buyouts = money(r.get("regular")), money(r.get("overtime")), money(r.get("buyout"))
            name, reported = (r.get("name") or "").strip(), r.get("title") or ""
            title, job = held[int(r["year"]), name] if held else (reported, reported)
            rows.append({
                "name": name,
                "title": " ".join(title.split()),
                "job": " ".join(job.split()),
                "department": " ".join((r.get("department") or "").split()),
                "status": (r.get("status") or "").strip(),
                "pay_class": " ".join((r.get("pay_class") or "").split()),
                "gross": round(gross, 2),
                "regular": round(regular, 2),
                "overtime": round(overtime, 2),
                "buyouts": round(buyouts, 2),
                "other": round(gross - regular - overtime - buyouts, 2),
                **{part: round(money(r.get(part)), 2) for part in PARTS},
            })
    return rows


def is_police(row: dict) -> bool:
    return bool(POLICE.search(row["job"]))


def total(rows: list[dict], key: str) -> float:
    return round(sum(r[key] for r in rows), 2)


def police_department(rows: list[dict]) -> dict | None:
    """Everyone paid in the Police Department's units, or None before 2022: part-time officers, full-time officers and the rest."""
    if not any(r["department"] for r in rows):
        return None
    unit = [r for r in rows if POLICE_UNITS.search(r["department"])]
    regular = [r for r in unit if r["pay_class"] != PART_TIME]
    full_time = [r for r in regular if is_police(r)]
    return {
        "paid": len(unit),
        "civilians": len(regular) - len(full_time),
        "partTime": len(unit) - len(regular),
        **{key: total(unit, key) for key in ("gross", "regular", "overtime", "buyouts", *PARTS)},
        "over200k": sum(1 for r in unit if r["gross"] >= 200_000),
        "fullTime": {
            "paid": len(full_time),
            "gross": total(full_time, "gross"),
            "left": sum(1 for r in full_time if r["status"] in LEFT),
        },
    }


def summarize(year: int, rows: list[dict]) -> dict:
    titled = any(r["title"] for r in rows)
    over = {str(t): sum(1 for r in rows if r["gross"] >= t) for t in THRESHOLDS}
    police = None
    if titled:
        cops = [r for r in rows if is_police(r)]
        police = {
            "paid": len(cops),
            "over": {str(t): sum(1 for r in cops if r["gross"] >= t) for t in THRESHOLDS},
            "overtime": round(sum(r["overtime"] for r in cops), 2),
            "gross": round(sum(r["gross"] for r in cops), 2),
        }
    return {
        "year": year,
        "paid": len(rows),
        "gross": round(sum(r["gross"] for r in rows), 2),
        "regular": round(sum(r["regular"] for r in rows), 2),
        "overtime": round(sum(r["overtime"] for r in rows), 2),
        "buyouts": round(sum(r["buyouts"] for r in rows), 2),
        "over": over,
        "police": police,
        "policeDept": police_department(rows),
    }


# Not the report's position status: its words ("Terminated", "Deceased") say more about someone than that they have left.
LISTED_FIELDS = ("name", "title", "job", "department", "gross", "regular", "overtime", "buyouts", "other")


def person(row: dict) -> dict:
    return {**{k: row[k] for k in LISTED_FIELDS}, "police": is_police(row), "left": row["status"] in LEFT}


def build(by_year: dict[int, list[dict]]) -> dict:
    years = sorted(by_year)
    latest = years[-1]
    rows = by_year[latest]
    ranked = sorted(rows, key=lambda r: -r["gross"])
    over200 = [r for r in rows if r["gross"] >= 200_000]
    return {
        "source": SOURCE,
        "latest": latest,
        "years": [summarize(y, by_year[y]) for y in years],
        "top": [person(r) for r in ranked[:TOP]],
        "topOvertime": [person(r) for r in sorted(rows, key=lambda r: -r["overtime"])[:LISTED] if r["overtime"] > 0],
        "topBuyouts": [person(r) for r in sorted(rows, key=lambda r: -r["buyouts"])[:LISTED] if r["buyouts"] > 0],
        "over200kLeft": sum(1 for r in over200 if r["status"] in LEFT),
    }


def main() -> int:
    files = sorted(PAYROLL.glob("gross-earnings-20??.csv"))
    held = titles()
    by_year = {int(f.stem[-4:]): load(f, held) for f in files}
    data = build(by_year)
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    last = data["years"][-1]
    print(f"top earners: {data['latest']}: {last['paid']} paid, {last['over']['100000']} at $100,000+, {last['over']['200000']} at $200,000+, "
          f"overtime ${last['overtime']:,.0f}, buy-outs ${last['buyouts']:,.0f}; {len(data['years'])} years")
    dept = last["policeDept"]
    if dept:
        print(f"top earners: {data['latest']} police department: {dept['paid']} paid, average ${dept['gross'] / dept['paid']:,.0f}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
