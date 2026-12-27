#!/usr/bin/env python3
"""Keep web/public/data/price-index.json current.

The site's "Adjust for inflation" switch turns an earlier year's dollars into
today's with this file (web/lib/inflation.ts): the Consumer Price Index for All
Urban Consumers, all items, for the New York area, which includes Suffolk
County. The U.S. Bureau of Labor Statistics publishes it each month, about the
middle of the next one, and never revises it.

Each year is stored as the average of the months published. For a finished year
that is the Bureau's own annual average; web/scripts/verify-inflation.mjs checks
it against the copy the fringe-benefits page keeps. October 2025 was never
published, because the federal government was shut down, so 2025 is the average
of eleven months, as the Bureau's own is.

The years before the last ten come from the copy of the same series that the
Federal Reserve Bank of St. Louis publishes (etl/data/cpi/CUURA101SA0.csv,
which etl/build_purchasing_power.py reads too). In December 2026 it agreed with
the Bureau's own answers in all 357 months both had.

The Bureau's service needs no key, and allows an address 25 questions a day. One
that is refused leaves the file as it was and says so. The script fails only
when the file is more than two months behind, or when an answer disagrees with a
finished year already stored, which a person should look at.
"""

from __future__ import annotations

import csv
import json
import sys
from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "web/public/data/price-index.json"
SERIES = "CUURS12ASA0"
API = f"https://api.bls.gov/publicAPI/v2/timeseries/data/{SERIES}"
EARLIER = ROOT / "etl/data/cpi/CUURA101SA0.csv"
FIRST = 1950
#: Months a year needs before "today's dollars" become that year's. An average of fewer leans on one season.
FEWEST_MONTHS = 6
ABOUT = {
    "title": "Consumer Price Index for All Urban Consumers (CPI-U), all items, New York-Newark-Jersey City, not seasonally adjusted",
    "series": SERIES,
    "units": "1982–84 = 100",
    "source": "U.S. Bureau of Labor Statistics",
    "url": f"https://data.bls.gov/timeseries/{SERIES}",
    "note": "Each year is the average of the months published. The Bureau published no figure for October 2025.",
}


class Refused(Exception):
    """The Bureau's service would not answer: its daily limit, or an outage."""


def read_answer(answer: dict) -> dict[int, dict[int, float]]:
    """One answer's figures, by year and month."""
    if answer.get("status") != "REQUEST_SUCCEEDED":
        raise Refused("; ".join(answer.get("message") or []) or str(answer.get("status")))
    series = answer["Results"]["series"]
    if len(series) != 1 or series[0]["seriesID"] != SERIES:
        raise ValueError(f"asked for {SERIES} and was sent {[s.get('seriesID') for s in series]}")
    months: dict[int, dict[int, float]] = {}
    for row in series[0]["data"]:
        period, value = row["period"], row["value"]
        if period == "M13" or value == "-":  # the Bureau's own yearly average, and a month it did not publish
            continue
        months.setdefault(int(row["year"]), {})[int(period[1:])] = float(value)
    return months


def yearly(months: dict[int, dict[int, float]]) -> dict[str, dict]:
    """Each year's average, with how many months it is of and the last of them."""
    years: dict[str, dict] = {}
    for year, figures in sorted(months.items()):
        values = [figures[m] for m in sorted(figures)]
        if min(values) * 1.15 < max(values):
            raise ValueError(f"{year} runs from {min(values)} to {max(values)}, too far apart to be one year of this index")
        average = sum(Decimal(str(v)) for v in values) / len(values)
        years[str(year)] = {
            "index": float(average.quantize(Decimal("0.001"), ROUND_HALF_UP)),  # as the Bureau rounds its own
            "months": len(values),
            "through": max(figures),
        }
    return years


def merge(stored: dict[str, dict], fresh: dict[str, dict]) -> dict[str, dict]:
    """The stored years with the fresh ones put in. A finished year never changes."""
    for year, new in fresh.items():
        old = stored.get(year)
        if old and old["through"] == 12 and abs(old["index"] - new["index"]) > 0.0015:
            raise ValueError(f"{year} is stored as {old['index']} and was sent as {new['index']}; the Bureau does not revise this index")
    return dict(sorted({**stored, **fresh}.items()))


def base_year(years: dict[str, dict]) -> int:
    """The year whose dollars every adjusted amount is put in."""
    return max(int(y) for y, figures in years.items() if figures["months"] >= FEWEST_MONTHS)


def latest(years: dict[str, dict]) -> tuple[int, int]:
    """The last year and month the file has."""
    year = max(years)
    return int(year), years[year]["through"]


def behind(years: dict[str, dict], today: date) -> int:
    """Months between the last one stored and the last one over. The newest is due about the 10th to the 15th."""
    year, month = latest(years)
    return (today.year - year) * 12 + (today.month - 1) - month


def as_text(years: dict[str, dict], today: date) -> str:
    """The file, one year to a line."""
    head = json.dumps({**ABOUT, "retrieved": today.isoformat(), "base": base_year(years)}, ensure_ascii=False, indent=1)
    rows = ",\n".join(f'  "{year}": {json.dumps(figures)}' for year, figures in years.items())
    return f'{head[:-2]},\n "years": {{\n{rows}\n }}\n}}\n'


def ask(first: int, last: int) -> dict:
    import requests

    try:
        answer = requests.get(API, params={"startyear": first, "endyear": last}, timeout=40)
        answer.raise_for_status()
        return answer.json()
    except (requests.RequestException, ValueError) as problem:
        raise Refused(str(problem)) from problem


def earlier_years() -> dict[str, dict]:
    """The finished years in the Federal Reserve's copy."""
    months: dict[int, dict[int, float]] = {}
    with EARLIER.open(encoding="utf-8") as file:
        for row in csv.DictReader(file):
            if row["CUURA101SA0"] and int(row["observation_date"][:4]) >= FIRST:
                months.setdefault(int(row["observation_date"][:4]), {})[int(row["observation_date"][5:7])] = float(row["CUURA101SA0"])
    return {year: figures for year, figures in yearly(months).items() if figures["through"] == 12}


def main(ask=ask, today: date | None = None, out: Path = OUT) -> int:
    today = today or date.today()
    years = json.loads(out.read_text(encoding="utf-8"))["years"] if out.exists() else earlier_years()
    # Nothing new comes out before the 10th, and a file that has last month's figure is as new as can be.
    due = behind(years, today)
    if out.exists() and (due <= 0 or (due == 1 and today.day < 10)):
        print(f"price index: has every month published, to {latest(years)[0]}-{latest(years)[1]:02}")
        return 0
    try:
        fresh = merge(years, yearly(read_answer(ask(today.year - 9, today.year))))
    except Refused as why:
        print(f"::warning::price index: the Bureau of Labor Statistics did not answer ({why}). The years already stored are kept.")
        fresh = years
    if fresh != years or not out.exists():
        out.write_text(as_text(fresh, today), encoding="utf-8")
        print(f"price index: {min(fresh)} to {latest(fresh)[0]}-{latest(fresh)[1]:02}")
    if behind(fresh, today) > 2:
        print(f"::error::price index: the last month stored is {latest(fresh)[0]}-{latest(fresh)[1]:02}, more than two months behind")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
