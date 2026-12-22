"""Town Board minutes from 2015 to 2024, for /board-attendance/. Run by hand.

The site's voting record starts in January 2025, but attendance is counted back
to 2015. This reads every Town Board meeting from SINCE up to that start on the
Town's CivicClerk portal and keeps, of each set of minutes, only what attendance
needs: the heading, who attended and the votes. What people said, the
resolutions' full text and their attachments are left out.

The minutes come in three layouts:

- from September 2018, an attendance table and a recorded roll for every vote;
- before that, a transcript that opens with a list of who was PRESENT. Only the
  list is kept: the transcripts' votes are speech, and aren't counted. As a check
  on the list, everyone on it has to be called in the roll calls that follow, and
  nobody left off it may be;
- some of those are scanned pages with no text, read here with tesseract. Each
  scanned list was checked by eye against the page on December 22, 2026.

Writes etl/data/past-minutes/<date>.txt and manifest.json, which records each
file's portal number, size and SHA-256, and the meetings the portal lists with no
minutes. It stops if a year's resolution numbers have a gap that no missing
meeting explains, so a vote it failed to read can't pass unnoticed.

These minutes are finished, so the twice-daily sync doesn't fetch them again.
build_board_attendance.py reads the files. Needs poppler-utils and tesseract.
"""

from __future__ import annotations

import hashlib
import io
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.parse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import pypdf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_board_attendance import FROM_DATE, PAST, ROLL_HEAD, SINCE, attendance_list, roll_rows  # noqa: E402
from fetch_meetings import API, file_label, http_get, is_minutes, now_iso, stream_url  # noqa: E402
from parse_meetings import ITEM, RES_HEADING, RESNUM, VOTES_END, parse_meeting  # noqa: E402
from pdf_limits import raise_town_document_limits  # noqa: E402

raise_town_document_limits()

CUT = "[Left out here: what was said at the meeting. The Town's portal has the full minutes.]"
SCANNED = "[Read from a scanned page.]"
# Numbers the Town never used, checked by hand: no minutes of the time mention them.
UNUSED = {"2024-769"}
# Posted as minutes, but it is the meeting's agenda and doesn't say who came.
AGENDA_ONLY = {"2015-12-31"}
# Special meetings with no resolutions, read one by one: budget presentations and public hearings.
NO_VOTES = {"2020-10-01", "2022-09-27", "2024-05-20", "2024-05-29", "2024-09-26"}
# Someone speaking, or the clerk calling the roll aloud, between an item's title and its result.
SPEECH = re.compile(r"^\s*(?:(?:Supervisor|Councilman|Councilwoman|Council ?member|Deputy|Mr\.|Mrs\.|Ms\.)\s.{1,40}:|[A-Z][a-z]+ [A-Z][A-Za-z’'-]+:|The Vote:|Vote Continued:|Resolution #\s*\d+\s*$|\()")
# Another part of the meeting set between two lots of resolutions, such as a swearing-in.
OTHER_SECTION = re.compile(r"^\s*[IVXL]+\.\s+(?:[A-Z][A-Z0-9 ,.&#'’()/-]{4,}\s*$|OATH|Swearing|Notice|Proclamation)")
CALLED = re.compile(r"The Vote\s*:?(.*?)(?=Resolution\s*#|Resolution (?:is )?(?:not )?adopted|The Vote|\Z)", re.I | re.S)


def layout_text(pdf: bytes, last_page: int | None = None) -> str:
    with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
        f.write(pdf)
        f.flush()
        pages = ["-l", str(last_page)] if last_page else []
        return subprocess.run(["pdftotext", "-layout", *pages, f.name, "-"], capture_output=True, text=True, check=True, timeout=120).stdout


def scanned_text(pdf: bytes) -> str:
    """The first two pages of a scan, where the attendance list is."""
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "in.pdf").write_bytes(pdf)
        subprocess.run(["pdftoppm", "-r", "130", "-l", "2", "-gray", "-png", f"{tmp}/in.pdf", f"{tmp}/p"], check=True, timeout=120)
        one = {**os.environ, "OMP_THREAD_LIMIT": "1"}  # several scans are read at once, one thread each
        return "\n".join(
            subprocess.run(["tesseract", str(p), "-", "--psm", "6"], capture_output=True, text=True, check=True, timeout=120, env=one).stdout
            for p in sorted(Path(tmp).glob("p-*.png"))
        )


