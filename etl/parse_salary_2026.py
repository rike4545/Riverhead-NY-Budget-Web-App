#!/usr/bin/env python3
"""Extract the 2026 authorized salary schedule from the January 6, 2026 Town
Board agenda packet, and set each person's pay beside a year earlier.

The rows are parsed from the packet's text, then set beside the checked copy of
the lists (salary_rows_missed.py), which adds the sewer district's and corrects
a few names.

THE COMPARISON goes by person and by vote (job_records.py), not by wording. It
used to match names between two printouts and call any reworded title a
promotion, so "Clerk Typist" becoming "Clerk" counted as one. It also took the
January 2025 list as that year's pay, though the Board voted 48 raises the same
night, on top of the list. Now each side is the pay the Board had set as of that
year's list, votes that took effect January 1 included, and a promotion is a
move to a higher-paid job that a resolution made.

Input:  etl/data/salary/agenda-packet-2026.txt (committed extracted text)
        etl/data/salary/january-lists.csv and job-changes.json, through job_records.py
Output: web/public/data/salary/authorized-2026.json
        web/public/data/salary/comparison-2025-2026.json
"""

import json
import re
from pathlib import Path

import job_records
from salary_rows_missed import complete

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "etl/data/salary/agenda-packet-2026.txt"
OUT = ROOT / "web/public/data/salary"

# The nights the Board adopted the two years' lists.
LISTED = {2025: "2025-01-07", 2026: "2026-01-06"}
# Verbs that move someone to another job. "reclassified" gives someone's position another title, and "transferred" is a move
# without a promotion.
MOVED_UP = {"promoted", "appointed", "elected"}
MIN_COMPARED = 20_000  # below this a yearly figure is a part-time post's, and a "raise" on it says nothing

MONEY = re.compile(r"[\d,]+\.\d{2}")
GRADE = re.compile(r"\b(\d{1,2}/[A-Z0-9]{1,3})\b")
# A schedule name is "Last, First" with an optional middle initial. The surname
# can run to two words or carry a suffix ("Perez Avalos, Nelson", "Seal Jr.,
# John", "McCabe Sr., Sean M."), and the suffix can instead follow the comma
# ("Anderson, Jr., Richard"). The old pattern took one word on each side of the
# comma, so those rows fell through to the "First Last" fallback, which filed
# the first name under the title -- "Seal Jr.," the "John Police Officer" --
# and, with the name unmatched, counted each of them "New in 2026" and left
# them out of the raise comparison. A middle initial went the same way:
# "Baier, Joseph" the "H. Member".
SUFFIX = r"(?:Jr|Sr|II|III|IV)\.?"
COMMA_NAME = re.compile(
    r"^([A-Z][A-Za-z.'’-]+(?:\s+[A-Z][A-Za-z.'’-]+)*),"
    rf"(?:\s+({SUFFIX}),)?"
    r"\s+([A-Z][A-Za-z.'’-]+(?:\s+[A-Z]\.?)?)"
    r"\s+(\S.*)$"
)
SUFFIX_AFTER_COMMA = re.compile(rf"^([^,]+),\s+({SUFFIX}),\s+")
# Matching drops the suffix: the schedules print "Seal Jr., John" and the
# payroll prints "Seal, John W".
SUFFIX_TAIL = re.compile(r"\s+(?:jr|sr|ii|iii|iv)\.?$")
NOISE = re.compile(r"ANNUAL SALARY|EMPLOYEE|FISCAL IMPACT|THE VOTE|ADOPTED|TOWN OF RIVERHEAD|RESOLUTION|WHEREAS|NOTICE")
# Department headings in the schedule attached to Resolution 2026-2. Four of them
# used to fail the test, and each one's staff were filed under the heading above
# it: SUPERVISOR’S OFFICE and TAX RECEIVER’S OFFICE print a typographic
# apostrophe (so the Supervisor's staff became "Eisep Program"), SANITATION
# DEPARTMENT & YARD WASTE PROGRAM runs to 42 characters, and MUNICIPAL GARAGE
# EMPLOYEES ends in a word NOISE drops. Only a line that *starts* with EMPLOYEE
# is the column header, so the heading test anchors that word. 42 characters is
# the longest real heading; the fiscal impact statement's "OF PROPOSED RIVERHEAD
# TOWN BOARD LEGISLATION" is 44 and must not pass.
DEPT_HDR = re.compile(r"^[A-Z][A-Z '&/.-]{4,41}$")
HDR_NOISE = re.compile(r"ANNUAL SALARY|^EMPLOYEE\b|FISCAL IMPACT|LEGISLATION|THE VOTE|ADOPTED|TOWN OF RIVERHEAD|RESOLUTION|WHEREAS|NOTICE")
# Each salary resolution carries its own schedule, and only the general-employee
# one (2026-2) prints department headings. Without a reset, the Highway schedule
# inherited the last heading above it and filed 36 highway workers under
# Transportation Administration.
RESOLUTION_START = re.compile(r"^TB Resolution \d{4}-\d+")
# The Sewer/Scavenger schedule prints its names on one page and its titles and
# salaries on the next, as two lists. Read a line at a time, "Maintenance
# Mechanic II $ 56,748.57" is a person named "Mechanic, Maintenance", so this
# reads past the schedule and salary_rows_missed.py adds its rows.
NAMELESS_SCHEDULE = re.compile(r"^SETS SALARIES OF SEWER/SCAVENGER")


