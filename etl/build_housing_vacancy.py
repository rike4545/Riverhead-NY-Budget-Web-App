#!/usr/bin/env python3
"""Vacant homes in Riverhead, worked out the way the State Comptroller did it.

The Comptroller's December 2026 report on vacant housing gives figures by county
and stops there. This takes the same Census Bureau tables the report names (the
American Community Survey's five-year estimates, B25002 and B25004) for every
town in Suffolk, groups the reasons as the report does, and writes
web/public/data/housing-vacancy.json. Suffolk's own row has to come out exactly
as the report prints it, or nothing is written.

It adds two things the report leaves out: how far off a survey figure for a town
this size could be, and the 2020 Census, which counted every home on one day and
is firm enough to show Riverhead's hamlets.

  python3 etl/build_housing_vacancy.py           # from the tables kept in etl/data/housing-vacancy/census.json
  python3 etl/build_housing_vacancy.py --fetch   # download them again from data.census.gov

When the Bureau releases a new five-year set, add its last year to YEARS, run it
with --fetch, and look at the page: its words describe the figures.
"""
from __future__ import annotations

import json
import math
import sys
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

from safe_http import require_public_https

ROOT = Path(__file__).resolve().parent.parent
KEPT = ROOT / "etl/data/housing-vacancy/census.json"
OUT = ROOT / "web/public/data/housing-vacancy.json"

YEARS = [2014, 2019, 2024]  # the last year of each five-year set, as in the report's figure 4
SUFFOLK = "050XX00US36103"
TOWNS = SUFFOLK + "$0600000"
PLACES = "040XX00US36$1600000"
RIVERHEAD = "3610361984"
HAMLETS = ["Aquebogue", "Baiting Hollow", "Calverton", "Jamesport", "Northville", "Riverhead", "Wading River"]
# Each reason a home is vacant: its number in tables B25004 and H5, and the group the Comptroller's report puts it in.
REASONS = {2: "market", 3: "market", 4: "market", 5: "market", 6: "seasonal", 7: "migrant", 8: "other"}
SOLD_NOT_MOVED_INTO = 5
GROUPS = ["seasonal", "market", "other", "migrant"]
# The appendix of "When a House Is Not a Home", page 14, for Suffolk County.
REPORT_SUFFOLK = {"homes": 580_772, "vacant": 68_207, "seasonal": 44_136, "market": 12_177, "other": 11_874, "migrant": 20}


def tables() -> list[tuple[str, str]]:
    acs = [(f"ACSDT5Y{y}.{t}", g) for y in YEARS for t in ("B25002", "B25004") for g in (TOWNS, SUFFOLK)]
    return acs + [(f"DECENNIALDHC2020.{t}", g) for t in ("H3", "H5") for g in (TOWNS, PLACES)]


def is_hamlet(name: str) -> bool:
    return name.split(" CDP, ")[0] in HAMLETS and " CDP, New York" in name


def fetch() -> dict:
    """Each table as the Bureau returns it: a row of column names, then a row for each place. Of the State's places, only Riverhead's hamlets are kept."""
    kept = {}
    for table, area in tables():
        url = "https://data.census.gov/api/access/data/table?" + urllib.parse.urlencode({"id": table, "g": area})
        with urllib.request.urlopen(urllib.request.Request(require_public_https(url), headers={"User-Agent": "Mozilla/5.0 (compatible; table-reader/1.0)"}), timeout=90) as reply:
            head, *rows = json.load(reply)["response"]["data"]
        keep = [i for i, name in enumerate(head) if name in ("GEO_ID", "NAME") or name[-1] in "EMN"]  # not the empty annotation columns
        if area == PLACES:
            rows = [r for r in rows if is_hamlet(r[head.index("NAME")])]
        kept[f"{table} {area}"] = [[r[i] for i in keep] for r in [head, *sorted(rows, key=lambda r: r[head.index("GEO_ID")])]]
    return {"source": "U.S. Census Bureau, data.census.gov", "fetched": date.today().isoformat(), "tables": kept}


def rows(kept: dict, table: str, area: str) -> dict[str, dict]:
    head, *body = kept["tables"][f"{table} {area}"]
    return {r["GEO_ID"].split("US")[1]: r for r in (dict(zip(head, line)) for line in body)}


def share_margin(part: float, part_margin: float, whole: float, whole_margin: float) -> float:
    """How far off a share could be, by the Census Bureau's own formula for a share (90% confidence)."""
    p = part / whole
    under = part_margin**2 - p**2 * whole_margin**2
    if under < 0:
        under = part_margin**2 + p**2 * whole_margin**2
    return math.sqrt(under) / whole


def percent(part: float, whole: float) -> float:
    return round(part / whole * 100, 1)


