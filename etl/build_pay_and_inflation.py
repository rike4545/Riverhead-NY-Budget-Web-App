#!/usr/bin/env python3
"""What each Town salary's job paid in 2009 and 2019, set beside what it pays in 2026.

Writes web/public/data/salary/pay-and-inflation.json for /pay-and-inflation/ and
the apps. The file holds pay as the record gives it, before inflation. The page
applies the price index (web/lib/inflation.ts) and the Bureau of Labor Statistics'
index of private-sector pay (web/public/data/private-pay.json), so a new month of
either needs no rebuild here.

Records used:
- the Town Board's January salary lists: 2018 to 2026 from the site's salary files
  (web/public/data/salary/authorized-YYYY.json), and 2009 to 2017, with who is who
  across all of them, from job_records.py;
- the salaries proposed for 2027 in the draft agenda for January 5, 2027
  (etl/salary_draft_2027.py);
- the civilian contract's step tables, and the hours a week payroll has each person
  on (etl/pay_scale.py), for the pay scale and the hourly rates;
- the union contracts and the pay they set, from the Board's agenda packets
  (etl/data/salary/union-contracts-excerpt.txt), with the 2026 to 2029 civilian
  terms from web/lib/raises-2027.ts.

WHY THE JOB-BY-JOB PART STARTS IN 2019. A January list shows the pay in force that day, and three
of them missed a raise that was approved later and dated back:
- January 2018, police: their contract had run out at the end of 2015. The next
  one, for 2016 to 2020, was approved in October 2018, so the 2018 list still has
  2015 pay. Four raises land at once on the January 2019 list. Starting from 2018
  would make police pay look level with prices when it has fallen behind.
- January 2019, civilians: the 2019 to 2022 contract was approved that July.
- January 2023, civilians and officers: approved in March and in August.
2019 is the first year every unit's settled pay is known. settled() puts the two
later gaps right.

SINCE 2009. Many people were hired long before 2019, so each person's own first
salary comes from the January 2009 list on ("began"), and "long" follows a few
jobs from 2009. The January 2009 list was already at that year's pay: the civilian
contract for 2008 to 2010 (Resolution 2009-363) raises every step 3.8% in each of
the three years, and the 2010 list is exactly 3.8% above the 2009 one. Officers'
pay went up 4% on the 2010 list and 4% on the 2011 one. The 2016 to 2018 lists
have police at 2015 pay, as above, so the first pay of an officer hired in those
years is what the list gave that January, before the back pay.

HOW A CIVILIAN STEP IS CARRIED BACK. The lists give a group and step for each
person ("9/11") but not which of the four schedules it is on. Every step moves by
the same terms each year, though: comparing the same title and step from one list
to the next gives the raise to the cent (CSEA, checked in checks()). So a 2026
salary is walked back through those raises to 2019. A second test does not use
the raises at all: steps in a group are evenly spaced, so the 2019 pay has to sit
on the line through the group's other entries on the 2018 and 2019 lists. The same
walk goes on to 2009 through LISTED_RAISES, which reproduce every matching title
and step on the lists of 2009 to 2018 to within 2 cents (checks_before()).
"""
from __future__ import annotations

import collections
import itertools
import json
import re
from pathlib import Path

import job_records
import pay_scale
import salary_draft_2027 as draft
from salary_rows_missed import MISPRINTS as MISPRINTS_OF_NAMES

ROOT = Path(__file__).resolve().parent.parent
LISTS = ROOT / "web/public/data/salary"
OUT = LISTS / "pay-and-inflation.json"

FIRST, START, NOW = 2009, 2019, 2026
YEARS = range(2018, NOW + 1)
MIN_ANNUAL = 20_000  # below this a line is a part-time stipend, not a salary
CENTS = 0.35  # a carried step is within 3 cents of the next list, but for two on the 2025 list, off by 11 and 30 cents

# The civilian (CSEA) raises: every step rises by the percentage, then by the flat
# amount. 2019 to 2025 are what the lists and the Board's dated appointments show;
# 2026 is the contract's own Article 15(2) (CSEA_TERMS in web/lib/raises-2027.ts).
CSEA = {2019: (1.25, 0), 2020: (1, 0), 2021: (1, 0), 2022: (0.25, 0), 2023: (5, 1500), 2024: (2, 0), 2025: (2, 0), 2026: (2, 1500)}
# The same contract's terms for 2027, which the draft 2027 lists match to the cent.
CSEA_NEXT = (2.5, 1000)
# What each January list added to the one before it, from 2010 to 2018, in percent. A list not here added nothing. 2010 is the
# contract's own figure (2009-363, article XVI). The 2015 to 2018 contract was approved in November 2016, so 2017 has two years' raises.
LISTED_RAISES = {2010: [3.8], 2013: [1], 2014: [1.5], 2017: [0.75, 0.75], 2018: [0.75]}
MISPRINTS = {("Automotive Equipment Operator", "6/4", 2011): 44_730.63}  # printed $44,703.63 in 2011, and $44,730.63 the years on each side

