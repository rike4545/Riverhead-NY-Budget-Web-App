"""Job titles from the Town Board's January salary lists, 2018 to 2021: a second reading, to check the first.

The Town's payroll export has no job titles for these four years, so /payroll/ takes them from the lists the Board adopts each
January, through the checked copy of every list since 2009 (job_records.py). test_job_records.py holds that copy to this one, line
by line. parse_salary_schedule.py reads those lists for salaries. It leaves out everyone with no yearly figure (crossing guards,
part-time police officers, homemakers and other hourly staff), and rows that wrap onto a second line in 2018. It also keeps the
lists' shorthand. This module reads the same texts for titles alone:

- every person on the lists, hourly staff included;
- each title spelled out ("A.E.O." is Automotive Equipment Operator), which SPELLED holds word for word;
- for a board seat, the board. The lists head each board's rows with its name in 2018. From 2019 the names are extracted apart
  from the rows, but each board still pays what it did, so the pay says which board (BOARD_PAY; the test checks it on 2018).

rows(year) returns one entry per line: name, title as printed, title spelled out, pay as printed, the resolution and its pay group.
etl/test_payroll_titles.py checks the results.
"""
from __future__ import annotations

import re
from pathlib import Path

from parse_salary_schedule import HEADED_YEARS, YEARS, label_re

ROOT = Path(__file__).resolve().parent.parent
LIST_YEARS = (2018, 2019, 2020, 2021)

PAY = re.compile(r"\s*\$?\s*(?P<pay>\d[\d,]*\.\d{2,4})\s*\$?\s*(?P<tail>Stipend)?\s*$")
SPLIT = r"\d{1,3}/\d{1,3}(?:/\d{1,3})?"
GRADE = r"\d{1,2}/(?:\d{1,2}A?|P)"
DATE = r"\d{1,2}/\d{1,2}/\d{4}"
LEAD = re.compile(rf"^(?:(?:{DATE}|{SPLIT}|{GRADE})\s+)+")
NAME = re.compile(r"^(?P<last>[A-Z][\w'’.\-]*(?: [A-Z][\w'’.\-]*)*),\s+(?:(?P<suffix>Jr|Sr|II|III)\.?,\s+)?(?P<rest>[A-Z].*)$")
# People the lists print without a comma, two of them first name first.
NO_COMMA = {
    "O'Dea Richard": "O'Dea, Richard", "O’Dea Richard": "O'Dea, Richard", "Tam Christopher": "Tam, Christopher",
    "Kristen Hunt": "Hunt, Kristen", "Carol Sclafani 1/1/2021": "Sclafani, Carol",
}
# The words a title can start with. Anything else after the first name is still the name ("Mansibang, Randy John P/T Court Officer").
STARTS = set("""A.E.O A.E.O. AEO Account Accountant Ass't Ass't. Assessment Assessor Assessor, Assistant Associate Asst Auto Automotive
Bay Board Budget Building C.E.O C.E.O. Calverton Captain Chief Clerk Code Community Computer Construction Cook Council Councilman
Councilwoman Court Crossing Cultural Custodial Deputy Detective Detention Driver Electrical Emergency Engineering Executive Fire
Grants Grounds Groundskeeper H.E.O H.E.O. Head Heavy Highway Housing Justice Laborer Labor Legislative License Lieutenant Maint.
Maintenance Manager Member Member- Member-Chair Member-Vice Mini-Bus Network Netwk Office Ordinance P/T PT Paralegal Payroll Personnel
Planner Planning Police Principal Public Purchasing Receiver Recreation Registrar Secretary Senior Sergeant Sr Sr. Stipend
Sub-Registrar Superintendent Tax Town Traffic Wastewater Water Wtr Youth""".split())

BOARD_PAY = {
    "Architectural Review Board": {2500.0},
    "Board of Assessment Review": {1000.0},
    "Conservation Advisory Council": {970.0, 770.0},
    "Planning Board": {12000.0, 9750.0, 9000.0},
    "Zoning Board of Appeals": {8000.0, 6000.0},
}
SEAT = {"Member-Chair": "Chair", "Member- Chair": "Chair", "Member-Vice Chair": "Vice Chair", "Member": "Member", "Board Member": "Member"}


