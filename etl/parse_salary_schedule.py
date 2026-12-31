#!/usr/bin/env python3
"""Extract the Board-authorized salary schedules from the January organizational
meeting minutes, for every year the Town has published them here.

Each January the Board adopts a run of resolutions that set salaries for the
year, and the minutes embed the full schedules as attachments: every employee's
name, grade/step, title, and annual salary, grouped by fund (General Fund,
Police, Highway, Water, etc.). This is the Board-*authorized* salary, to compare
against actual pay.

The resolution numbering is NOT stable across years, which is why the group map
is per-year rather than shared. 2022 and 2023 run 1-8 with Boards at 7 and Water
at 8; 2024 runs 1-8 with those two swapped; 2025 starts at 8 and adds three
seasonal/call-in schedules that the earlier years do not publish separately.
Getting this wrong silently mislabels whole funds rather than failing, so each
year's map is written out rather than derived.

Some rows defeat the parser (most of the sewer district's, and a few that wrap
or are misspelled). salary_rows_missed.py sets the rows beside the checked copy
of the lists, adds those and corrects the names.

Input:  etl/data/meetings/<date>-minutes.txt
        etl/data/salary/january-lists.csv, through salary_rows_missed.py
Output: web/public/data/salary/authorized-<year>.json
"""

import json
import re
import sys
from pathlib import Path

from salary_rows_missed import complete

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/public/data/salary"

# year -> (minutes file, {resolution suffix: schedule group})
# A file name with a folder in it is under etl/data; a bare name is under
# etl/data/meetings. The 2018-2021 texts sit in etl/data/salary, not with the
# meeting records, so the meeting pipeline does not read them as meetings. Their
# CivicClerk sources are in SOURCES below.
YEARS = {
    2018: ("salary/packet-2018-01-03.txt", {
        "1": "Elected Officials", "2": "Boards", "3": "General Fund", "4": "Highway",
        "5": "Police", "6": "Sewer / Scavenger Waste", "7": "Street Lighting",
        "8": "Water District",
    }),
    2019: ("salary/minutes-2019-01-03.txt", {
        "9": "General Fund", "10": "Highway", "11": "Elected Officials", "12": "Water District",
        "13": "Sewer / Scavenger Waste", "14": "Street Lighting", "15": "Boards", "16": "Police",
    }),
    2020: ("salary/minutes-2020-01-07.txt", {
        "6": "Elected Officials", "7": "General Fund", "8": "Highway", "9": "Police",
        "10": "Sewer / Scavenger Waste", "11": "Street Lighting", "12": "Water District",
        "13": "Boards",
    }),
    2021: ("salary/minutes-2021-01-05.txt", {
        "5": "Elected Officials", "6": "General Fund", "7": "Highway", "8": "Police",
        "9": "Sewer / Scavenger Waste", "10": "Street Lighting", "11": "Water District",
        "12": "Boards",
    }),
    2022: ("2022-01-04-minutes.txt", {
        "1": "Elected Officials", "2": "General Fund", "3": "Highway", "4": "Police",
        "5": "Sewer / Scavenger Waste", "6": "Street Lighting", "7": "Boards",
        "8": "Water District",
    }),
    2023: ("2023-01-04-minutes.txt", {
        "1": "Elected Officials", "2": "General Fund", "3": "Highway", "4": "Police",
        "5": "Sewer / Scavenger Waste", "6": "Street Lighting", "7": "Boards",
        "8": "Water District",
    }),
    2024: ("2024-01-03-minutes.txt", {
        "1": "Elected Officials", "2": "General Fund", "3": "Highway", "4": "Police",
        "5": "Sewer / Scavenger Waste", "6": "Street Lighting", "7": "Water District",
        "8": "Boards",
    }),
    2025: ("2025-01-07-minutes.txt", {
        "8": "Elected Officials", "9": "General Fund", "10": "Boards", "11": "Police",
        "12": "Highway", "13": "Sewer / Scavenger Waste", "14": "Street Lighting",
        "15": "Water District", "16": "Recreation (Seasonal)", "17": "Recreation (Call-In)",
        "18": "Call-In Personnel",
    }),
}

