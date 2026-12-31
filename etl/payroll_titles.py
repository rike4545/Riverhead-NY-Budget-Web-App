"""Whose title is whose: the job titles /payroll/ shows.

The Town's payroll export has no titles for 2018 to 2021. From 2022 it has one a person, but it is the job held when the Town made
the file, not the job held that year: the 2022 and 2023 files agree for every person, and have a 2024 Town Engineer in the post in
2022. So the titles come from the Board's records of the year itself, in this order:

1. for anyone on the January salary list, that year's list and the votes that changed the job during the year (job_records.py);
2. for 2018 to 2021, the year's other resolutions, for people hired, appointed or named after the list:
   etl/data/salary/title-records.json, read from the Town Clerk's index of each year's resolutions and the resolutions themselves;
3. from 2022, the export's own title, for everyone the lists leave out;
4. the person's own title in another year, carried over only where the record supports it (carried()).

Someone who changed jobs in the year has each title, in order. From 2022 a title keeps the export's wording for the job, so that
counts by title still add up. parse_payroll.py calls fill(rows, identity). etl/test_payroll_titles.py checks the results.
"""
from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path

import job_records

ROOT = Path(__file__).resolve().parent.parent
RECORDS = ROOT / "etl/data/salary/title-records.json"
NO_TITLES = (2018, 2019, 2020, 2021)  # the years the export has no titles for

# The export's words for a job, where they are not simply the list's words shortened. A person can have either.
EXPORT_SAYS = {
    "Assessor": ("Member of Board Of Assessors",),
    "Assessor, Chairperson": ("Member of Board Of Assessors",),
    "Assistant Community Development Project Supervisor": ("Asst Community Dev Project Super",),
    # The Civil Service titles of the two sewer superintendents (Resolutions 2025-293 and 2025-429).
    "Assistant Wastewater District Superintendent": ("Sr Waste Water Trmt Plant Operator IIIA", "Wastewater Treatment Plant Op 4A"),
    "Wastewater District Superintendent": ("Wastewater Dist Superintendent Type II", "Sr. Wastewater Trmnt Plant Op 4A"),
    "Assistant Water District Superintendent": ("Asst Water Dist Superintendent Type I B",),
    "Water District Superintendent": ("Water District Superintendent Type I B",),
    "Bilingual Clerk": ("Clerk-Spanish Speaking",),
    "Spanish-Speaking Clerk": ("Clerk-Spanish Speaking", "Office Assistant - Spanish Speaking"),
    "Chief of Police": ("Police Chief III",),
    "Code Enforcement Officer": ("Code Enforce. Officer-Spanish Speaking",),
    "Code Enforcement Officer (Spanish-Speaking)": ("Code Enforce. Officer-Spanish Speaking", "Code Enforcement Officer"),
    "Community Development Administrator": ("Community Development Project Supervisor",),
    "Deputy Financial Administrator": ("Principal Accountant",),
    "Deputy Superintendent of Highways": ("Deputy Highway Superintendent",),
    "Fire Marshal": ("Fire Marshal I",),
    "Highway Maintenance Crew Leader": ("Highway Labor Crew Leader",),
    "Network and Systems Coordinator": ("Network & Systems Coordinator",),
    "Ordinance Inspector": ("Ordinance Inspector Spanish Speaking",),
    "Ordinance Inspector (Spanish-Speaking)": ("Ordinance Inspector Spanish Speaking",),
    "Part-Time Bilingual Clerk": ("Office Assistant - Spanish Speaking",),
    "Part-Time Clerk": ("Office Assistant",),
    "Part-Time Police Officer": ("Police Officer P/T Seasonal",),
    "Police Captain": ("Captain  Police-Towns and Village",),
    "Police Lieutenant": ("Lieutenant  Police-Towns and Village",),
    "Principal Clerk": ("Principal Office Assistant",),
    "Receiver of Taxes": ("Town Tax Receiver",),
    "Seasonal Traffic Control Officer": ("Traffic Control Officer-Seasonal",),
    "Seasonal Traffic Control Specialist": ("Traffic Control Officer-Seasonal",),
    "Senior Wastewater Treatment Plant Operator II": ("Senior Wastewater Trtmnt Plant Oper. II",),
    "Senior Wastewater Treatment Plant Operator IIA": ("Senior Wastewater Trtmnt Plant Oper. II",),
    "Senior Water Treatment Plant Operator IB": ("Sr Water Treamt Plant Operator Type I B",),
    "Town Board Coordinator": ("Legislative Secretary",),
    "Town Building and Planning Administrator": ("Town Building & Planning Administrator",),
    "Town Supervisor": ("Supervisor",),
    "Water Maintenance Crew Leader": ("Water District Maintenance Crew Leader",),
    "Water Treatment Plant Operator Trainee": ("Water Treatment Plant Oper Trainee",),
}
SEAT = re.compile(r"^(?:Member|Chair|Vice Chair)\b")
# The export names the board only for these two; it calls every other board member "Member of Appointed Board".
SEATS = {"Planning Board": "Member of Planning Board", "Zoning Board of Appeals": "Member of Zoning Board Of Appeals"}
# The export writes a call-in, part-time or temporary job like the full-time one.
KIND = re.compile(r"^(?:Part-Time|Temporary|Call-In|Seasonal) ")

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