def read_to_adjournment(pdf: bytes) -> tuple[str, int]:
    """The pages up to where the votes end. The resolutions' full text, often hundreds of pages, comes after."""
    reader, text = pypdf.PdfReader(io.BytesIO(pdf)), ""
    for page in reader.pages:
        text += ("\n" if text else "") + (page.extract_text() or "")
        votes = RES_HEADING.search(text)
        if votes and VOTES_END.search(text, votes.start()):
            break
    return text, len(reader.pages)


def quiet(votes: str) -> str:
    """The votes without what was said between an item's title and its result, or in another part of the meeting."""
    out, speech, elsewhere = [], False, False
    for line in votes.split("\n"):
        item = ITEM.match(line)
        if RES_HEADING.match(line):
            speech = elsewhere = False
        elif OTHER_SECTION.match(line):
            elsewhere = True
        elif re.match(r"\s*RESULT\s*:", line) or (item and RESNUM.match(item.group(2))):
            speech = False
        elif SPEECH.match(line):
            speech = True
        if not speech and not elsewhere:
            out.append(line)
    return "\n".join(out)


def trim(text: str) -> str:
    """The heading and attendance table, then the votes, with everything between and after left out."""
    lines = text.split("\n")
    top = next((i for i, line in enumerate(lines[:80]) if ROLL_HEAD.search(line)), None)
    # A few special meetings print no table; the heading alone still gives the date and type.
    head = lines[:20] if top is None else lines[: top + 1 + len(roll_rows(lines[top + 1 :]))]
    first = RES_HEADING.search(text)
    if not first:
        return "\n".join([*head, CUT]) + "\n"
    end = VOTES_END.search(text, first.start())
    return "\n".join([*head, CUT, quiet(text[first.start() : end.end() if end else len(text)]).rstrip()]) + "\n"


def trim_list(text: str, scanned: bool) -> str:
    """A transcript's heading and its lists of who was present and absent."""
    kept = attendance_list(text)[1]
    return "\n".join([*([SCANNED] if scanned else []), *(line.rstrip() for line in kept), CUT]) + "\n"


def check_calls(date: str, text: str) -> None:
    """Everyone on a transcript's PRESENT list is called to vote, and nobody off it is."""
    roll = attendance_list(text)[0]
    calls = CALLED.findall(re.sub(r"(?m)^\s*\d+\s", "", text))
    if len(calls) < 5:
        return  # a hearing or a short special meeting, with too few roll calls to compare
    here = {last for last, status in roll.items() if status == "Present"}
    for last in here:
        if not any(re.search(rf"\b{last.replace('-', '[- ]')}\b", c) for c in calls):
            raise SystemExit(f"{date}: {last} is listed present but never called to vote")
    for last in {last for last, status in roll.items() if status == "Absent"}:
        if any(re.search(rf"\b{last.replace('-', '[- ]')}\s*,\s*(?:yes|no)\b", c, re.I) for c in calls):
            raise SystemExit(f"{date}: {last} is listed absent but votes")


def events() -> list[dict]:
    where = f"categoryName eq 'Town Board' and startDateTime ge {SINCE}T00:00:00Z and startDateTime lt {FROM_DATE}T00:00:00Z"
    url, out = f"{API}/Events?$filter={urllib.parse.quote(where)}&$orderby=startDateTime", []
    while url:
        page = json.loads(http_get(url))
        out += page["value"]
        url = page.get("@odata.nextLink")
    return out


def download(file_id: int) -> bytes:
    """The file from the portal, or from PAST_MINUTES_CACHE when set, to work on the reading without downloading again."""
    cache = os.environ.get("PAST_MINUTES_CACHE")
    path = Path(cache) / f"{int(file_id)}.pdf" if cache else None
    if path and path.exists():
        return path.read_bytes()
    pdf = http_get(stream_url(file_id))
    if path:
        path.write_bytes(pdf)
    return pdf