# The 2018 schedules are typed into each resolution ("Resolution # 7 / SETS
# SALARIES OF STREET LIGHTING DISTRICT"), not attached, so the group comes from
# the resolution heading above the rows rather than an attachment label below.
HEADED_YEARS = {2018}

# Where the texts kept in etl/data/salary came from: CivicClerk file, and the
# PDF's SHA-256, so each can be fetched again and checked.
SOURCES = {
    2018: ("2018-01-03 Town Board - Packet", 2586, "7dd823f619d4a7b04d81fca360e5636f28c85297beac4c5ef34775451bcdbda3"),
    2019: ("2019-01-03 Town Board - Full Minutes", 2591, "ed0f850c72109f13841e7489eb9b82a65fd88ea0cefe89e229400a68e3be315d"),
    2020: ("2020-01-07 Town Board - Full Minutes", 2718, "992cbe0c97dd4d5dfd59eb1eab0f5b752b9ee561544516a93ccce9cfd8abf9cb"),
    2021: ("2021-01-05 Town Board - Full Minutes", 2670, "12b6c6e1f42d8218b196fdece346698616aab01bf396e7e0e8e944835c34cb1b"),
}
CIVICCLERK_FILE = "https://riverheadny.api.civicclerk.com/v1/Meetings/GetMeetingFileStream(fileId={},plainText=false)"

SOURCE_DATES = {
    2018: "Jan 3, 2018", 2019: "Jan 3, 2019", 2020: "Jan 7, 2020", 2021: "Jan 5, 2021",
    2022: "Jan 4, 2022", 2023: "Jan 4, 2023", 2024: "Jan 3, 2024", 2025: "Jan 7, 2025",
}


# The attachment label sits at the foot of every schedule page and carries the
# resolution it belongs to. The prefix varies ("2023 Sewer Only" but also
# "Copy of 2023 Sewer Only"), so only the parenthesised resolution is matched.
def label_re(year):
    return re.compile(r"Attachment:\s+.+?\((?:%d)-(\d+)" % year)


MONEY = re.compile(r"[\d,]+\.\d{2}")
GRADE = re.compile(r"\b(\d{1,2}/[A-Z0-9]{1,3})\b")
COMMA_NAME = re.compile(r"^\s*([A-Z][A-Za-z.'’-]+,\s+[A-Z][A-Za-z.'’.\- ]+?)\s{2,}(.*)$")
# The September 2026 re-extraction of the minutes collapsed every run of spaces
# to a single space (and moved the "$" to the end of the line), so the column
# padding COMMA_NAME depends on is gone:
#     was:  Hubbard, Timothy          Town Supervisor        $     118,919.00
#     now:  Hubbard, Timothy Town Supervisor 118,919.00$
# Rows carrying a grade still parse — that path splits on the grade, not on
# whitespace — but every grade-less row (Elected Officials, Boards, and the
# stipend/appointed police lines) silently dropped out, taking 168 of 345
# records with them. This fallback recovers them by treating "Last, First" plus
# an optional middle initial as the name and the remainder as the title.
# COMMA_NAME is still tried first so archived, column-aligned copies of the
# minutes keep parsing exactly as before.
#
# A suffix can also follow the comma -- "Anderson, Jr., Richard Detective
# Grade II" -- and that row matched neither pattern, so it was dropped from
# every year's schedule. SUFFIX_AFTER_COMMA then moves the suffix onto the
# surname, the way "Seal Jr., John" prints it.
SUFFIX = r"(?:Jr|Sr|II|III|IV)\.?"
COMMA_NAME_TIGHT = re.compile(
    r"^\s*([A-Z][A-Za-z.'’-]+(?:\s+[A-Z][A-Za-z.'’-]+)*,"
    rf"(?:\s+{SUFFIX},)?"
    r"\s+[A-Z][A-Za-z.'’-]+(?:\s+[A-Z]\.?)?)"
    r"\s+(\S.*)$"
)
SUFFIX_AFTER_COMMA = re.compile(rf"^([^,]+),\s+({SUFFIX}),\s+")
# Matching drops the suffix: the schedules print "Seal Jr., John" and the
# payroll prints "Seal, John W".
SUFFIX_TAIL = re.compile(r"\s+(?:jr|sr|ii|iii|iv)\.?$")
FIRSTLAST = re.compile(r"^\s*([A-Z][A-Za-z.'’-]+)\s{2,}([A-Z][A-Za-z.'’-]+)\s*$")
NOISE = re.compile(r"AYES|NAYS|MOVER|SECONDER|RESULT|ABSTAIN|Packet Pg|ANNUAL SALARY|EMPLOYEE\b|GROUP/STEP")