def same_job(ours: str, export: str) -> bool:
    """Whether a title from the Board's records and one from the export name one job."""
    if export in EXPORT_SAYS.get(ours, ()) or SEAT.match(ours) and export.startswith("Member of"):
        return True
    # The export writes a part-time officer's title apart from a full-time officer's.
    return core(ours) == core(export) and not (ours == "Part-Time Police Officer" and export == "Police Officer")


@lru_cache(maxsize=1)
def records() -> tuple[dict, ...]:
    return tuple(json.loads(RECORDS.read_text(encoding="utf-8"))["records"])


def in_the_year(year: int, names: list[str]) -> dict[str, list[dict]]:
    """payroll name -> the jobs the year's other resolutions give, one entry a job, in the order the Board acted."""
    paid, out = set(names), defaultdict(list)
    for r in records():
        if r["year"] != year or r["name"] not in paid:
            continue
        one = out[r["name"]]
        # A call-in recreation aide on the year's pay list and again on the summer list has one job.
        if core(r["title"]) in {core(e["title"]) for e in one}:
            continue
        one.append({"title": r["title"], "resolution": r["resolution"], "appointed": r["basis"] == "appointment"})
    return dict(out)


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


class ExportWords:
    """The export's wording for a job from the lists. It writes some jobs one way for each department ("Maintenance Mechanic III HWY")."""

    def __init__(self, rows: list[dict]):
        self.by_dept, self.all = defaultdict(Counter), defaultdict(Counter)
        for r in rows:
            if r["year"] not in NO_TITLES and (r.get("title") or "").strip():
                self.by_dept[core(r["title"]), r.get("department")][r["title"]] += 1
                self.all[core(r["title"])][r["title"]] += 1

    def __call__(self, ours: str, department: str | None) -> str:
        if KIND.match(ours) and ours not in EXPORT_SAYS:
            return ours
        for words in EXPORT_SAYS.get(ours, ())[:1]:
            return words
        if SEAT.match(ours):
            return SEATS.get(ours.split(", ", 1)[-1], "Member of Appointed Board")
        found = self.by_dept.get((core(ours), department)) or self.all.get(core(ours))
        return found.most_common(1)[0][0] if found else ours

    def counted(self, title: str, department: str | None) -> str:
        """The title to count a job under. The export has one for a part-time, temporary or call-in job and the full-time one."""
        if not KIND.match(title):
            return title
        found = self.by_dept.get((core(title), department)) or self.all.get(core(title))
        return found.most_common(1)[0][0] if found else title


def fill_no_titles(rows: list[dict], year: int, held: dict, who: dict) -> tuple[int, int]:
    """2018 to 2021: the export has no titles, so each comes from the year's list and votes, or the year's other resolutions."""
    january = resolution = 0
    other = in_the_year(year, [r["name"] for r in rows])
    for r in rows:
        one, more = held.get(who.get(r["name"])), other.get(r["name"], [])
        if not one and not more:
            continue
        if one and one["january"]:
            titles, main, numbers, appointed = one["titles"] + one["second"], one["titles"], one["resolutions"], False
            r["_group"] = job_records.main_line(job_records.by_person()[who[r["name"]]][year])["group"]
            january += 1
        else:
            # Named in more than one place: each job once, in the order of the votes.
            jobs = list(more)
            for t, n in zip(one["titles"] if one else [], one["resolutions"] if one else []):
                if n not in {e["resolution"] for e in jobs} and core(t) not in {core(e["title"]) for e in jobs}:
                    jobs.append({"title": t, "resolution": n, "appointed": True})
            ordered = sorted(jobs, key=lambda e: [int(x) for x in re.findall(r"\d+", e["resolution"])])
            main = titles = [e["title"] for e in ordered]
            numbers, appointed = list(dict.fromkeys(e["resolution"] for e in ordered)), any(e["appointed"] for e in ordered)
            resolution += 1
        r["title"] = "; ".join(dict.fromkeys(titles))
        r["_titles"], r["_appointed"] = main, appointed
        if numbers and all(year - int(n[:4]) > 1 for n in numbers) and not (one and one["january"]):
            # Off the list and still paid, as in the weeks after a job ends. The vote that gave the job is years old, so the title is the last year's.
            r["_inferred"] = r.get("_inferred", "") + "t"
            continue
        on_list = one and one["january"] and len(numbers) < len(titles)
        r["_inferred"] = r.get("_inferred", "") + "T" + ("L" if on_list and numbers else "")
        if numbers:
            r["_title_res"] = numbers
    return january, resolution


