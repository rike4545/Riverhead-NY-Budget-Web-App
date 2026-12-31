"""Whose title is whose: the job titles /payroll/ shows for 2018 to 2021.

The Town's payroll export has no titles for these years. For each person paid, this looks in three places, in this order:

1. the Board's January salary list for the year (january_titles.py);
2. the year's other resolutions, for people hired, appointed or named after the list: etl/data/salary/title-records.json, read by
   hand from the Town Clerk's index of each year's resolutions and from the appointment lists attached to them;
3. the person's own title in another year, carried over only where the record supports it (carried()).

parse_payroll.py calls fill(rows, identity). etl/test_payroll_titles.py checks the results.
"""
from __future__ import annotations

import json
import re
from collections import defaultdict
from pathlib import Path

import january_titles
from parse_salary_schedule import match_key

ROOT = Path(__file__).resolve().parent.parent
RECORDS = ROOT / "etl/data/salary/title-records.json"

# A January list and the payroll can name one person two ways. Most are a spelling or a nickname. For a changed surname, the
# next year's list has the new name at the next pay step in the same job, or the Town's roster has both under one employee number.
SAME_PERSON = {
    # list name: payroll name
    "Adlah, Taleb": "Adla, Taleb M",
    "Barth, Judy": "Barth, Judith Joy",
    "Boenig-Kozlowski, Barbara": "Boenig Kozlowski, Barbara",
    "Bouchard, Ray": "Bouchard, Raymond",
    "Brogan, Ray": "Brogan, Raymond",
    "Clennen, Sean": "Clennan, Sean L",
    "Delvecchio, Carol": "Del Vecchio, Carol A",
    "Delveccio, Carol": "Del Vecchio, Carol A",
    "Doll, Judy": "Doll, Judith",
    "Galasso, Alex": "Galasso, Alexander T",
    "Hatzinikolaov, Katerina": "Hatzinikolaou, Katerina",
    "McLaughlin, Fred": "McLaughlin, Frederick J",
    "Mclaughlin, Fred": "McLaughlin, Frederick J",
    "Mclaughlin, Fred J.": "McLaughlin, Frederick J",
    "Palmer, Stephan": "Palmer, Stephen T",
    "Seaman, Jeffrey": "Seeman, Jeffrey L",
    "Stotsky-Urevich, Catherine": "Urevich, Catherine M",
    "Thompson, Daniel": "Thompson, Dan",
    "Tooker, Marisa": "Tooker, Marissa L",
    "VonVoigt, David": "Von Voigt, David",
    "VonVoigt, Richard": "Von Voigt, Richard M",
    # One employee number on the Town's roster.
    "Boden, Melissa": "Coome, Melissa B",
    "Lenox, Laura": "Calamita, Laura J",
    "Weber, Courtney": "Altman, Courtney E",
    # The next step, or the same post, under the other name.
    "Brown, Penelope": "Magee, Penelope M",
    "Flood, Elizabeth": "Keller, Elizabeth A.",
    "Kozakiewicz, Cheryl": "Kornafel, Cheryl A",
    "Manarel, Sarah": "Burgess, Sarah A",
    "Merrifield, Denise": "Timmons, Denise M",
    "Sweeney, Theresa": "DeFilippis, Theresa A",
    "Wimmer, Karli": "Conyers, Karli E",
}
# Where two people paid that year share a surname and first name, the one the list means: its salary is theirs, and so is its department.
WHICH = {"Fox, Robert": "Fox, Robert H", "Smith, Michael": "Smith, Michael J", "Vail, John": "Vail, John H", "McCabe Sr., Sean M.": "McCabe, Sean M"}
HOURLY = 200  # below this, the figure on the list is an hourly rate


def key(name: str) -> tuple[str, str]:
    return match_key(name.replace("’", "'"))


def january(year: int, names: list[str]) -> dict[str, dict]:
    """payroll name -> its title on the January list, and the resolution that set it."""
    by_key = defaultdict(list)
    for n in names:
        by_key[key(n)].append(n)
    paid = set(names)
    found = defaultdict(list)
    for row in january_titles.rows(year):
        if "stipend" in row["title"].lower():
            continue
        who = WHICH.get(row["name"])
        if who not in paid:
            who = SAME_PERSON.get(row["name"])
        # In a year when the payroll has the name the list has, that is the person.
        same = by_key.get(key(row["name"]), [])
        if len(same) == 1:
            who = same[0]
        if who in paid:
            found[who].append(row)
    out = {}
    for who, rows in found.items():
        yearly = [r for r in rows if r["amount"] >= HOURLY]
        best = [max(yearly, key=lambda r: r["amount"])] if yearly else rows
        out[who] = {"titles": list(dict.fromkeys(r["title"] for r in best)), "group": best[0]["group"]}
    return out