def clean(s):
    return re.sub(r"\s+", " ", s).strip(" .$")


# Misspellings in the Town's own salary-schedule source documents, confirmed against
# Suffolk County's official Civil Service title list.
TITLE_CORRECTIONS = {
    "Superintendant": "Superintendent",
    "Specialst": "Specialist",
    "Adminstrator": "Administrator",
}


# PDF letter-spacing sometimes splits the last letter off a word, so the 2025
# schedule prints "Town Buildin g & Planning" and "Spanish Speakin g". A lone
# letter that is not a real one-letter word is rejoined to the word before it.
# Only "a" and "I" are real one-letter words, and neither appears mid-title in
# this source. The TRUNCATION in the same title ("Adminstrat") is left alone:
# repairing a split is undoing a rendering artifact, whereas restoring a
# truncated word would be supplying text the document does not contain.
SPLIT_LETTER = re.compile(r"\b([A-Za-z]{3,})\s+([b-hj-z])\b")


def normalize_title(title):
    for wrong, right in TITLE_CORRECTIONS.items():
        title = title.replace(wrong, right)
    return SPLIT_LETTER.sub(r"\1\2", title)


# The Sewer/Scavenger schedule prints a fund-allocation column ("100/", "50/50")
# between the name and the grade, and a couple of General Fund rows carry a bare
# split figure there. Both land on the end of the captured name -- "Berry, Justin
# 100/", "Moore, Tammy 2" -- so a trailing token made only of digits, slashes and
# percent signs is dropped. Real name suffixes ("Seal Jr.", "Baier, Joseph H")
# contain letters and are untouched.
ALLOCATION_TAIL = re.compile(r"\s+[\d/%.]+$")


def normalize_name(name):
    """Normalize to 'Last, First'. Highway/Sewer print 'First Last'."""
    name = SUFFIX_AFTER_COMMA.sub(r"\1 \2, ", ALLOCATION_TAIL.sub("", clean(name)))
    if "," in name:
        return name
    parts = name.split()
    if len(parts) == 2:
        return f"{parts[1]}, {parts[0]}"
    return name


def parse_row(line):
    """Return (name, grade, title, annual, hourly) or None."""
    nums = MONEY.findall(line)
    if not nums:
        return None
    first = MONEY.search(line)
    pre = line[:first.start()]
    vals = [float(n.replace(",", "")) for n in nums]
    annual = max(vals)
    if annual < 100:
        return None
    hourly = next((v for v in vals if v < 200), None)

    g = GRADE.search(pre)
    if g:
        name = normalize_name(pre[:g.start()])
        title = normalize_title(clean(pre[g.end():]))
        grade = g.group(1)
    else:
        cm = COMMA_NAME.match(pre)
        # The 2018 schedules pad only before the "$", so the column pattern
        # takes "Adlah, Taleb Police Officer" as the name and leaves no title.
        # A row whose title comes out empty is tried again the tight way.
        if not cm or not clean(cm.group(2)):
            cm = COMMA_NAME_TIGHT.match(pre)
        if cm:
            name, title, grade = SUFFIX_AFTER_COMMA.sub(r"\1 \2, ", clean(cm.group(1))), normalize_title(clean(cm.group(2))), ""
        else:
            return None
    # The Sewer/Scavenger and Street Lighting schedules print a fund split
    # ("100/0/0", "50/50", "0/100") before the grade, and the grade pattern takes
    # the split as the grade, leaving the real one on the front of the title
    # ("14/4 Wastewater Tmt Plant Oper IIA"). A title that starts with a grade
    # means what came before it was the split, so the grade is given back.
    lead = re.match(r"^(\d{1,2}/[A-Z0-9]{1,3})\s+(\S.*)$", title)
    if lead:
        grade, title = lead.group(1), lead.group(2)
    if "," not in name or not title:
        return None
    # Without column padding to anchor on, the tight fallback can also match a
    # sentence that happens to contain a comma and a dollar figure — e.g.
    # "...RESOLVED, Bergman shall be entitled to a stipend in the sum of $3,000".
    # Real schedule titles always begin with a capital or a digit, and no real
    # surname in this document is all-caps, so those two checks reject the prose
    # without touching any genuine row.
    if not re.match(r"^[A-Z0-9]", title):
        return None
    if name.split(",")[0].strip().isupper():
        return None
    return name, grade, title, round(annual, 2), hourly