def fetch(event: dict) -> dict | None:
    """One portal entry's minutes, cut down to what attendance needs."""
    date = event["startDateTime"][:10]
    files = event.get("publishedFiles") or []
    if files and all("INDEX" in str(f.get("name")) for f in files):
        return None  # the year's index of resolutions, filed under January 1: not a meeting
    out = {"date": date, "eventId": event["id"], "special": "Special" in str(event.get("eventName")), "minutes": None}
    minutes = next((f for f in files if is_minutes(f)), None)
    if not minutes:
        return out
    pdf = download(minutes["fileId"])
    pages = len(pypdf.PdfReader(io.BytesIO(pdf)).pages)
    first = layout_text(pdf, 3)
    scanned = len(first.strip()) < 100
    if scanned:
        first = scanned_text(pdf)
    if ROLL_HEAD.search(first) or not attendance_list(first)[0]:
        layout, kept = "table", trim(read_to_adjournment(pdf)[0]) if not scanned else first
    else:
        layout, kept = "list", trim_list(first, scanned)
        if not scanned:
            check_calls(date, layout_text(pdf))
    if date in AGENDA_ONLY:
        layout, kept = "agenda", None
    opened = re.search(r"called to order at\s+([\d:]+ ?[AP]M)", first)
    out["minutes"] = {
        "fileId": minutes["fileId"], "label": file_label(minutes), "name": minutes.get("name"), "sourceUrl": stream_url(minutes["fileId"]),
        "pages": pages, "bytes": len(pdf), "sha256": hashlib.sha256(pdf).hexdigest(), "layout": layout, **({"scanned": True} if scanned else {}),
    }
    special = out["special"] or bool(re.search(r"special", " ".join((kept or "").split("\n")[:14]), re.I))
    return {**out, "special": special, "text": kept, "opened": opened.group(1) if opened else None}


def keep(found: list[dict]) -> dict[str, dict]:
    """One entry per meeting, by date. The portal files some meetings twice; a second meeting on a day gets "-2"."""
    out: dict[str, dict] = {}
    opened: dict[str, list] = {}
    for m in sorted(found, key=lambda m: (m["date"], bool(m["minutes"] and m["minutes"].get("scanned")), m["eventId"])):
        date = m["date"]
        if date in opened and m.get("opened") in opened[date]:
            out[date]["special"] |= m["special"]  # the same meeting again, sometimes under its fuller name
            continue
        slug = date if date not in out else f"{date}-2"
        opened.setdefault(date, []).append(m.get("opened"))
        if m.get("text"):
            (PAST / f"{slug}.txt").write_text(m["text"], encoding="utf-8")
        out[slug] = {"eventId": m["eventId"], "special": m["special"], "minutes": m["minutes"]}
    return out


def gaps(meetings: dict[str, dict]) -> list[str]:
    """Votes that weren't read: meetings with none, and runs of resolution numbers no missing meeting explains."""
    missing = [s[:10] for s, m in meetings.items() if not m["minutes"]]
    transcripts = {s[:4] for s, m in meetings.items() if m["minutes"] and m["minutes"]["layout"] == "list"}
    seen: dict[str, dict[int, str]] = {}
    out = []
    for slug, m in meetings.items():
        if m["minutes"] and m["minutes"]["layout"] == "table":
            resolutions = parse_meeting(PAST / f"{slug}.txt")["resolutions"]
            if not resolutions and slug not in NO_VOTES:
                out.append(f"no votes at all on {slug}")
            for r in resolutions:
                if r["number"]:
                    seen.setdefault(r["number"][:4], {}).setdefault(int(r["number"][5:]), slug[:10])
    for year, numbers in seen.items():
        run: list[int] = []
        # A year that began with transcripts is checked from the first vote read.
        for n in range(min(numbers) if year in transcripts else 1, max(numbers) + 2):
            if n not in numbers and n <= max(numbers) and f"{year}-{n}" not in UNUSED:
                run.append(n)
            elif run:
                # Early 2021 wasn't numbered in date order, so either end can be the later one.
                before, after = sorted((numbers.get(run[0] - 1, f"{year}-01-01"), numbers.get(run[-1] + 1, f"{year}-12-31")))
                if not any(before <= d <= after for d in missing):
                    out.append(f"{year}-{run[0]} to {run[-1]}, between {before} and {after}")
                run = []
    return out


def main() -> int:
    PAST.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as pool:  # reading the PDFs is the slow part
        meetings = keep([m for m in pool.map(fetch, events()) if m])
    unread = gaps(meetings)
    if unread:
        raise SystemExit("Votes are missing from the minutes as read: " + "; ".join(unread))
    (PAST / "manifest.json").write_text(json.dumps({"since": SINCE, "until": FROM_DATE, "fetchedAt": now_iso(), "meetings": meetings}, indent=1) + "\n", encoding="utf-8")
    without = [s for s, m in meetings.items() if not m["minutes"]]
    print(f"{len(meetings) - len(without)} sets of minutes kept in {PAST.name}/; none on the portal for {', '.join(without) or 'any'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