# Officers climb seven steps. These are the 2019 list's seven rates and the 2023
# to 2026 contract's schedule, Appendix B, which the 2026 list exceeds by the
# body-camera money: $2,000 put into base pay for 2025, raised 2.5% with the rest,
# and $500 more for 2026.
STEPS = ["Academy", "1st year", "2nd year", "3rd year", "4th year", "5th year", "Top step"]
OFFICER_2019 = [44_257.77, 57_669.36, 71_080.95, 84_492.53, 97_904.12, 111_315.70, 124_727.29]
OFFICER_CONTRACT = {
    2023: [49_540.66, 64_553.14, 79_565.62, 94_578.10, 109_590.57, 124_603.05, 139_615.53],
    2024: [50_779.18, 66_166.97, 81_554.76, 96_942.55, 112_330.34, 127_718.13, 143_105.92],
    2025: [52_048.66, 67_821.14, 83_593.63, 99_366.11, 115_138.60, 130_911.08, 146_683.57],
    2026: [53_349.88, 69_516.67, 85_683.47, 101_850.27, 118_017.06, 134_183.86, 150_350.66],
}
SERGEANT_CONTRACT = {2023: 164_549.37, 2024: 167_840.35, 2025: 174_553.97, 2026: 185_027.21}
CAMERA = {"PBA": round(2000 * 1.025 + 500, 2), "SOA": round(2000 * 1.06 + 500, 2)}
# 2027, from the contract approved on November 17, 2026 (web/lib/police-stipulations-2027.ts).
OFFICER_NEXT = [58_496.13, 75_269.17, 92_042.23, 108_815.28, 125_588.34, 142_361.38, 159_134.43]

# Managers' pay is set one person at a time, so a title is compared only when one
# person held it in 2019. 2026 title: 2019 title.
MANAGERS = {
    "Assistant Wastewater Dist. Super.": "Assistant Wastewater Dist. Super.",
    "Asst Water Dist Superintendent Type I B": "Assistant Water Dist Superintendent",
    "Chief Accountant": "Chief Accountant",
    "Community Dev Admin": "Community Dev Admin",
    "Deputy Highway Superintendent": "Deputy Super. Of Highway",
    "Deputy Tax Receiver": "Deputy Tax Receiver",
    "Legislative Secretary": "Legislative Secretary",
    "Principal Accountant": "Principal Accountant",
    "Secretary": "Secretary",
    "Senior Citizens Program Director": "Sr. Citizen Program Director",
    "Superintendent of Recreation I": "Superintendent of Recreation I",
    "Town Attorney": "Town Attorney",
    "Town Budget Officer": "Budget Officer",
    "Town Engineer": "Town Engineer",
    "Town Personnel Officer": "Town Personnel Officer",
    "Wastewater Dist. Super.": "Wastewater Dist. Super.",
    "Water District Superintendent Type I B": "Water Dist Superintendent",
}
NEW_TITLE = "The 2019 list has no such title."
OFF_THE_SCALE = "On the union’s pay scale in 2019; its pay is now set on its own."
NOT_COMPARED = {
    "Assistant Superintendent of Recreatiob": OFF_THE_SCALE,
    "Payroll Supervisor": OFF_THE_SCALE,
    "Deputy Town Attorney": "Three people held this title in 2019, at three salaries.",
    "Deputy Town Clerk": NEW_TITLE,
    "Deputy Town Supervisor": NEW_TITLE,
    "Network and Systems Coordinator": NEW_TITLE,
    "Network and Systems Specialist II; Acting Deputy": OFF_THE_SCALE,
    "Personnel Assistant": NEW_TITLE,
    "Senior Purchasing Agent": NEW_TITLE,
}
MOVED_GROUP = "Moved to a different pay group since 2019."

