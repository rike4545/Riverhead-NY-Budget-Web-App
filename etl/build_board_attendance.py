"""How often each Town Board member missed meetings and votes, for /board-attendance/.

Counts by term and by year, from January 2015. Who was on the Board, and when,
comes from web/public/data/office-terms.json. The meetings come from two places:

- from FROM_DATE on, the voting record parse_meetings.py writes
  (web/public/data/meetings/<date>.json), rebuilt on every sync;
- before that, the minutes import_past_minutes.py keeps (etl/data/past-minutes).

A meeting counts when its minutes show who attended, in one of three ways:

- until September 2018, a list of who was PRESENT. A Board member on it attended
  and one left off it didn't. Those minutes are transcripts, so their votes
  aren't counted (`votes` is null);
- then an attendance table, until mid-2025;
- since then, only the votes: a member left off every vote missed the meeting.

An abstention or recusal is not a missed vote. "Late" and "Remote" count as
present. The minutes almost never say why someone was away.

Now and then the older minutes list a member absent and still credit them with a
vote. The table decides the meeting, the vote is left as recorded, and each case
goes in `conflicts` for the page to list.

A person who voted without a term in office-terms.json goes in `unlisted`, and a
member away from RUNNING meetings in a row goes in `notes`: either can mean the
terms need updating, and the page must not count someone who has left office as
absent.

Writes web/public/data/board-attendance.json. It reads only the repo's own files,
so it runs in the meeting pipeline after the voting record is rebuilt.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from parse_meetings import NAME_SUFFIXES, parse_meeting  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
MEETINGS = ROOT / "web/public/data/meetings"
MINUTES = ROOT / "etl/data/meetings"
PAST = ROOT / "etl/data/past-minutes"
TERMS = ROOT / "web/public/data/office-terms.json"
OUT = ROOT / "web/public/data/board-attendance.json"
SINCE = "2015-01-01"
FROM_DATE = "2025-01-01"
VOTED = {"aye", "nay", "abstain"}
# A resolution needs the yes votes of a majority of the whole Board (Town Law 63).
NEEDED = 3
RUNNING = 4
# Voted on the minutes at the start, then recorded absent for every resolution: here for part of the meeting.
LEFT_EARLY = {("2021-09-08", "Hubbard")}

ROLL_HEAD = re.compile(r"Attendee Name\s+Title\s+Status\s+Arrived")
ROLL_ROW = re.compile(
    r"^\s*(.+?)\s+((?:Deputy |Town )?Supervisor|Councilman|Councilwoman|Council ?[Mm]ember)"
    r"\s+(Present|Absent|Late|Remote)\b\s*(\d{1,2}:\d{2} ?[AP]M)?"
)


def roll_rows(lines: list[str]) -> list[str]:
    """The rows under an attendance table's heading, up to the first line that isn't one."""
    out = []
    for line in lines:
        if not ROLL_ROW.match(line):
            break
        out.append(line)
    return out


def roll_call(text: str) -> dict[str, tuple[str, str | None]]:
    """Each Board member's status and arrival time in the attendance table, if there is one."""
    lines = text.split("\n")
    for i, line in enumerate(lines[:80]):
        if not ROLL_HEAD.search(line):
            continue
        out = {}
        for row in roll_rows(lines[i + 1 :]):
            name, title, status, arrived = ROLL_ROW.match(row).groups()
            if title == "Deputy Supervisor":
                continue  # sits in, but isn't a member and has no vote
            words = name.split()
            out[words[-2] if words[-1] in NAME_SUFFIXES else words[-1]] = (status, arrived)
        return out
    return {}


LIST_HEAD = re.compile(r"^\s*(?:\d+\s+)?(MEMBERS PRESENT|PRESENT|ABSENT)\s*:?\s*$", re.I)
LIST_END = re.compile(r"^\s*(?:\d+\s+)?ALSO PRESENT|officially opened|opened the|called to order", re.I)
LIST_ROW = re.compile(r"^\s*(?:\d+\s+)?([A-Z][A-Za-z.’' -]+?)[\s.,]+((?:Deputy |Town )?Supervisor|Councilman|Councilwoman)\b")


def attendance_list(text: str) -> tuple[dict[str, str], list[str]]:
    """Who a transcript's opening lists name as PRESENT and ABSENT, and the lines that say so, from the heading on.

    Until September 2018 the minutes open this way. Some leave an absent member
    off the PRESENT list without printing an ABSENT one, so build() counts a
    member of the Board on neither list as away."""
    lines = text.split("\n")[:130]
    roll, status, start, end = {}, None, None, None
    for i, line in enumerate(lines):
        head = LIST_HEAD.match(line)
        if head:
            status, start = "Absent" if head.group(1).upper() == "ABSENT" else "Present", i if start is None else start
            end = i
        elif status and LIST_END.search(line):
            break
        elif status and (row := LIST_ROW.match(line)):
            name, title = row.groups()
            if title != "Deputy Supervisor":
                roll[re.sub(r"\bJens Smith$", "Jens-Smith", name.strip()).split()[-1]] = status
            end = i
    return (roll, [line for line in lines[: end + 1] if line.strip()]) if roll else ({}, [])