def in_the_year(year: int, names: list[str]) -> dict[str, dict]:
    """payroll name -> the jobs the year's other resolutions give, in the order the Board acted."""
    paid, out = set(names), {}
    for r in json.loads(RECORDS.read_text(encoding="utf-8"))["records"]:
        if r["year"] != year or r["name"] not in paid:
            continue
        one = out.setdefault(r["name"], {"titles": [], "resolutions": [], "appointed": r["basis"] == "appointment"})
        # A call-in recreation aide on the year's pay list and again on the summer list has one job.
        if core(r["title"]) in {core(t) for t in one["titles"]}:
            continue
        one["titles"].append(r["title"])
        if r["resolution"] not in one["resolutions"]:
            one["resolutions"].append(r["resolution"])
    return out


SHORT = [
    (r"\(.*?\)", " "), (r"\bwaste water\b", "wastewater"), (r"\bsr\b\.?", "senior"), (r"\basst\b\.?", "assistant"), (r"\bdist\b\.?", "district"),
    (r"\bequip\b\.?", "equipment"), (r"\b(?:trt|tmt|trmt)\b", "treatment"), (r"\bplnt\b", "plant"), (r"\bii b\b", "iib"), (r"\bi b\b", "ib"), (r"\b3a\b", "iiia"),
    (r"\btype\b", ""), (r"\bcouncil(?:man|woman| member)\b", "council member"), (r"\bpump ?out\b", "pump out"), (r"\bschool crossing\b", "crossing"),
    (r"\bmember of (?:the )?", "member "), (r"\bsergeant police.*", "sergeant"), (r"\bpolice sergeant\b", "sergeant"), (r"\bsenior/head\b", "head"), (r"\b(detective) grade i+\b", r"\1"),
    (r"\b(?:call-in|seasonal|summer|temporary|part-time|full-time|provisional|probationary|substitute|program)\b", " "),
    (r"[^a-z0-9 ]", " "), (r"\s(?:hwy|bldg|sewer|water|seniors)\s*$", " "), (r"\b(recreation aide|park attendant|recreation leader) i+\b", r"\1"), (r"\s+", " "),
]


def core(title: str) -> str:
    """One job, however a list or the export writes it: 'Sr Waste Water Trmt Plant Operator IIIA' and 'Senior Wastewater Treatment Plant Operator IIIA'."""
    t = title.lower()
    for pattern, word in SHORT:
        t = re.sub(pattern, word, t)
    return t.strip()


def carried(year: int, known: dict[int, dict], worked: bool = True) -> str | None:
    """A title for a year no record covers, from the person's other years. None unless the record supports it.

    known: year -> {titles, appointed}. "appointed" says the year's title began with an appointment that year, so it says nothing
    about the year before. worked is False for a year with no regular pay: the Town pays some people for years after they leave,
    and those rows take the last title they held.
    """
    before = max((y for y in known if y < year), default=None)
    after = sorted(y for y in known if y > year)
    if before is not None and after and worked and not known[after[0]]["appointed"]:
        same = {core(t) for t in known[after[0]]["titles"]}
        return next((t for t in reversed(known[before]["titles"]) if core(t) in same), None)
    if before is not None:
        return known[before]["titles"][-1]
    if not after or known[after[0]]["appointed"]:
        return None
    # Only later years to go by: every one of them has to agree.
    return next((t for t in known[after[0]]["titles"] if all(core(t) in {core(x) for x in known[y]["titles"]} for y in after)), None)


def fill(rows: list[dict], identity) -> dict[str, int]:
    """Give the payroll's rows their titles. Flags: T, from a resolution of that year (with its number in "_title_res" when it is not the January list); t, carried."""
    counts = {"january": 0, "resolution": 0, "carried": 0, "none": 0}
    people = defaultdict(list)
    for r in rows:
        people[identity(r)].append(r)
    for year in january_titles.LIST_YEARS:
        paid = [r for r in rows if r["year"] == year]
        first, later = january(year, [r["name"] for r in paid]), in_the_year(year, [r["name"] for r in paid])
        for r in paid:
            found = first.get(r["name"]) or later.get(r["name"])
            if not found:
                continue
            r["title"] = "; ".join(found["titles"])
            r["_titles"], r["_appointed"], r["_group"] = found["titles"], found.get("appointed", False), found.get("group")
            r["_inferred"] = r.get("_inferred", "") + "T"
            if "resolutions" in found:
                r["_title_res"] = found["resolutions"]
            counts["resolution" if "resolutions" in found else "january"] += 1
    for own in people.values():
        known = {r["year"]: {"titles": r.get("_titles") or [r["title"]], "appointed": r.get("_appointed", False)} for r in own if (r.get("title") or "").strip()}
        for r in own:
            if (r.get("title") or "").strip():
                continue
            title = carried(r["year"], known, worked=bool(r["regular"]))
            if title:
                r["title"] = title
                r["_inferred"] = r.get("_inferred", "") + "t"
                # From 2022 the export has its own wording, which the counts by title are kept in.
                r["_resolution_wording"] = r["year"] > january_titles.LIST_YEARS[-1] and title not in {t for y, k in known.items() if y > january_titles.LIST_YEARS[-1] for t in k["titles"]}
            counts["carried" if title else "none"] += 1
    return counts