# Titles as a reader would write them.
TIDY = {
    "Administrative Assistant (HWY)": "Administrative Assistant, Highway",
    "Assessor, Chairperson": "Assessor, chair",
    "Assistant Superintendent of Recreatiob": "Assistant Superintendent of Recreation",
    "Assistant Wastewater Dist. Super.": "Assistant Wastewater District Superintendent",
    "Asst Community Dev Project Super": "Assistant Community Development Project Supervisor",
    "Asst Water Dist Superintendent Type I B": "Assistant Water District Superintendent",
    "Captain": "Police Captain",
    "Chief": "Chief of Police",
    "Community Dev Admin": "Community Development Administrator",
    "Construction Equip Operator": "Construction Equipment Operator",
    "Councilman": "Council member",
    "Councilwoman": "Council member",
    "Detective Grade I": "Detective, grade I",
    "Detective Grade II": "Detective, grade II",
    "Detective Grade III": "Detective, grade III",
    "Justice Court Clerk- Spanish Speaking": "Justice Court Clerk, Spanish speaking",
    "Lieutenant": "Police Lieutenant",
    "Maintenance Mechanic IV HWY": "Maintenance Mechanic IV, Highway",
    "Network and Systems Specialist II; Acting Deputy": "Network and Systems Specialist II, acting deputy",
    "Ordinance Inspector- Spanish Speaking": "Ordinance Inspector, Spanish speaking",
    "Ordinance Inspector-Spanish Speaking": "Ordinance Inspector, Spanish speaking",
    "Secretary": "Secretary, Supervisor’s office",
    "Sergeant": "Police Sergeant",
    "Sr Waste Water Trmt Plant Operator IIIA": "Senior Wastewater Treatment Plant Operator IIIA",
    "Sr Water Trt. Plant Operator IIB": "Senior Water Treatment Plant Operator IIB",
    "Sr. Account Clerk": "Senior Account Clerk",
    "Sr. Building Inspector": "Senior Building Inspector",
    "Sr. Office Assistant": "Senior Office Assistant",
    "Sr. Wastewater Treatment Plant Operator 3A": "Senior Wastewater Treatment Plant Operator IIIA",
    "Sr. Water Treatment Plant Operator Type I B": "Senior Water Treatment Plant Operator IB",
    "Superintendent of Hwys": "Superintendent of Highways",
    "Superintendent of Recreation I": "Superintendent of Recreation",
    "Wastewater Dist. Super.": "Wastewater District Superintendent",
    "Wastewater Tmt Plant Oper II": "Wastewater Treatment Plant Operator II",
    "Wastewater Treatment Plant Operator 3A": "Wastewater Treatment Plant Operator IIIA",
    "Wastewater Trt Plnt Operator Trainee": "Wastewater Treatment Plant Operator Trainee",
    "Water District Superintendant Type I B": "Water District Superintendent",
    "Water District Superintendent Type I B": "Water District Superintendent",
    "Water Treatment Plant Operator Type II B": "Water Treatment Plant Operator IIB",
}
# Two people the 2026 list and the 2027 draft have under different surnames.
SAME_NEXT = {"Froelich, Shaye-Ann": "Cassara, Shaye-Ann", "Pilo, Victoria": "Ceru, Victoria"}

ELECTED = {
    "Assessor", "Assessor, Chairperson", "Councilman", "Councilwoman", "Receiver of Taxes",
    "Superintendent of Hwys", "Town Clerk", "Town Justice", "Town Supervisor",
}
SUPERVISOR_NOTE = {"office": 118_919, "text": "The office’s salary for 2026 is $118,919. The Supervisor took $110,000."}

EXCERPT = "etl/data/salary/union-contracts-excerpt.txt"
# "event", "file" and "page" find the words in the Town's portal: the meeting, its agenda packet and the packet's page.
CONTRACTS = [
    {"union": "CSEA", "years": "2008 to 2010", "resolution": "2009-363", "approved": "2009-04-21", "event": 2205, "file": 4085, "page": 40,
     "words": "Effective January 1, 2010, each step of the 2009 salary schedule shall be increased 3.8%.",
     "did": "Civilian staff: 3.8% in each of the three years."},
    {"union": "CSEA", "years": "2015 to 2018", "resolution": "2016-856", "approved": "2016-11-15", "event": 3957, "file": 6775, "page": 76,
     "words": "hereby ratifies and approves the 2015-2018 Memorandum of Agreement",
     "did": "Civilian staff: two raises of 0.75% arrived together on the January 2017 list, and another on the 2018 one."},
    {"union": "PBA", "years": "2016 to 2020", "resolution": "2018-789", "approved": "2018-10-16", "event": 3675, "file": 6373, "page": 32,
     "words": "for the contract period January 1, 2016 through December 31, 2020",
     "did": "Officers and detectives. Four raises, for 2016 to 2019, arrived together on the January 2019 list; 1.5% followed in 2020."},
    {"union": "CSEA", "years": "2019 to 2022", "resolution": "2019-531", "approved": "2019-07-02", "event": 2795, "file": 4990, "page": 87,
     "words": "for the contract period January 1, 2019 through December 31, 2022",
     "did": "Civilian staff: 1.25%, 1%, 1% and 0.25%."},
    {"union": "PBA and SOA", "years": "2021 and 2022", "resolution": "2020-519 and 2020-520", "approved": "2020-10-06", "event": 3610, "file": 6281, "page": 106,
     "words": "for the contract period January 1, 2021 through December 31, 2022",
     "did": "All police below captain: 2% and 2%."},
    {"union": "CSEA", "years": "2023 to 2025", "resolution": "2023-235", "approved": "2023-03-22", "event": 1924, "file": 3665, "page": 176,
     "words": "hereby ratifies and approves the 2023-2025 Memorandum of Agreement",
     "did": "Civilian staff: 5% plus $1,500, then 2% and 2%."},
    {"union": "PBA", "years": "2023 to 2026", "resolution": "2023-592", "approved": "2023-08-01", "event": 3023, "file": 5350, "page": 215,
     "words": "Effective January 1, 2023, the base salary rates will be increased by 6%",
     "did": "Officers and detectives: 6%, then 2.5% a year."},
    {"union": "SOA", "years": "2023 to 2026", "resolution": "2023-933", "approved": "2023-12-19", "event": 4258, "file": 7251, "page": 171,
     "words": "Effective July 30, 2023, the January 1, 2022 salary schedules for Sergeant, Detective Sergeant and Lieutenant will be increased by 6%",
     "did": "Sergeants and lieutenants: 6% in July 2023, then 2%, 4% and 6%."},
    {"union": "PBA and SOA", "years": "2025 to 2027", "resolution": "2025-674", "approved": "2025-08-05", "event": 7, "file": 230, "page": 255,
     "words": "receive $2,000 (prorated for the 2025 calendar year) to be incorporated into base salary",
     "did": "For wearing body cameras: $2,000 in base pay for 2025, $500 more for 2026 and $500 more for 2027."},
]