def match_key(name):
    """Normalize 'Last, First M' -> ('last', 'first') for cross-dataset matching."""
    n = re.sub(r"\s+", " ", name).strip().lower()
    parts = n.split(",")
    if len(parts) != 2:
        return (n, "")
    last = SUFFIX_TAIL.sub("", parts[0].strip())
    first = parts[1].strip().split(" ")[0] if parts[1].strip() else ""
    return (last, first)


def enrich_with_actual(records, year):
    payroll = ROOT / "web/public/data/payroll/records.json"
    if not payroll.exists():
        return
    data = json.loads(payroll.read_text())
    years = {r["y"] for r in data["records"]}
    # Compare a schedule against the pay actually recorded in ITS OWN year. The
    # earlier schedules exist precisely to be read against their own year, and
    # silently pairing a 2022 schedule with 2025 pay would invent raises.
    target = year if year in years else max(years, default=None)
    if target is None:
        return
    actual = {}
    for r in data["records"]:
        if r["y"] == target:
            actual[match_key(r["n"])] = r
    for rec in records:
        a = actual.get(match_key(rec["name"]))
        if a:
            rec["actualYear"] = target
            rec["actualRegular"] = a["r"]
            rec["actualOvertime"] = a["o"]
            rec["actualGross"] = a["g"]