def clean(s):
    return re.sub(r"\s+", " ", s).strip(" .$")


def is_heading(line):
    plain = line.replace("’", "'")
    return bool(DEPT_HDR.match(plain)) and not any(c.isdigit() for c in plain) and not HDR_NOISE.search(plain)


def dept_name(line):
    """'SUPERVISOR’S OFFICE' -> 'Supervisor’s Office'. str.title() alone gives
    'Supervisor’S Office', and 'JUSTICE  COURT' prints with two spaces."""
    return re.sub(r"[’']S\b", "’s", " ".join(line.split()).title())


# Misspellings in the Town's own salary-schedule source documents, confirmed against
# Suffolk County's official Civil Service title list.
TITLE_CORRECTIONS = {
    "Superintendant": "Superintendent",
    "Specialst": "Specialist",
    "Adminstrator": "Administrator",
}


def normalize_title(title):
    for wrong, right in TITLE_CORRECTIONS.items():
        title = title.replace(wrong, right)
    return title


def normalize_name(name):
    """Normalize to 'Last, First'. Some sections print 'First Last', and a
    suffix after the comma moves to the surname: 'Anderson, Jr., Richard' ->
    'Anderson Jr., Richard', as 'Seal Jr., John' prints it."""
    name = SUFFIX_AFTER_COMMA.sub(r"\1 \2, ", clean(name))
    if "," in name:
        return name
    parts = name.split()
    if len(parts) == 2:
        return f"{parts[1]}, {parts[0]}"
    if len(parts) > 2:
        return f"{parts[-1]}, {parts[0]}"
    return name


def parse_row_2026(line):
    """Handle both 'Last, First [grade] Title $ salary' and 'First Last [grade]
    Title $ salary'. Returns (name, grade, title, annual) or None."""
    nums = MONEY.findall(line)
    # A schedule row carries one salary (or an hourly rate and a salary). The
    # packet's check register totals each fund in four columns, and its
    # "Recreation Program Fund 5-A06 3,471.12 ..." row read as a person named
    # "Program, Recreation".
    if not nums or len(nums) > 2:
        return None
    first = MONEY.search(line)
    pre = line[:first.start()]
    annual = max(float(n.replace(",", "")) for n in nums)
    if annual < 1000 or annual > 400000:
        return None

    g = GRADE.search(pre)
    if g:
        name = normalize_name(pre[:g.start()])
        title = normalize_title(clean(pre[g.end():]))
    else:
        cm = COMMA_NAME.match(pre.strip())
        if cm:
            surname, suffix, given, rest = cm.groups()
            name = clean(f"{surname} {suffix}, {given}" if suffix else f"{surname}, {given}")
            title = normalize_title(clean(rest))
        else:
            toks = pre.split()
            if len(toks) >= 3 and toks[0][:1].isupper() and toks[1][:1].isupper():
                name, title = normalize_name(" ".join(toks[:2])), normalize_title(clean(" ".join(toks[2:])))
            else:
                return None
    if "," not in name or not title:
        return None
    return name, g.group(1) if g else "", title, round(annual, 2)