STEP = re.compile(r"(\d+)/(?:(\d+)(A?)|(P))$")
ABBREVIATIONS = [
    (r"\bsr\b\.?", "senior"), (r"\bass'?t\b\.?", "assistant"), (r"\bmaint\b\.?", "maintenance"), (r"\bmech\b\.?", "mechanic"),
    (r"\bequip\b\.?", "equipment"), (r"\boper\w*\b", "operator"), (r"\bwtr\b", "water"), (r"\bt(?:rt|mt|rmt)\b\.?", "treatment"),
    (r"\b(?:waste water|ww)\b", "wastewater"), (r"\bplnt\b", "plant"), (r"\b3a\b", "iiia"),
    (r"\btypist\b", ""), (r"[^a-z0-9 ]", " "), (r"\s+", " "),
]


def clean(title: str) -> str:
    """'Sr. Maint. Mechanic' and 'Senior Maintenance Mechanic' are one title."""
    t = title.lower()
    for pattern, word in ABBREVIATIONS:
        t = re.sub(pattern, word, t)
    return t.strip()


def grade(rec: dict) -> str | None:
    g = (rec.get("grade") or "").strip()
    return g if STEP.match(g) else None


CALVERTON = "Calverton Sewer Superintendent"


def salaries(year: int) -> list[dict]:
    """Every yearly salary of $20,000 or more on a January list, each with the person it belongs to and the job it is for.

    'title' is what the list prints, "H.E.O" in one year and "Heavy Equipment Operator" in another, and 'job' is one name for both.
    """
    doc = json.loads((LISTS / f"authorized-{year}.json").read_text())
    jobs = {(r["person"], r["amount"]): r["title"] for r in job_records.rows() if r["year"] == year}
    # The 2024 list gives one part-timer an hourly rate as well as a yearly figure; hourly pay is left out.
    kept = [{**r, "job": jobs[r["person"], r["annual"]]} for r in doc["records"] if not r["isStipend"] and not r["hourly"] and r["group"] != "Boards"]
    # The sewer superintendent's 2018 and 2019 pay is in two parts, the second for the Calverton sewer. One salary since.
    for part in [r for r in kept if r["title"] == CALVERTON]:
        main = next(r for r in kept if r["person"] == part["person"] and r is not part)
        main["annual"] = round(main["annual"] + part["annual"], 2)
        kept.remove(part)
    return [r for r in kept if r["annual"] >= MIN_ANNUAL]


def paid_for(person: str, title: str, job: str, step: str | None) -> str:
    """The title for a salary: the list's, unless it still prints an old one beside the new job's pay.

    Robert Tedesco's vote (2025-29) made him a Construction Equipment Operator in group 9. The 2026 list pays him in group 9 and
    prints "Heavy Equipment Operator", a job in group 7. Where the list has the old job's pay too, its title stands.
    """
    late = job_records.behind().get((person, NOW))
    if not late or not step or job != late["printed"]:
        return title
    vote = next(c for c in job_records.changes_by_person()[person] if c["resolution"] == late["resolution"] and c["to"] == late["held"])
    return late["held"] if (vote.get("step") or "").split("/")[0] == step.split("/")[0] else title


def began(person: str) -> dict | None:
    """Someone's first yearly salary of $20,000 or more on a January list, from 2009 on: the year, the pay the list gives and the job."""
    for year, lines in sorted(job_records.by_person()[person].items()):
        yearly = [r for r in lines if r["per"] == "year" and r["group"] != "Boards" and not r["since"]]
        if yearly and (main := job_records.main_line(yearly))["amount"] >= MIN_ANNUAL:
            pay = main["amount"] + sum(r["amount"] for r in yearly if r["title"] == CALVERTON)
            return {"year": year, "pay": round(pay, 2), "title": main["title"]}
    return None


def hired() -> dict[str, str]:
    """The hire date in payroll for each person it has, from the latest year that gives one."""
    people = job_records.payroll_names()
    rows = json.loads((ROOT / "web/public/data/payroll/records.json").read_text())["records"]
    return {people[r["n"]]: r["h"] for r in sorted(rows, key=lambda r: r["y"]) if r.get("h") and r["n"] in people}


def is_officer(rec: dict) -> bool:
    """In the police union that signed late in 2018 and 2023: officers and detectives."""
    return bool(re.match(r"(Police Officer|Detective Grade)", rec["title"]))