def build(year):
    src_name, group_names = YEARS[year]
    src = ROOT / "etl/data" / src_name if "/" in src_name else ROOT / "etl/data/meetings" / src_name
    if not src.exists():
        print(f"  {year}: source missing ({src_name}) - skipped")
        return None
    LABEL = label_re(year)
    lines = src.read_text(encoding="utf-8", errors="ignore").split("\n")

    # Pre-compute, for each line index, the resolution number of the next
    # attachment label at or below it (labels sit at the bottom of each page).
    next_group = [None] * len(lines)
    cur = None
    if year in HEADED_YEARS:
        heading = re.compile(r"^\s*Resolution\s*#\s*(\d+)\s*$")
        for i, line in enumerate(lines):
            m = heading.match(line)
            if m:
                cur = m.group(1) if m.group(1) in group_names else None
            next_group[i] = cur
    else:
        for i in range(len(lines) - 1, -1, -1):
            m = LABEL.search(lines[i])
            if m:
                cur = m.group(1)
            next_group[i] = cur

    records = []
    for i, raw in enumerate(lines):
        line = raw.rstrip()
        if not line:
            continue
        if not MONEY.search(line):
            continue
        if NOISE.search(line):
            continue

        parsed = parse_row(line)
        if not parsed:
            continue
        name, grade, title, annual, hourly = parsed

        gnum = next_group[i]
        # A row outside the year's salary resolutions is another resolution's
        # fee or rate ("Seeman, Certified Environmental Professional, at a fee"
        # in 2019-32). The 2022-2025 files predate this rule and are unchanged by it.
        if year in SOURCES and gnum not in group_names:
            continue
        records.append({
            "name": name,
            "grade": grade,
            "title": title,
            # Deliberately not recovered. The schedules print the department as a
            # left-column label spanning its rows, and the text extraction hoists
            # those labels into a block at the foot of the page, losing which rows
            # each one covered. Reading the nearest all-caps line instead put 169
            # of 2025's 349 records in "Of Proposed Riverhead Town Board
            # Legislation" -- a fiscal impact statement heading -- and filed the
            # Town Attorney under Senior Citizen Programs Nutrition. A page then
            # read that artifact as a fact about how the Town codes its staff.
            # Recovering it properly needs positional extraction, so until then
            # the field is empty rather than confidently wrong.
            "department": None,
            "group": group_names.get(gnum, "Other"),
            "resolution": f"{year}-{gnum}" if gnum else None,
            "annual": annual,
            "hourly": hourly,
            "isStipend": title.lower() == "stipend",
        })

    # De-duplicate exact repeats (same name+title+annual) that can arise from
    # a page-break line being captured twice.
    seen = set()
    uniq = []
    for r in records:
        key = (r["name"], r["title"], r["annual"])
        if key in seen:
            continue
        seen.add(key)
        uniq.append(r)

    uniq = complete(year, uniq)

    # Enrich with the most recent ACTUAL pay per employee (from the payroll
    # dataset) so authorized-vs-actual is available without client-side matching.
    enrich_with_actual(uniq, year)

    by_group = {}
    for r in uniq:
        by_group.setdefault(r["group"], {"headcount": 0, "authorized": 0.0})
        by_group[r["group"]]["headcount"] += 1
        by_group[r["group"]]["authorized"] += r["annual"]

    OUT.mkdir(parents=True, exist_ok=True)
    res_lo, res_hi = min(group_names, key=int), max(group_names, key=int)
    # Name the schedules that have salaries, and the ones that are rate cards: the
    # seasonal and call-in schedules are adopted by resolution every year at an
    # hourly rate, and listing them as present would claim coverage the file does
    # not have.
    present = sorted({r["group"] for r in uniq})
    absent = sorted(set(group_names.values()) - set(present))
    payload = {
        "source": ({"title": f"{year} Salary Resolutions ({SOURCES[year][0]}, CivicClerk)",
                    "url": CIVICCLERK_FILE.format(SOURCES[year][1]), "sha256": SOURCES[year][2]}
                   if year in SOURCES else
                   {"title": f"{year} Salary Resolutions (Town Board minutes, {SOURCE_DATES[year]})",
                    "url": "https://www.townofriverheadny.gov/AgendaCenter"}),
        "year": year,
        "note": f"Board-authorized annual salaries set by resolutions {year}-{res_lo} through "
                f"{year}-{res_hi}. Schedules carried here: {', '.join(present)}."
                + (f" Set at hourly rates, so not in these totals: {', '.join(absent)}." if absent else "")
                + " Hourly and seasonal workers on the other schedules are left out too."
                + " This is authorized pay, not actual pay, and it is the schedule as adopted in"
                  " January: a mid-year salary resolution changes what a position is paid without"
                  " changing this file.",
        "count": len(uniq),
        "totalAuthorized": round(sum(r["annual"] for r in uniq if not r["isStipend"]), 2),
        "byGroup": [{"group": g, **{k: round(v, 2) for k, v in d.items()}} for g, d in
                    sorted(by_group.items(), key=lambda kv: kv[1]["authorized"], reverse=True)],
        "records": uniq,
    }
    (OUT / f"authorized-{year}.json").write_text(json.dumps(payload, separators=(",", ":")))

    print(f"{year}: {len(uniq)} records  (total base ${payload['totalAuthorized']:,.0f})")
    for g in payload["byGroup"]:
        print(f"  {g['group']:<26} n={g['headcount']:>4}  ${g['authorized']:,.0f}")
    top = sorted([r for r in uniq if not r["isStipend"]], key=lambda r: r["annual"], reverse=True)[:8]
    print("Top authorized salaries:")
    for r in top:
        print(f"    {r['name']:<26} {r['title'][:34]:<34} ${r['annual']:,.0f}  [{r['group']}]")


if __name__ == "__main__":
    wanted = [int(a) for a in sys.argv[1:]] or sorted(YEARS)
    for y in wanted:
        build(y)