def survey(homes: dict, why: dict) -> dict:
    """One place in the survey: how many homes, how many vacant and why, each with its margin, and as shares of all homes."""
    whole, whole_margin = int(homes["B25002_001E"]), int(homes["B25002_001M"])
    out = {"homes": whole, "homesMargin": whole_margin, "vacant": int(homes["B25002_003E"]), "vacantMargin": int(homes["B25002_003M"])}
    for group in GROUPS:
        parts = [n for n, g in REASONS.items() if g == group]
        out[group] = sum(int(why[f"B25004_{n:03}E"]) for n in parts)
        out[f"{group}Margin"] = round(math.sqrt(sum(int(why[f"B25004_{n:03}M"]) ** 2 for n in parts)))
    out["sold"], out["soldMargin"] = int(why[f"B25004_{SOLD_NOT_MOVED_INTO:03}E"]), int(why[f"B25004_{SOLD_NOT_MOVED_INTO:03}M"])
    out["percent"] = {k: percent(out[k], whole) for k in ["vacant", *GROUPS]}
    out["percentMargin"] = {k: round(share_margin(out[k], out[f"{k}Margin"], whole, whole_margin) * 100, 1) for k in ["vacant", *GROUPS]}
    return out


def count(homes: dict, why: dict) -> dict:
    """One place in the 2020 Census, which counted every home, so there is no margin."""
    whole = int(homes["H3_001N"])
    out = {"homes": whole, "vacant": int(homes["H3_003N"])}
    for group in GROUPS:
        out[group] = sum(int(why[f"H5_{n:03}N"]) for n, g in REASONS.items() if g == group)
    out["percent"] = {k: percent(out[k], whole) for k in ["vacant", *GROUPS]}
    return out


def short(name: str) -> str:
    return name.split(",")[0].removesuffix(" town").removesuffix(" CDP")


def check(place: str, figures: dict) -> None:
    if sum(figures[g] for g in GROUPS) != figures["vacant"]:
        raise ValueError(f"{place}: the reasons do not add up to the vacant homes")


def build(kept: dict) -> dict:
    by_year = {}
    for year in YEARS:
        homes, why = ({**rows(kept, f"ACSDT5Y{year}.{t}", TOWNS), **rows(kept, f"ACSDT5Y{year}.{t}", SUFFOLK)} for t in ("B25002", "B25004"))
        by_year[year] = {code: {"name": short(r["NAME"]), **survey(r, why[code])} for code, r in homes.items()}
    latest = by_year[YEARS[-1]]
    county = latest["36103"]
    if YEARS[-1] == 2024 and any(county[k] != v for k, v in REPORT_SUFFOLK.items()):
        raise ValueError(f"Suffolk does not match the Comptroller's appendix: {county}")
    # The ten towns and two reservations make up the whole county.
    if sum(r["homes"] for c, r in latest.items() if c != "36103") != county["homes"]:
        raise ValueError("the towns' homes do not add up to the county's")

    homes, why = (rows(kept, f"DECENNIALDHC2020.{t}", TOWNS) for t in ("H3", "H5"))
    counted = {code: {"name": short(r["NAME"]), **count(r, why[code])} for code, r in homes.items()}
    place_homes, place_why = (rows(kept, f"DECENNIALDHC2020.{t}", PLACES) for t in ("H3", "H5"))
    hamlets = [{"name": short(r["NAME"]), **count(r, place_why[code])} for code, r in place_homes.items()]
    if sorted(h["name"] for h in hamlets) != HAMLETS:
        raise ValueError(f"expected Riverhead's seven hamlets, found {[h['name'] for h in hamlets]}")

    towns = [r for c, r in latest.items() if c != "36103" and "Reservation" not in r["name"]]
    if len(towns) != 10:
        raise ValueError(f"expected Suffolk's ten towns, found {len(towns)}")
    most = lambda r: -r["percent"]["vacant"]  # noqa: E731
    result = {
        "note": "Built by etl/build_housing_vacancy.py from U.S. Census Bureau tables. Do not edit by hand.",
        "fetched": kept["fetched"],
        "survey": {
            "source": f"U.S. Census Bureau, American Community Survey, {YEARS[-1] - 4}–{YEARS[-1]} five-year estimates, tables B25002 and B25004",
            "years": f"{YEARS[-1] - 4}–{YEARS[-1]}",
            "suffolk": county,
            "towns": sorted(towns, key=most),
        },
        "riverhead": [{"years": f"{y - 4}–{y}", **{k: v for k, v in by_year[y][RIVERHEAD].items() if k != "name"}} for y in YEARS],
        "count": {
            "source": "U.S. Census Bureau, 2020 Census, Demographic and Housing Characteristics, tables H3 and H5",
            "day": "April 1, 2020",
            "riverhead": {k: v for k, v in counted[RIVERHEAD].items() if k != "name"},
            "hamlets": sorted(hamlets, key=most),
        },
    }
    for name, figures in [("Suffolk", county), *((t["name"], t) for t in towns), *((r["years"], r) for r in result["riverhead"]), *((c["name"], c) for c in counted.values()), *((h["name"], h) for h in hamlets)]:
        check(name, figures)
    return result


def main() -> int:
    if "--fetch" in sys.argv:
        KEPT.parent.mkdir(parents=True, exist_ok=True)
        KEPT.write_text(json.dumps(fetch(), indent=1, ensure_ascii=False).replace("\n   ", " ") + "\n", encoding="utf-8")
    result = build(json.loads(KEPT.read_text(encoding="utf-8")))
    OUT.write_text(json.dumps(result, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    now = result["riverhead"][-1]
    print(f"Riverhead, {now['years']}: {now['vacant']:,} of {now['homes']:,} homes vacant, {now['percent']['vacant']}% (give or take {now['percentMargin']['vacant']} points)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