def is_police(rec: dict) -> bool:
    return is_officer(rec) or rec["title"] in ("Detective Sergeant", "Detective -Sergeant", "Sergeant", "Lieutenant", "Captain", "Chief")


def raise_by(pay: float, terms: tuple[float, float]) -> float:
    return pay * (1 + terms[0] / 100) + terms[1]


def settled(rec: dict, year: int) -> float:
    """A January salary with any raise for the same year that was approved later."""
    if grade(rec) and year in (2019, 2023):
        return round(raise_by(rec["annual"], CSEA[year]), 2)
    if is_officer(rec) and year == 2023:
        return round(rec["annual"] * 1.06, 2)
    return rec["annual"]


def step_pay(pay_now: float) -> dict[int, float]:
    """One civilian step's settled pay in every year from START, walked back from NOW."""
    out = {NOW: pay_now}
    for y in range(NOW, START, -1):
        pct, flat = CSEA[y]
        out[y - 1] = (out[y] - flat) / (1 + pct / 100)
    return {y: round(v, 2) for y, v in sorted(out.items())}


def listed_before(pay_start: float) -> dict[int, float]:
    """One civilian step's pay on each January list before START, walked back from its settled pay in START."""
    pay = pay_start / (1 + CSEA[START][0] / 100)  # the January 2019 list came before that year's raise, so it matches 2018's
    out = {}
    for y in range(START - 1, FIRST - 1, -1):
        out[y] = round(pay, 2)
        for percent in LISTED_RAISES.get(y, []):
            pay /= 1 + percent / 100
    return dict(sorted(out.items()))


def checks_before() -> list[dict]:
    """The raises before START against the lists: every title and step on two lists running, 2009 to 2018."""
    cells: dict[int, dict] = {}
    for y in range(FIRST, START):
        seen = collections.defaultdict(set)
        for r in job_records.rows():
            if r["year"] == y and r["per"] == "year" and STEP.match(r["step"]):
                seen[(clean(r["title"]), r["step"])].add(MISPRINTS.get((r["title"], r["step"], y), r["amount"]))
        cells[y] = {k: min(v) for k, v in seen.items() if len(v) == 1}
    out = []
    for y in range(FIRST + 1, START):
        both = set(cells[y - 1]) & set(cells[y])
        up = 1.0
        for percent in LISTED_RAISES.get(y, []):
            up *= 1 + percent / 100
        out.append({"list": y, "matched": len(both), "largestMiss": round(max(abs(cells[y - 1][k] * up - cells[y][k]) for k in both), 2)})
    return out


def longer(rows: list[dict], own: dict[str, dict[int, float]]) -> dict:
    """A few jobs' pay on every list since 2009: the 2026 civilian jobs at the same steps, and four posts. Settled from START on."""
    before = [listed_before(step_pay(r["pay"])[START]) for r in rows if r["kind"] == "civilian" and r["then"]]
    series = {"civilian": {y: round(sum(b[y] for b in before), 2) for y in range(FIRST, START)}}
    posts = {"officer": {"Police Officer"}, "sergeant": {"Police Sergeant"}, "council": {"Councilman", "Councilwoman"}, "supervisor": {"Town Supervisor"}}
    for name, titles in posts.items():
        series[name] = {y: max(r["amount"] for r in job_records.rows() if r["year"] == y and r["title"] in titles and r["per"] == "year") for y in range(FIRST, NOW + 1)}
    # The office's 2026 salary, not the lower one the Supervisor took (SUPERVISOR_NOTE).
    series["supervisor"][NOW] = SUPERVISOR_NOTE["office"]
    for name, settled_pay in own.items():
        series[name] = {**series.get(name, {}), **settled_pay}
    return {
        "first": FIRST,
        "series": [{"id": k, "pay": {str(y): v[y] for y in range(FIRST, NOW + 1)}} for k, v in series.items()],
        "raises": [{"list": y, "percent": p} for y, p in LISTED_RAISES.items()],
        "checked": checks_before(),
    }


def checks(lists: dict[int, list[dict]]) -> dict:
    """The raises against the lists: every title and step on two lists running."""
    cells = {}
    for y, rows in lists.items():
        seen = collections.defaultdict(set)
        for r in rows:
            if grade(r):
                seen[(clean(r["job"]), grade(r))].add(r["annual"])
        cells[y] = {k: min(v) for k, v in seen.items() if len(v) == 1}
    # What one January list should show, given the one before and the raises between
    # them. A raise approved after a list came out shows up on the next one.
    listed = {2019: [], 2020: [2019, 2020], 2021: [2021], 2022: [2022], 2023: [], 2024: [2023, 2024], 2025: [2025], 2026: [2026]}
    out = []
    for y, raises in listed.items():
        both = sorted(set(cells[y - 1]) & set(cells[y]))
        worst = 0.0
        for k in both:
            pay = cells[y - 1][k]
            for r in raises:
                pay = raise_by(pay, CSEA[r])
            worst = max(worst, abs(pay - cells[y][k]))
        out.append({"list": y, "matched": len(both), "largestMiss": round(worst, 2)})
    return {"lists": out}