def fill_export_years(rows: list[dict], year: int, held: dict, who: dict, words: ExportWords) -> tuple[int, int]:
    """From 2022: the export's title stands unless the Board's records of the year give another job, or a second one that year."""
    corrected = added = 0
    other = in_the_year(year, [r["name"] for r in rows])
    for r in rows:
        one, export = held.get(who.get(r["name"])), (r.get("title") or "").strip()
        if not export and not (one and one["titles"]) and other.get(r["name"]):
            r["title"], r["_title_res"] = "; ".join(e["title"] for e in other[r["name"]]), [e["resolution"] for e in other[r["name"]]]
            r["_counted"] = words.counted(other[r["name"]][0]["title"], r.get("department"))
            r["_inferred"] = r.get("_inferred", "") + "T"
            added += 1
            continue
        if not one or not one["titles"]:
            continue
        if export and any(SEAT.match(t) for t in one["titles"]) and export.startswith("Member of"):
            continue
        said = [export if export and same_job(t, export) else words(t, r.get("department")) for t in one["titles"]]
        # A call-in cook who becomes a cook has two jobs that the export writes one way: the first keeps the Board's words.
        jobs = [t if said.count(s) > 1 and KIND.match(t) else s for t, s in zip(one["titles"], said)]
        ours = list(dict.fromkeys(jobs + [export if export and same_job(t, export) else t for t in one["second"]]))
        if export and export not in ours and not one["january"] and not any(same_job(t, export) for t in job_records.ever(who[r["name"]])):
            # Not on the January list, and the Board's records never give the person the export's job: it can be a second one.
            ours.append(export)
        if ours == [export]:
            continue
        r["_job"] = jobs[one["titles"].index(job_records.longest(one, year))]
        r["_counted"] = words.counted(r["_job"], r.get("department"))
        if export and export not in ours:
            r["_export_title"] = export
            corrected += 1
        else:
            added += 1
        r["title"], r["_titles"] = "; ".join(ours), ours
        numbers = one["resolutions"]
        r["_inferred"] = r.get("_inferred", "") + "T" + ("L" if numbers and one["january"] and len(numbers) < len(ours) else "")
        if numbers:
            r["_title_res"] = numbers
    return corrected, added


def fill(rows: list[dict], identity) -> dict[str, int]:
    """Give the payroll's rows the titles held in each year.

    "_listed" marks everyone whose jobs /job-history/ has: on staff on a January list since 2009, or given a job by a vote.

    Flags, in "_inferred": T, from the Board's records of that year, with the resolutions in "_title_res" where it is not simply
    the January list; L, the list's title along with a resolution's; t, carried from another year. "_export_title" keeps the
    export's title where it was a different job, "_job" the job held longest where there was more than one, and "_counted" that job in
    the export's wording, for the counts of staff by title.
    """
    counts = {"january": 0, "resolution": 0, "corrected": 0, "added": 0, "carried": 0, "none": 0}
    who, words = job_records.payroll_names(), ExportWords(rows)
    people = defaultdict(list)
    for r in rows:
        people[identity(r)].append(r)
        r["_listed"] = job_records.on_record(who.get(r["name"], ""))
    for year in sorted({r["year"] for r in rows}):
        paid, held = [r for r in rows if r["year"] == year], job_records.in_year(year)
        if year in NO_TITLES:
            a, b = fill_no_titles(paid, year, held, who)
            counts["january"] += a
            counts["resolution"] += b
        else:
            a, b = fill_export_years(paid, year, held, who, words)
            counts["corrected"] += a
            counts["added"] += b
    first = min(r["year"] for r in rows)
    earlier = {y: job_records.in_year(y) for y in range(min(r["year"] for r in job_records.rows()), first)}
    for own in people.values():
        known = {r["year"]: {"titles": r.get("_titles") or [r["title"]], "appointed": r.get("_appointed", False)} for r in own if (r.get("title") or "").strip()}
        if len(known) < len(own):
            # The lists and votes go back further than the payroll: the job someone held when they left before its first year. For
            # someone who came back after time away, the job before says nothing about the years since.
            names = {r["name"] for r in own}
            if min(r["year"] for r in own) == first:
                for person in {who[n] for n in names if n in who}:
                    known |= {y: {"titles": jobs[person]["titles"], "appointed": False} for y, jobs in earlier.items() if person in jobs and jobs[person]["titles"]}
            for e in records():
                if e["name"] in names and e["year"] not in {r["year"] for r in own}:
                    known.setdefault(e["year"], {"titles": [e["title"]], "appointed": e["basis"] == "appointment"})
        for r in own:
            if (r.get("title") or "").strip():
                continue
            title = carried(r["year"], known, worked=bool(r["regular"]))
            if title:
                r["title"] = title
                r["_inferred"] = r.get("_inferred", "") + "t"
                # From 2022 the export has its own wording, which the counts by title are kept in.
                r["_resolution_wording"] = r["year"] > NO_TITLES[-1] and title not in {t for y, k in known.items() if y > NO_TITLES[-1] for t in k["titles"]}
            counts["carried" if title else "none"] += 1
    return counts