def lines_of(year: int) -> list[tuple[str, str]]:
    """The lines of the year's salary resolutions, each with its resolution's number."""
    path, groups = YEARS[year]
    lines = (ROOT / "etl/data" / path).read_text(encoding="utf-8", errors="replace").splitlines()
    owner: list[str | None] = [None] * len(lines)
    cur = None
    if year in HEADED_YEARS:
        for i, line in enumerate(lines):
            m = re.match(r"^\s*Resolution\s*#\s*(\d+)\s*$", line)
            cur = m[1] if m else cur
            owner[i] = cur
    else:
        label = label_re(year)
        for i in range(len(lines) - 1, -1, -1):
            m = label.search(lines[i])
            cur = m[1] if m else cur
            owner[i] = cur
    return [(re.sub(r"\s+", " ", line).strip(), o) for line, o in zip(lines, owner) if o in groups]


def split_name(text: str) -> tuple[str, str] | None:
    """'Mansibang, Randy John P/T Court Officer' -> ('Mansibang, Randy John', 'P/T Court Officer')."""
    for bare, name in NO_COMMA.items():
        if text.startswith(bare + " "):
            return name, text[len(bare) + 1:]
    m = NAME.match(text)
    if not m:
        return None
    words = m["rest"].split(" ")
    n = 1
    while n < len(words) and words[n] not in STARTS and not re.match(rf"^(?:{DATE}|{SPLIT}|{GRADE})$", words[n]):
        n += 1
    first, title = " ".join(words[:n]), " ".join(words[n:])
    title = LEAD.sub("", title + " ").strip()
    return f"{m['last']}, {first}", title


def rows(year: int) -> list[dict]:
    out, held = [], ""
    for line, res in lines_of(year):
        pay = PAY.search(line)
        if not pay:
            # A 2018 row can wrap: the name (and perhaps a grade) on one line, the rest below it.
            starts = bool(re.match(rf"^[A-Z][\w'’.\- ]*,(?: Jr\.,)?(?: [A-Z][\w'’.\-]*)?(?:\s+(?:{SPLIT}|{GRADE}))*$", line))
            held = line if starts else (f"{held} {line}" if held and line and len(held) < 90 else "" if line else held)
            continue
        # A whole row on its own line never needs what was held.
        whole = split_name(line[:pay.start()])
        text = line[:pay.start()] if whole and whole[1] else f"{held} {line[:pay.start()]}".strip()
        held = ""
        found = split_name(text)
        if not found or not found[1] or found[0].startswith("Vacant"):
            continue
        name, printed = found
        amount = float(pay["pay"].replace(",", ""))
        out.append({"name": name, "printed": printed, "title": spell(printed, amount), "pay": pay["pay"], "amount": amount, "resolution": f"{year}-{res}", "group": YEARS[year][1][res]})
    return out