def on_the_line(rec: dict, then: float, old: dict[int, set]) -> bool:
    """Does the carried-back pay sit on the line through its group's 2018 and 2019 entries?"""
    group, step, a, probation = STEP.match(grade(rec)).groups()
    listed = then / (1 + CSEA[2019][0] / 100)  # the January 2019 list came before that year's raise
    points = old[int(group)]
    at = None if probation else 2 * int(step) + bool(a)
    if any(h == at and abs(p - listed) < 1 for h, p in points):
        return True
    if at is None:
        return False
    others = [(h, p) for h, p in points if h is not None and h != at]
    return any(h1 != h2 and abs(p1 + (p2 - p1) * (at - h1) / (h2 - h1) - listed) < 1.5
               for (h1, p1), (h2, p2) in itertools.combinations(others, 2))


def step_name(g: str) -> str:
    return "Group " + g.replace("/P", ", starting step").replace("/", ", step ")


def kind_of(title: str, g: str | None) -> str:
    if g:
        return "civilian"
    if is_police({"title": title}):
        return "police"
    return "elected" if title in ELECTED else "manager"


class Weeks:
    """How many hours a week each salary is for: 35, 40, or None where no record says or the job has no set hours."""

    def __init__(self, latest: list[dict]):
        self.payroll = pay_scale.weeks()
        # A name can be spelled otherwise in payroll, so each person's names there count too.
        for name, person in job_records.payroll_names().items():
            for r in latest:
                if r["person"] == person and draft.key(name) in self.payroll:
                    self.payroll.setdefault(draft.key(r["name"]), self.payroll[draft.key(name)])
        self.titles: dict[str, set[int]] = collections.defaultdict(set)
        for r in latest:
            week = self.payroll.get(draft.key(r["name"]))
            if week and grade(r):
                self.titles[clean(r["job"])].add(week)
        split = [t for t, w in self.titles.items() if len(w) > 1]
        if split:
            raise SystemExit(f"payroll has these titles on both work weeks: {split}")

    def of(self, name: str, title: str, kind: str, schedule: str | None) -> int | None:
        if kind == "elected" or title in ("Chief", "Captain"):
            return None  # no set hours: elected, or a department head by payroll's class
        if kind == "police":
            return 40  # payroll: "PBA 8-40", "PBA 10-40" and the same for superior officers
        own = self.payroll.get(draft.key(name))
        if kind == "manager":
            return own
        # Someone hired since the last payroll file has the week of others in the title, or of the pay schedule.
        return own or next(iter(self.titles.get(clean(title), ())), None) or pay_scale.SCHEDULES[schedule]["week"]


def proposed(latest: list[dict], weeks: Weeks) -> tuple[dict, list]:
    """The draft 2027 lists beside the 2026 one: a block for the page, and the same job's draft pay for each 2026 salary."""
    found = [{**r, "name": MISPRINTS_OF_NAMES.get(r["name"], r["name"])} for r in draft.lists()]  # the draft prints the same misspellings
    now = {draft.key(SAME_NEXT.get(n, n)): r for r in latest for n in [r["name"]]}
    people = {}
    for r in found:
        k = draft.key(SAME_NEXT.get(r["name"], r["name"]))
        if k in people:
            raise SystemExit(f"{r['name']} is on the draft lists twice")
        people[k] = {**r, "raised": None, "raise": None}
    # A person can be in two of the raises. The higher one is where the pay ends up.
    extra = draft.raises()
    for x in extra:
        name = next((SAME_NEXT[n] for n in SAME_NEXT if draft.key(n) == draft.key(x["name"])), x["name"])
        p = people[draft.key(name)]
        if x["annual"] <= p["annual"]:
            raise SystemExit(f"{x['item']}: {x['name']}'s raise is not above the list's ${p['annual']:,.2f}")
        if p["raised"] is None or x["annual"] > p["raised"]:
            p.update(raised=x["annual"], **{"raise": x["item"]})

    # What the same job pays on the draft lists.
    police = collections.defaultdict(set)
    elected = collections.defaultdict(set)
    for p in people.values():
        (police if is_police(p) else elected)[p["title"]].add(p["annual"])
    jobs = []
    for r in latest:
        title, k = r["title"], draft.key(r["name"])
        kind = kind_of(title, grade(r))
        if kind == "civilian":
            pay = round(raise_by(r["annual"], CSEA_NEXT), 2)
        elif title == "Police Officer":
            pay = OFFICER_NEXT[min(range(7), key=lambda i: abs(OFFICER_CONTRACT[NOW][i] + CAMERA["PBA"] - r["annual"]))]
        elif kind == "police":
            pay = (max if r["annual"] == max(x["annual"] for x in latest if x["title"] == title) else min)(police[title])
        elif kind == "elected":
            (pay,) = elected[title]
        else:
            # One person at a time: only someone who keeps the title has the job's pay to compare.
            p = people.get(k)
            pay = p["annual"] if p and TIDY.get(p["title"], p["title"]) == TIDY.get(title, title) else None
        jobs.append(pay)

    def row(k, p) -> dict:
        title = paid_for(now[k]["person"], p["title"], p["title"], p["grade"]) if k in now else p["title"]
        kind = kind_of(title, p["grade"])
        schedule = pay_scale.find(p["grade"], p["annual"], draft.SOURCE["year"]) if p["grade"] else None
        return {
            "name": job_records.capitals(p["name"], now[k]["person"]) if k in now else p["name"],
            "title": TIDY.get(title, title),
            "step": step_name(p["grade"]) if p["grade"] else STEPS[OFFICER_NEXT.index(p["annual"])] if p["title"] == "Police Officer" else None,
            "kind": kind,
            "scale": schedule,
            "week": weeks.of(SAME_NEXT.get(p["name"], p["name"]), title, kind, schedule),
            "was": now[k]["annual"] if k in now else None,
            "list": p["annual"],
            "raised": p["raised"],
            "raise": p["raise"],
        }

    groups = [{"item": item, "group": name, "page": page, "people": sum(x["item"] == item for x in extra)} for item, (name, page, _, _) in draft.GROUPS.items()]
    block = {
        **draft.SOURCE,
        "excerpt": draft.EXCERPT,
        "civilian": {"percent": CSEA_NEXT[0], "flat": CSEA_NEXT[1]},
        "lists": [{"item": item, "list": name, "page": page, "salaries": sum(r["item"] == item for r in found)} for item, (name, page, _) in draft.LISTS.items()],
        "raises": {"one": [{"item": i, "page": page} for i, (page, _) in draft.SINGLE.items()], "groups": groups, "people": sum(p["raised"] is not None for p in people.values()), "why": draft.WHY},
        "salaries": [row(k, p) for k, p in sorted(people.items(), key=lambda kp: kp[1]["name"])],
    }
    return block, jobs


