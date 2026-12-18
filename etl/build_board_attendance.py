"""How often each Town Board member missed votes and meetings, for /board-attendance/.

Reads the voting record parse_meetings.py writes (web/public/data/meetings/
<date>.json) for every meeting from FROM_DATE on: the years the site holds
every meeting.

A member missed a vote when the minutes record them absent for it, or list the
vote without them: since mid-2025 the minutes name only who voted yes and who
voted no. An abstention or recusal is not a missed vote. A member missed a
meeting when they missed every vote taken at it. The minutes don't say why.

The Board in a year is everyone recorded at that year's votes, present or
absent. A year whose Board doesn't come to five people (a vacancy, or a member
who changed mid-year) is reported in `notes` rather than guessed at.

Where the minutes print an attendance table (the 2025 format did, until
mid-year), each member's status is kept with the meeting, and a member listed
absent who still voted, or listed present who missed every vote, goes in
`notes` too.

Writes web/public/data/board-attendance.json. It reads only the site's own
files, so it runs in the meeting pipeline after the voting record is rebuilt.
"""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MEETINGS = ROOT / "web/public/data/meetings"
MINUTES = ROOT / "etl/data/meetings"
OUT = ROOT / "web/public/data/board-attendance.json"
FROM_DATE = "2025-01-01"
VOTED = {"aye", "nay", "abstain"}
# A resolution needs the yes votes of a majority of the whole Board (Town Law 63).
NEEDED = 3

ROLL_HEAD = re.compile(r"Attendee Name\s+Title\s+Status\s+Arrived")
ROLL_ROW = re.compile(r"^\s*(.+?)\s+(?:Supervisor|Councilman|Councilwoman|Council ?[Mm]ember)\s+(Present|Absent|Late|Remote)\b")


def roll_call(slug: str) -> dict[str, str]:
    """The attendance table at the top of the minutes, by last name, if there is one."""
    path = MINUTES / f"{slug}-minutes.txt"
    if not path.exists():
        return {}
    lines = path.read_text(encoding="utf-8", errors="ignore").split("\n")
    for i, line in enumerate(lines[:80]):
        if ROLL_HEAD.search(line):
            out = {}
            for row in lines[i + 1:i + 12]:
                m = ROLL_ROW.match(row)
                if not m:
                    break
                out[m.group(1).split()[-1]] = m.group(2)
            return out
    return {}


def board_by_year(meetings: list[dict]) -> dict[str, list[str]]:
    """Everyone recorded at a year's votes, the Supervisor first."""
    seen: dict[str, list[str]] = {}
    supervisor: dict[str, Counter] = {}
    for m in meetings:
        year = m["slug"][:4]
        order = seen.setdefault(year, [])
        for r in m.get("resolutions", []):
            for last in (r.get("votes") or {}):
                if last not in order:
                    order.append(last)
        for p in m.get("roster", []):
            if p.get("title") == "Supervisor":
                supervisor.setdefault(year, Counter())[p["last"]] += 1
    for year, order in seen.items():
        if supervisor.get(year):
            head = supervisor[year].most_common(1)[0][0]
            if head in order:
                order.remove(head)
                order.insert(0, head)
    return seen