def read_meetings() -> list[dict]:
    """Every meeting with minutes: {slug, type, resolutions, roll, counted, file}. `counted` is False where the votes aren't."""
    out = []
    for slug, m in json.loads((PAST / "manifest.json").read_text(encoding="utf-8"))["meetings"].items():
        path = PAST / f"{slug}.txt"
        if not path.exists():
            continue
        text, listed = path.read_text(encoding="utf-8"), m["minutes"]["layout"] == "list"
        out.append({
            "slug": slug, "type": "Special Meeting" if m.get("special") else "Regular Meeting", "file": m["minutes"]["fileId"], "counted": not listed,
            "resolutions": [] if listed else parse_meeting(path)["resolutions"],
            "roll": {last: (status, None) for last, status in attendance_list(text)[0].items()} if listed else roll_call(text),
        })
    for path in sorted(MEETINGS.glob("20??-??-??.json")):
        if path.stem >= FROM_DATE:
            minutes = MINUTES / f"{path.stem}-minutes.txt"
            text = minutes.read_text(encoding="utf-8", errors="ignore") if minutes.exists() else ""
            out.append({**json.loads(path.read_text(encoding="utf-8")), "slug": path.stem, "roll": roll_call(text), "counted": True})
    return out


def board_on(terms: list[dict], date: str) -> list[str]:
    """The Board on a date, the Supervisor first."""
    seated = [t for t in terms if t["starts"] <= date <= t["ends"]]
    return [t["last"] for t in sorted(seated, key=lambda t: t["office"] != "supervisor")]


def empty() -> dict:
    return {"meetings": 0, "missed": 0, "missedSpecial": 0, "partly": 0, "votes": 0, "votesMissed": 0}


