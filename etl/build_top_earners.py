"""Who the Town paid the most, for /top-earners/.

Newsday counts, each year, how many Long Island town employees were paid
$100,000 and $200,000 or more, how much of it came from overtime and from
payouts, and how much of it went to police. This file answers the same
questions for Riverhead from the Town's own Gross Earnings reports, as the site
keeps them (etl/data/payroll/gross-earnings-<year>.csv, written by
parse_payroll.py).

- Paid: anyone with gross pay in the year, including part-time and seasonal
  staff and people who left during it.
- Police: a title naming the police or a detective rank, so the Chief and the
  captains outside any union count, and civilian dispatchers don't. Only the
  2022 and later reports carry titles, so earlier years have no police figure.
- Buy-outs: the report's leave and termination buy-out codes (sick and
  vacation buy-backs, severance, health-insurance opt-out buy-backs).
- Other pay: everything that is not regular pay, overtime or a buy-out.

Writes web/public/data/payroll/top-earners.json.
"""

from __future__ import annotations

import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAYROLL = ROOT / "etl/data/payroll"
OUT = ROOT / "web/public/data/payroll/top-earners.json"
SOURCE = {"title": "Town of Riverhead Gross Earnings reports", "url": "https://www.townofriverheadny.gov/206/Financial-Reports"}
THRESHOLDS = (100_000, 200_000, 300_000)
POLICE = re.compile(r"\b(police|detective)\b", re.I)
LEFT = {"Retired", "Terminated", "Deceased"}
TOP = 15
LISTED = 10


def money(value: str | None) -> float:
    try:
        return float(value or 0)
    except ValueError:
        return 0.0


def load(path: Path) -> list[dict]:
    """The year's rows with any pay, as numbers."""
    rows = []
    with path.open(newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            gross = money(r.get("gross"))
            if gross <= 0:
                continue
            regular, overtime, buyouts = money(r.get("regular")), money(r.get("overtime")), money(r.get("buyout"))
            rows.append({
                "name": (r.get("name") or "").strip(),
                "title": " ".join((r.get("title") or "").split()),
                "department": " ".join((r.get("department") or "").split()),
                "status": (r.get("status") or "").strip(),
                "gross": round(gross, 2),
                "regular": round(regular, 2),
                "overtime": round(overtime, 2),
                "buyouts": round(buyouts, 2),
                "other": round(gross - regular - overtime - buyouts, 2),
            })
    return rows


def is_police(row: dict) -> bool:
    return bool(POLICE.search(row["title"]))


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
    }


def person(row: dict) -> dict:
    return {**row, "police": is_police(row), "left": row["status"] in LEFT}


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
    by_year = {int(f.stem[-4:]): load(f) for f in files}
    data = build(by_year)
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    last = data["years"][-1]
    print(f"top earners: {data['latest']}: {last['paid']} paid, {last['over']['100000']} at $100,000+, {last['over']['200000']} at $200,000+, "
          f"overtime ${last['overtime']:,.0f}, buy-outs ${last['buyouts']:,.0f}; {len(data['years'])} years")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