def key(name):
    p = name.lower().split(",")
    last = SUFFIX_TAIL.sub("", p[0].strip())
    return (last, p[1].strip().split(" ")[0]) if len(p) == 2 else (last, "")


def enrich_with_actual(records):
    """Attach each employee's most recent actual pay (from the payroll data)."""
    payroll = ROOT / "web/public/data/payroll/records.json"
    if not payroll.exists():
        return
    data = json.loads(payroll.read_text())
    latest = max((r["y"] for r in data["records"]), default=None)
    actual = {key(r["n"]): r for r in data["records"] if r["y"] == latest}
    for rec in records:
        a = actual.get(key(rec["name"]))
        if a:
            rec["actualYear"] = latest
            rec["actualRegular"] = a["r"]
            rec["actualOvertime"] = a["o"]
            rec["actualGross"] = a["g"]


def write_authorized_2026(rows):
    """Emit a standalone 2026 authorized-salary dataset (same shape as 2025):
    every row of the schedules, so a second post or a stipend has its own."""
    recs = [dict(r) for r in rows]
    enrich_with_actual(recs)
    by_group = {}
    for r in recs:
        by_group.setdefault(r["group"], {"headcount": 0, "authorized": 0.0})
        by_group[r["group"]]["headcount"] += 1
        by_group[r["group"]]["authorized"] += r["annual"]
    payload = {
        "source": {"title": "2026 salary schedule (Town Board agenda packet, Jan 6, 2026)",
                   "url": "https://www.townofriverheadny.gov/AgendaCenter"},
        "year": 2026,
        "note": "Board-authorized annual base salaries for 2026, from the January 6, 2026 agenda packet. "
                "This is authorized pay, not actual pay. Hourly and seasonal staff are not included.",
        "count": len(recs),
        "totalAuthorized": round(sum(r["annual"] for r in recs if not r["isStipend"]), 2),
        "byGroup": [{"group": g, **{k: round(v, 2) for k, v in d.items()}} for g, d in
                    sorted(by_group.items(), key=lambda kv: kv[1]["authorized"], reverse=True)],
        "records": sorted(recs, key=lambda r: r["annual"], reverse=True),
    }
    (OUT / "authorized-2026.json").write_text(json.dumps(payload, separators=(",", ":")))
    return payload["count"], payload["totalAuthorized"]


def parse_2026():
    """Every salary row in the schedules, in print order. A person can have two:
    the Town Clerk is also the Registrar, and some have a stipend. Keyed by name,
    the second replaced the first, and the Chief's salary read $6,000."""
    dept = ""
    nameless = False
    rows = []
    for raw in SRC.read_text(encoding="utf-8", errors="ignore").split("\n"):
        line = raw.strip()
        if not line:
            continue
        if RESOLUTION_START.match(line):
            dept, nameless = "", False
            continue
        if NAMELESS_SCHEDULE.match(line):
            nameless = True
        if nameless:
            continue
        if is_heading(line):
            dept = dept_name(line)
            continue
        if NOISE.search(line):
            continue
        parsed = parse_row_2026(line)
        if not parsed:
            continue
        name, grade, title, annual = parsed
        rows.append({"name": name, "grade": grade, "title": title, "department": dept, "annual2026": annual})
    return rows