def build(meetings: list[dict], rolls: dict[str, dict[str, str]] | None = None) -> dict:
    rolls = rolls or {}
    board = board_by_year(meetings)
    names: dict[str, str] = {}
    titles: dict[str, Counter] = {}
    for m in meetings:
        for p in m.get("roster", []):
            names.setdefault(p["last"], p["name"])
            titles.setdefault(p["last"], Counter())[p.get("title") or ""] += 1

    notes = [f"{year}: {len(members)} members recorded at votes ({', '.join(members)}), not five" for year, members in board.items() if len(members) != 5]
    rows: dict[str, dict] = {}
    held, without, absences = [], [], []
    implications = {"resolutions": 0, "withEmptySeat": 0, "threeVoting": 0, "bareMinimum": [], "couldHaveChanged": [], "failed": []}

    for m in meetings:
        slug, year = m["slug"], m["slug"][:4]
        members = board.get(year, [])
        voted = [r for r in m.get("resolutions", []) if r.get("votes")]
        if not voted:
            without.append({"date": slug, "type": m.get("type"), "status": (m.get("officialRecord") or {}).get("status")})
            continue
        missed = Counter()
        numbers: dict[str, list[str]] = {}
        for r in voted:
            votes = r["votes"]
            gone = [last for last in members if votes.get(last) not in VOTED]
            for last in gone:
                missed[last] += 1
                numbers.setdefault(last, []).append(r.get("number"))
            ayes = sum(1 for v in votes.values() if v == "aye")
            implications["resolutions"] += 1
            if r.get("adopted") is False and r.get("tag") != "tabled":
                implications["failed"].append({"date": slug, "number": r.get("number"), "title": r.get("title"), "result": r.get("result"), "missing": gone, "ayes": ayes})
            if gone:
                implications["withEmptySeat"] += 1
                item = {"date": slug, "number": r.get("number"), "title": r.get("title"), "result": r.get("result"), "missing": gone, "ayes": ayes}
                if r.get("adopted") and ayes == NEEDED:
                    implications["bareMinimum"].append(item)
                if r.get("adopted") is False and r.get("tag") != "tabled" and ayes < NEEDED <= ayes + len(gone):
                    implications["couldHaveChanged"].append(item)
            if len(members) - len(gone) == NEEDED:
                implications["threeVoting"] += 1
        n = len(voted)
        all_gone = [last for last in members if missed[last] == n]
        # The resolutions themselves when there are few enough to list.
        some_gone = [{"last": last, "missed": missed[last], **({"numbers": numbers[last]} if missed[last] <= 5 else {})} for last in members if 0 < missed[last] < n]
        roll = rolls.get(slug, {})
        for last, status in roll.items():
            if status == "Absent" and missed[last] < n:
                notes.append(f"{slug}: {last} is listed absent but voted on {n - missed[last]} of {n}")
            if status == "Present" and missed[last] == n:
                notes.append(f"{slug}: {last} is listed present but missed every vote")
        held.append({"date": slug, "type": m.get("type"), "resolutions": n})
        if all_gone or some_gone:
            absences.append({"date": slug, "type": m.get("type"), "resolutions": n, "missedAll": all_gone, "missedSome": some_gone, **({"rollCall": roll} if roll else {})})
        for last in members:
            row = rows.setdefault(last, {"last": last, "name": names.get(last, last), "title": (titles.get(last) or Counter({"": 1})).most_common(1)[0][0], "byYear": {}})
            y = row["byYear"].setdefault(year, {"meetings": 0, "missed": 0, "partly": 0, "votes": 0, "votesMissed": 0})
            y["meetings"] += 1
            y["votes"] += n
            y["votesMissed"] += missed[last]
            y["missed"] += missed[last] == n
            y["partly"] += 0 < missed[last] < n

    supervisor_absent = [a["date"] for a in absences if board.get(a["date"][:4]) and board[a["date"][:4]][0] in a["missedAll"]]
    members_out = []
    for row in rows.values():
        total = {k: sum(y[k] for y in row["byYear"].values()) for k in ("meetings", "missed", "partly", "votes", "votesMissed")}
        members_out.append({**row, **total})
    years = {y: {"members": board[y], "meetings": sum(1 for h in held if h["date"][:4] == y), "resolutions": sum(h["resolutions"] for h in held if h["date"][:4] == y)} for y in sorted(board)}

    return {
        "from": held[0]["date"] if held else None,
        "to": held[-1]["date"] if held else None,
        "meetings": len(held),
        "resolutions": implications["resolutions"],
        "years": years,
        "members": members_out,
        "absences": absences,
        "withoutVotes": without,
        "supervisorAbsent": supervisor_absent,
        "implications": implications,
        "notes": notes,
    }


def main() -> int:
    files = sorted(p for p in MEETINGS.glob("20??-??-??.json") if p.stem >= FROM_DATE)
    meetings = [json.loads(f.read_text(encoding="utf-8")) for f in files]
    for m, f in zip(meetings, files):
        m.setdefault("slug", f.stem)
    rolls = {m["slug"]: r for m in meetings if (r := roll_call(m["slug"]))}
    data = build(meetings, rolls)
    OUT.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"board attendance: {data['meetings']} meetings with votes, {data['resolutions']} resolutions, "
          f"{len(data['absences'])} meetings with a member missing, {len(data['withoutVotes'])} without a vote record")
    for note in data["notes"]:
        print(f"  note: {note}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