def build(meetings: list[dict], terms: list[dict], no_minutes: list[dict] = (), vacancies: list[dict] = ()) -> dict:
    years: dict[str, dict] = {}
    for gone in no_minutes:
        years.setdefault(gone["date"][:4], {"meetings": [], "notCounted": []})["notCounted"].append(gone)
    tallies: dict[tuple[str, str], dict] = {}
    marks: dict[tuple[str, str], str] = {}
    absences, conflicts, unlisted, elsewhere, notes = [], [], [], [], []
    away: dict[str, int] = {}
    imp = {"from": None, "resolutions": 0, "withEmptySeat": 0, "threeVoting": 0, "bareMinimum": [], "couldHaveChanged": [], "failed": []}

    for m in sorted(meetings, key=lambda m: m["slug"]):
        date, kind, counted = m["slug"][:10], m.get("type"), m.get("counted", True)
        y = years.setdefault(date[:4], {"meetings": [], "notCounted": []})
        voted = [r for r in m.get("resolutions", []) if r.get("votes")]
        roll = m.get("roll") or {}
        file = {"file": m["file"]} if m.get("file") else {}
        if not voted and not roll:
            y["notCounted"].append({"date": date, "type": kind, "why": "attendance not recorded", **file})
            continue
        board = board_on(terms, date)
        empty_seats = sum(1 for v in vacancies if v["from"] <= date <= v["to"])
        if len(board) + empty_seats != 5:
            notes.append(f"{date}: office-terms.json seats {len(board)} members ({', '.join(board)}), not five")
        strangers = {last for r in voted for last in r["votes"] if last not in board} | {last for last in roll if last not in board}
        unlisted += [{"date": date, "last": last} for last in sorted(strangers)]

        missed: dict[str, list[str | None]] = {last: [] for last in board}
        for r in voted:
            gone = [last for last in board if r["votes"].get(last) not in VOTED]
            for last in gone:
                missed[last].append(r.get("number"))
            ayes = sum(1 for v in r["votes"].values() if v == "aye")
            lost = r.get("adopted") is False and r.get("tag") != "tabled"
            if lost and "UNANIMOUS" in (r.get("result") or "").upper():
                ayes = 0  # "NOT ADOPTED [UNANIMOUS]" lists as AYES those who agreed to turn it down
            item = {"date": date, "number": r.get("number"), "missing": gone, "ayes": ayes, **file}
            imp["from"] = imp["from"] or date
            imp["resolutions"] += 1
            imp["withEmptySeat"] += bool(gone)
            imp["threeVoting"] += len(board) - len(gone) == NEEDED
            if lost:
                imp["failed"].append(item)
            if gone and r.get("adopted") and ayes == NEEDED:
                imp["bareMinimum"].append(item)
            if gone and lost and ayes < NEEDED <= ayes + len(gone):
                imp["couldHaveChanged"].append(item)

        n = len(voted)
        y["meetings"].append({"date": date, "type": kind, "votes": n if counted else None, **file})
        all_gone, some_gone = [], []
        for last in board:
            status, arrived = roll.get(last, ("Absent" if roll and not counted else None, None))
            k = len(missed[last])
            absent = status == "Absent" if status else 0 < k == n
            if absent:
                all_gone.append(last)
                if k < n:
                    held = [r.get("number") for r in voted if r["votes"].get(last) in VOTED]
                    conflicts.append({"date": date, "last": last, "numbers": held, "votes": n, **file})
            elif k:
                # The resolutions themselves when there are few enough to list.
                some_gone.append({"last": last, "missed": k, **({"numbers": missed[last]} if k <= 5 else {})})
                if k == n and (date, last) not in LEFT_EARLY:
                    notes.append(f"{date}: {last} is listed {status.lower()} but missed every vote")
            if status in ("Late", "Remote"):
                elsewhere.append({"date": date, "last": last, "status": status, **({"arrived": arrived} if arrived else {})})
            t = tallies.setdefault((last, date[:4]), empty())
            special = absent and kind == "Special Meeting"
            for key, add in (("meetings", 1), ("missed", absent), ("missedSpecial", special), ("partly", bool(k) and not absent), ("votes", n), ("votesMissed", k)):
                t[key] += int(add)
            marks[last, date[:4]] = marks.get((last, date[:4]), "").ljust(len(y["meetings"]) - 1, "-") + ("a" if absent else "m" if k else "p")
            away[last] = away.get(last, 0) + 1 if absent else 0
            if away[last] == RUNNING:
                notes.append(f"{last} is away from {RUNNING} meetings running to {date}: if they have left office, end their term in office-terms.json")
        if all_gone or some_gone:
            absences.append({"date": date, "type": kind, "votes": n if counted else None, "missedAll": all_gone, "missedSome": some_gone, **file})

    dates = [x["date"] for v in years.values() for x in v["meetings"]]
    first, last_date = (min(dates), max(dates)) if dates else (None, None)
    rows = []
    for t in terms:
        by_year = {
            y: {**tallies[t["last"], y], "marks": marks[t["last"], y].ljust(len(years[y]["meetings"]), "-")}
            for y in sorted(years) if t["starts"][:4] <= y <= t["ends"][:4] and (t["last"], y) in tallies
        }
        if not by_year:
            continue
        # Only votes the site counts, so a term that began in the transcripts says from when.
        with_votes = [x["date"] for y in by_year for x in years[y]["meetings"] if x["votes"] is not None and t["starts"] <= x["date"] <= t["ends"]]
        rows.append({
            "last": t["last"], "name": t["name"], "office": t["office"], "starts": t["starts"], "ends": t["ends"],
            "covers": "partly" if t["starts"] < SINCE else "so far" if last_date <= t["ends"] else "whole",
            "votesFrom": min(with_votes) if with_votes else None,
            **{k: sum(v[k] for v in by_year.values()) for k in empty()}, "byYear": by_year,
        })

    return {
        "since": SINCE,
        "from": first,
        "to": last_date,
        "meetings": len(dates),
        "years": {y: {**years[y], "board": board_on(terms, max((x["date"] for x in years[y]["meetings"]), default=f"{y}-12-31"))} for y in sorted(years)},
        "terms": rows,
        "absences": absences,
        "supervisorAbsent": [{"date": a["date"], "last": a["missedAll"][0]} for a in absences if a["missedAll"] and board_on(terms, a["date"])[0] == a["missedAll"][0]],
        "elsewhere": elsewhere,
        "conflicts": conflicts,
        "implications": imp,
        "unlisted": unlisted,
        "notes": notes,
    }


def past_without_minutes() -> list[dict]:
    """Meetings the portal lists with no usable minutes."""
    out = []
    for slug, m in json.loads((PAST / "manifest.json").read_text(encoding="utf-8"))["meetings"].items():
        kind = "Special Meeting" if m.get("special") else "Regular Meeting"
        if not m["minutes"]:
            out.append({"date": slug[:10], "type": kind, "why": "no minutes"})
        elif m["minutes"]["layout"] == "agenda":
            out.append({"date": slug[:10], "type": kind, "why": "agenda only", "file": m["minutes"]["fileId"]})
    return out


def main() -> int:
    office = json.loads(TERMS.read_text(encoding="utf-8"))
    terms = [t for t in office["terms"] if t["office"] in ("supervisor", "council")]
    data = build(read_meetings(), terms, past_without_minutes(), office["vacancies"])
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"board attendance: {data['meetings']} meetings from {data['from']} to {data['to']}, {data['implications']['resolutions']} votes, "
          f"{len(data['absences'])} meetings with a member missing, {len(data['terms'])} terms")
    for u in data["unlisted"]:
        print(f"  not in office-terms.json: {u['last']}, recorded on {u['date']}")
    for note in data["notes"]:
        print(f"  note: {note}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