# Each title on the lists that has shorthand or a typing slip in it, and the words it stands for. The later lists spell most of them out.
SPELLED: dict[str, str] = {
    "A.E.O": "Automotive Equipment Operator", "A.E.O.": "Automotive Equipment Operator", "AEO": "Automotive Equipment Operator",
    "Account Clerk Tyypist": "Account Clerk Typist",
    "Ass't Recreation Program Coordinator": "Assistant Recreation Program Coordinator",
    "Ass't. Super. Of Recreation": "Assistant Superintendent of Recreation",
    "Ass't. Town Engineer": "Assistant Town Engineer",
    "Ass't. Water Dist Superintendent": "Assistant Water District Superintendent",
    "Assistant Wastewater Dist. Super.": "Assistant Wastewater District Superintendent",
    "Assistant Water Dist Superintendent": "Assistant Water District Superintendent",
    "Asst Comm Dev Pro Sup": "Assistant Community Development Project Supervisor",
    "Asst. Town Engineer": "Assistant Town Engineer",
    "Automotive Equip Operator": "Automotive Equipment Operator",
    "C.E.O": "Construction Equipment Operator", "C.E.O.": "Construction Equipment Operator",
    "Captain": "Police Captain",
    "Chief": "Chief of Police",
    "Community Dev Admin": "Community Development Administrator",
    "Computer Operator ll": "Computer Operator II",
    "Construction Equip Operator": "Construction Equipment Operator",
    "Deputy Super. Of Highway": "Deputy Superintendent of Highways",
    "Detective -Sergeant": "Detective Sergeant",
    "Detective grade III": "Detective Grade III",
    "Grounds Maint. Supervisor": "Grounds Maintenance Supervisor",
    "H.E.O.": "Heavy Equipment Operator",
    "Highway Main Crew Leader": "Highway Maintenance Crew Leader",
    "Lieutenant": "Police Lieutenant",
    "Maint. Mechanic I": "Maintenance Mechanic I", "Maint. Mechanic II": "Maintenance Mechanic II", "Maint. Mechanic III": "Maintenance Mechanic III",
    "Maint. Mechanic IV": "Maintenance Mechanic IV", "Maint. Mechanic V": "Maintenance Mechanic V",
    "Manager Municpal Garage": "Manager, Municipal Garage",
    "Netwk & Sys Tech": "Network and Systems Technician",
    "Network & Systems Administrator": "Network and Systems Administrator",
    "Network & Systems Specialist I": "Network and Systems Specialist I",
    "Network & Systems Specialist II": "Network and Systems Specialist II",
    "P/T Clerk": "Part-Time Clerk",
    "P/T Court Officer": "Part-Time Court Officer",
    "P/T Driver Messenger": "Part-Time Driver Messenger",
    "P/T Environmental Planner": "Part-Time Environmental Planner",
    "P/T Homemaker": "Part-Time Homemaker",
    "P/T Housing Inspector": "Part-Time Housing Inspector",
    "P/T Maint. Mech I (Home Chore)": "Part-Time Maintenance Mechanic I (Home Chore)",
    "P/T Maint. Mech II (Home Chore)": "Part-Time Maintenance Mechanic II (Home Chore)",
    "P/T Office Assistant": "Part-Time Office Assistant",
    "PT Police Officer": "Part-Time Police Officer",
    "PT Public Safety Dispatcher I": "Part-Time Public Safety Dispatcher I",
    "Registrar Vital Statistics": "Registrar of Vital Statistics",
    "Senior Administrative Asst.": "Senior Administrative Assistant",
    "Senior Citizens Aide": "Senior Citizen Aide",
    "Senior Citizens Center Mgr": "Senior Citizens Center Manager",
    "Sergeant": "Police Sergeant",
    "Sr Water Treatment Plant Oper IB": "Senior Water Treatment Plant Operator IB",
    "Sr. Administrative Assistant": "Senior Administrative Assistant",
    "Sr. Assessment Clerk": "Senior Assessment Clerk",
    "Sr. Building Inspector": "Senior Building Inspector",
    "Sr. Citizen Program Director": "Senior Citizens Program Director",
    "Sr. WW Tmt Plant Oper 3A": "Senior Wastewater Treatment Plant Operator IIIA",
    "Superintendent of Hwys": "Superintendent of Highways",
    "Town Building/Planning Admin": "Town Building and Planning Administrator",
    "Wastewater Dist. Super.": "Wastewater District Superintendent",
    "Wastewater Tmt Plant Oper II": "Wastewater Treatment Plant Operator II",
    "Wastewater Tmt Plant Oper IIA": "Wastewater Treatment Plant Operator IIA",
    "Wastewater Tmt Plant Oper IIIA": "Wastewater Treatment Plant Operator IIIA",
    "Wastewater Tmt Plnt Oper Train": "Wastewater Treatment Plant Operator Trainee",
    "Water Dist Superintendent": "Water District Superintendent",
    "Water Maint. Crew Leader": "Water Maintenance Crew Leader",
    "Water Treatment Plant Oper IIB": "Water Treatment Plant Operator IIB",
    "Wtr Treatment Plant Oper Trainee": "Water Treatment Plant Operator Trainee",
}


def spell(printed: str, amount: float = 0.0) -> str:
    seat = SEAT.get(printed)
    if seat:
        board = next((b for b, pays in BOARD_PAY.items() if amount in pays), None)
        return f"{seat}, {board}" if board else printed
    return SPELLED.get(printed, printed)