def build() -> dict:
    lists = {y: salaries(y) for y in YEARS}
    first_list, latest = lists[START], lists[NOW]
    by_title = collections.defaultdict(list)
    for r in first_list:
        by_title[r["title"]].append(r)

    # The pay group each civilian title had when the comparison starts.
    groups = collections.defaultdict(set)
    old = collections.defaultdict(set)
    for r in lists[START - 1] + first_list:
        if grade(r):
            group, step, a, probation = STEP.match(grade(r)).groups()
            groups[clean(r["job"])].add(group)
            old[int(group)].add((None if probation else 2 * int(step) + bool(a), r["annual"]))

    people = {y: {r["person"]: r for r in rows} for y, rows in lists.items()}
    hire = hired()
    officer_now = [round(p + CAMERA["PBA"], 2) for p in OFFICER_CONTRACT[NOW]]

    rows, confirmed, tested = [], 0, 0
    latest = sorted(latest, key=lambda r: r["name"])
    for r in latest:
        title = paid_for(r["person"], r["title"], r["job"], grade(r))
        if title != r["title"]:
            r.update(title=title, job=title)
    weeks = Weeks(latest)
    coming, jobs_next = proposed(latest, weeks)
    for r, job_next in zip(latest, jobs_next):
        title, pay = r["title"], r["annual"]  # already the job the pay is for (paid_for)
        then, note, step = None, None, None
        if grade(r):
            kind = "civilian"
            group = grade(r).split("/")[0]
            step = step_name(grade(r))
            was = groups.get(clean(r["job"]))
            if was and group not in was:
                note = MOVED_GROUP
            else:
                then = step_pay(pay)[START]
            tested += 1
            confirmed += on_the_line(r, step_pay(pay)[START], old)
        elif is_police(r):
            kind = "police"
            if title == "Police Officer":
                i = min(range(7), key=lambda i: abs(officer_now[i] - pay))
                if abs(officer_now[i] - pay) > 0.02:
                    raise SystemExit(f"{r['name']}: ${pay:,.2f} is on no step of the 2026 officer schedule")
                then, step = OFFICER_2019[i], STEPS[i]
            else:
                was_title = "Detective -Sergeant" if title == "Detective Sergeant" else title
                held = {x["annual"] for x in by_title[was_title]}
                then = max(held)  # a new sergeant is paid less for the first year; the full rate is the higher
        elif title in ELECTED:
            kind = "elected"
            held = {x["annual"] for x in first_list if x["title"] in ELECTED and clean(x["title"]).replace("councilwoman", "councilman") == clean(title).replace("councilwoman", "councilman")}
            if len(held) != 1:
                raise SystemExit(f"{title}: {len(held)} salaries on the {START} list")
            then = held.pop()
            if title == "Town Supervisor":
                note = SUPERVISOR_NOTE["text"]
        elif title in MANAGERS:
            kind = "manager"
            held = by_title[MANAGERS[title]]
            if len(held) != 1:
                raise SystemExit(f"{title}: {len(held)} people held it on the {START} list")
            then = held[0]["annual"]
        elif title in NOT_COMPARED:
            kind, note = "manager", NOT_COMPARED[title]
        else:
            raise SystemExit(f"{r['name']}, {title}: not on the pay scale, and in neither MANAGERS nor NOT_COMPARED")

        who = r["person"]
        since = next((y for y in range(START, NOW) if who in people[y]), None)
        first = None
        if since:
            was = people[since][who]
            first = {"year": since, "pay": settled(was, since),
                     "same": clean(was["job"]) == clean(r["job"]) and grade(was) == grade(r) and (title != "Police Officer" or since == START and abs(was["annual"] - OFFICER_2019[-1]) < 0.02)}
        own = {str(y): settled(people[y][who], y) for y in range(START, NOW) if who in people[y]} | {str(NOW): pay}
        start = began(who)
        if start and start["year"] >= START:
            start = {**start, "year": since, "pay": first["pay"]} if since else None
        if kind != kind_of(title, grade(r)):
            raise SystemExit(f"{r['name']}, {title}: {kind} here, {kind_of(title, grade(r))} in the 2027 comparison")
        schedule = pay_scale.find(grade(r), pay, NOW) if grade(r) else None
        rows.append({"name": r["name"], "person": who, "title": TIDY.get(title, title), "step": step, "kind": kind, "scale": schedule, "week": weeks.of(r["name"], title, kind, schedule), "pay": pay,
                     "then": then, "next": job_next, "note": note, "first": first, "hired": hire.get(who), "began": start, "own": own})

    # The same civilian steps, every year: what the compared jobs would have cost.
    scale = [step_pay(r["pay"]) for r in rows if r["kind"] == "civilian" and r["then"]]
    top = {y: max(x["annual"] for x in lists[y] if x["title"] == "Police Officer") for y in range(START, NOW + 1)}
    top[2023] = OFFICER_CONTRACT[2023][-1]
    sergeant = {y: max(x["annual"] for x in lists[y] if x["title"] == "Sergeant") for y in range(START, NOW + 1)}
    council = {y: max(x["annual"] for x in lists[y] if x["title"] in ("Councilman", "Councilwoman")) for y in range(START, NOW + 1)}

    # The first and last years only: nothing on the page needs the totals between them.
    whole = [{"year": y, "salaries": len(lists[y]), "pay": round(sum(settled(r, y) for r in lists[y]), 2)} for y in (START, NOW)]

    return {
        "title": "Town salaries in 2019 and 2026, before inflation",
        "start": START,
        "now": NOW,
        "source": "Riverhead Town Board: January salary lists, 2009 to 2026, and union contracts",
        "note": (
            "Pay is each job's yearly base salary, without overtime, longevity or other pay, and nothing here is adjusted "
            "for inflation. 'then' is what the same step, rank, office or title paid in 2019, with the raises approved "
            "later that year. 'first' is the person's own first salary on a January list from 2019 on, and 'own' every one since. "
            "'began' is the first since 2009, as that January's list gives it, and 'hired' the hire date in payroll. "
            "'long' follows a few jobs from 2009, and has the raises on the January lists of 2010 to 2018. "
            "'next' is what the draft agenda for January 5, 2027 would pay the same job in 2027, before any vote. "
            "'scale' is the civilian pay schedule the salary is on, and 'week' the hours a week it is for, where a record says."
        ),
        "raises": [{"year": y, "percent": p, "flat": f} for y, (p, f) in CSEA.items()],
        "checked": {**checks(lists), "carriedBack": tested, "confirmed": confirmed},
        "contracts": CONTRACTS,
        "excerpt": EXCERPT,
        "supervisor": SUPERVISOR_NOTE,
        "series": [
            {"id": "civilian", "jobs": len(scale), "pay": {str(y): round(sum(s[y] for s in scale), 2) for y in range(START, NOW + 1)}},
            {"id": "officer", "pay": {str(y): v for y, v in top.items()}},
            {"id": "sergeant", "pay": {str(y): v for y, v in sergeant.items()}},
            {"id": "council", "pay": {str(y): v for y, v in council.items()}},
        ],
        "long": longer(rows, {"civilian": {y: round(sum(s[y] for s in scale), 2) for y in range(START, NOW + 1)}, "officer": top, "sergeant": sergeant, "council": council}),
        "lists": whole,
        "hours": pay_scale.HOURS,
        "scale": {
            "link": pay_scale.SCALE["link"],
            "years": [NOW, *pay_scale.TERMS],
            "terms": [{"year": y, "percent": p, "flat": f} for y, (p, f) in pay_scale.TERMS.items()],
            "steps": pay_scale.STEPS,
            "schedules": pay_scale.SCALE["schedules"],
        },
        "next": coming,
        "salaries": rows,
    }


def main() -> None:
    doc = build()
    OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    rows = doc["salaries"]
    print(f"wrote {OUT.relative_to(ROOT)}: {len(rows)} salaries, {sum(r['then'] is not None for r in rows)} with the job's {START} pay, "
          f"{sum(r['first'] is not None for r in rows)} people on an earlier list; {doc['checked']['confirmed']} of "
          f"{doc['checked']['carriedBack']} civilian rates confirmed on the old lists")


if __name__ == "__main__":
    main()