def compare(rows):
    """Each person on the 2026 lists: the main job and yearly pay the Board had set as of that list and the 2025 one, and what changed between."""
    out = []
    people = job_records.by_person()
    for person in dict.fromkeys(r["person"] for r in rows if not r["isStipend"]):
        years = people[person]
        line = job_records.main_line(years[2026])
        row = next(r for r in rows if r["person"] == person and not r["isStipend"] and r["annual"] == line["amount"])
        now = job_records.pay_on(person, LISTED[2026]) or line["amount"]
        before = job_records.main_line(years[2025]) if 2025 in years else None
        # Someone who only sits on an appointed board has no staff job to follow, so the list's own line stands.
        then = (job_records.pay_on(person, LISTED[2025]) or before["amount"]) if before and before["per"] == "year" else None
        rec = {
            "name": row["name"], "title2026": job_records.job_on(person, LISTED[2026]), "department": row["department"] or "", "group": row["group"],
            "annual2026": now, "annual2025": then, "title2025": (job_records.job_on(person, LISTED[2025]) or before["title"]) if then else None,
        }
        # What the list itself printed, where a vote effective January 1 set another figure.
        if now != line["amount"]:
            rec["listed2026"] = line["amount"]
        if then and then != before["amount"]:
            rec["listed2025"] = before["amount"]
        moves = [c for c in job_records.changes_by_person().get(person, [])
                 if c.get("resolution") and not c.get("second") and LISTED[2025] < job_records.starts(c) <= LISTED[2026]]
        if moves:
            last = moves[-1]
            rec.update({"how": last["how"], "changed": job_records.starts(last), "resolution": last["resolution"]})
        if then:
            rec["raise"] = round(now - then, 2)
            rec["raisePct"] = round((now - then) / then * 100, 1)
            rec["promoted"] = bool(moves) and any(c["how"] in MOVED_UP for c in moves) and rec["title2025"] != rec["title2026"] and now > then
        # Two yearly salaries. Someone who retired and now has a board seat, or the other way round, has no raise to measure.
        rec["comparable"] = then is not None and min(then, now) >= MIN_COMPARED
        out.append(rec)
    return out


def build():
    rows = complete(2026, [{"name": r["name"], "grade": r["grade"], "title": r["title"], "department": r["department"],
                            "annual": r["annual2026"], "hourly": None} for r in parse_2026()])
    records = compare(rows)
    matched = [r for r in records if r["annual2025"] is not None]
    raised = [r for r in matched if r["comparable"] and r["raise"] > 1]
    promotions = [r for r in raised if r["promoted"]]
    raises_sorted = sorted(raised, key=lambda r: r["raise"], reverse=True)
    pcts = sorted(r["raisePct"] for r in raised)

    summary = {
        "count2026": len(records),
        "matched": len(matched),
        "compared": sum(1 for r in records if r["comparable"]),
        "raised": len(raised),
        "promotions": len(promotions),
        "retitled": sum(1 for r in raised if r.get("how") == "reclassified"),
        "totalRaise": round(sum(r["raise"] for r in raised), 2),
        "avgRaise": round(sum(r["raise"] for r in raised) / len(raised), 2) if raised else 0,
        "medianRaisePct": pcts[len(pcts) // 2] if pcts else None,
        "topRaises": [{k: r[k] for k in ("name", "title2026", "annual2025", "annual2026", "raise", "raisePct", "promoted", "how") if k in r}
                      for r in raises_sorted[:15]],
    }

    OUT.mkdir(parents=True, exist_ok=True)
    payload = {
        "source": {"title": "2025 and 2026 salary resolutions, and the Town Board's votes on jobs and pay in between",
                   "url": "https://www.townofriverheadny.gov/AgendaCenter"},
        "note": "Yearly base salaries the Board had set as of its January 7, 2025 and January 6, 2026 salary lists, counting raises "
                "that took effect that January 1. A promotion is a move to a higher-paid job, by a resolution that promotes or "
                "appoints the person. A new title is a position the Board reclassified. Hourly and seasonal staff are not included.",
        "summary": summary,
        "records": sorted(records, key=lambda r: r["annual2026"], reverse=True),
    }
    (OUT / "comparison-2025-2026.json").write_text(json.dumps(payload, separators=(",", ":")))
    n26, tot26 = write_authorized_2026(rows)
    print(f"authorized-2026.json: {n26} positions, ${tot26:,.0f} total base")

    print(f"2026 people: {len(records)} | matched to 2025: {len(matched)} | two salaries: {summary['compared']} | raised: {len(raised)} | promotions: {len(promotions)} | retitled: {summary['retitled']}")
    print(f"avg raise ${summary['avgRaise']:,.0f} | median {summary['medianRaisePct']}% | total ${summary['totalRaise']:,.0f}")
    print("Biggest changes 2025 -> 2026:")
    for r in raises_sorted[:8]:
        print(f"  {r['name']:<24} ${r['annual2025']:,.0f} -> ${r['annual2026']:,.0f}  +${r['raise']:,.0f} ({r['raisePct']}%) {r.get('how', '')}  {r['title2026'][:40]}")


if __name__ == "__main__":
    build()
