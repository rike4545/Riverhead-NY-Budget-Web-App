#!/usr/bin/env python3
"""Fetch the current Town Board meeting timeline from official Riverhead sources.

Resident-facing rule: dates and listed items must be explicitly published by the
Town. Regular Town Board dates are reconciled to the Town's annual meeting
schedule or, for a year that page does not show yet, to the resolution in which
the Board set the dates. Resolution items come only from the published Resolutions section of
an Agenda / Agenda Packet. Public hearings come only from that agenda section
or the Town's official Public Hearings calendar for the same date.

Writes web/public/data/meetings/upcoming.json. The weekly full ETL and the
lightweight daily meeting sync both refresh this file.
"""

import html
import io
import json
import re
import ssl
import subprocess
import urllib.parse
from datetime import date, datetime, timedelta
from html.parser import HTMLParser
from pathlib import Path
from zoneinfo import ZoneInfo

from pdf_limits import raise_town_document_limits
from safe_http import CURL_SAFE_ARGS, require_public_https

raise_town_document_limits()

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "web/public/data/meetings"
PACKETS = ROOT / "etl/data/meetings"
API = "https://riverheadny.api.civicclerk.com/v1"
PORTAL = "https://riverheadny.portal.civicclerk.com/"
SCHEDULE_PAGE = "https://www.townofriverheadny.gov/282/Town-Board-Meeting-Schedule"
SCHEDULE_TITLE = "Town of Riverhead Town Board Meeting Schedule"
CALENDAR_PAGE = "https://www.townofriverheadny.gov/calendar.aspx"
NY = ZoneInfo("America/New_York")
RECENT_DAYS = 14
FULL_YEAR = 20  # the Board meets twice a month, so fewer dates than this is a schedule only partly read

MONTHS = {
    name: number for number, name in enumerate(
        ("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"),
        start=1,
    )
}


def http_get(url):
    require_public_https(url)
    try:
        import requests
        r = requests.get(url, timeout=60)
        r.raise_for_status()
        return r.content
    except Exception as exc:
        if not isinstance(exc, (ssl.SSLError, OSError)) and "SSL" not in str(exc):
            raise
        out = subprocess.run(["curl", "-sf", *CURL_SAFE_ARGS, url], capture_output=True, check=True)
        return out.stdout


def list_schedule():
    since = (datetime.now(NY) - timedelta(days=RECENT_DAYS)).strftime("%Y-%m-%dT00:00:00Z")
    filt = urllib.parse.quote(f"categoryName eq 'Town Board' and startDateTime ge {since}")
    url = f"{API}/Events?$filter={filt}&$orderby=startDateTime"
    events = []
    for _ in range(20):
        data = json.loads(http_get(url))
        events.extend(data["value"])
        url = data.get("@odata.nextLink")
        if not url:
            break
    return events


def start(year, month, day, hour, minute, half):
    """"2027-01-05T14:00", Riverhead time, or the day alone when no time is printed."""
    on = date(year, MONTHS[month], int(day)).isoformat()
    return f"{on}T{int(hour) % 12 + (12 if half.lower() == 'p' else 0):02}:{minute or '00'}" if hour else on


def published_regular_meeting_dates():
    """Return regular dates explicitly printed on the Town Board schedule page,
    each with the time printed beside it.

    If the Town page cannot be parsed, return an empty set and let CivicClerk
    remain the fallback rather than deleting meetings because of a scraper error.
    """
    try:
        raw = http_get(SCHEDULE_PAGE).decode("utf-8", errors="ignore")
    except Exception:
        return set()
    text = html.unescape(re.sub(r"<[^>]+>", "\n", raw))
    text = re.sub(r"[\t\r ]+", " ", text)
    match = re.search(r"(20\d{2})\s+Meeting Dates(.*?)(?:Related Documents|$)", text, re.I | re.S)
    if not match:
        return set()
    year = int(match.group(1))
    dates = set()
    for month_name, *rest in re.findall(
        r"\b(" + "|".join(MONTHS) + r")\s+(\d{1,2})\b(?:\s+\w+day\s+(\d{1,2})(?::(\d{2}))?\s*([apAP])\.?[mM]\b)?", match.group(2)
    ):
        try:
            dates.add(start(year, month_name, *rest))
        except ValueError:
            continue
    return dates


SCHEDULE_RESOLUTION = re.compile(r"Establishes Time of Regular Meetings of the Town Board\b", re.I)
SCHEDULE_TABLE = re.compile(r"^\s*(20\d{2}) TOWN BOARD MEETING SCHEDULE\s*$(.*?)^\s*Page (\d+) of \d+\s*$", re.I | re.M | re.S)
SCHEDULE_ROW = re.compile(r"(\w+) (\d{1,2}) (\w+day) (\d{1,2}):(\d{2}) ([ap])\.m\.", re.I)


def schedule_table_starts(year, table):
    """The meetings in an adopted schedule, or None unless every row is a real
    date on the weekday printed beside it and the year is all there."""
    starts = []
    for line in map(clean, table.splitlines()):
        if line.split(" ")[0] not in MONTHS:
            continue
        row = SCHEDULE_ROW.fullmatch(line)
        try:
            starts.append(start(year, row[1], row[2], *row.group(4, 5, 6)))
        except (TypeError, ValueError):
            return None
        if date.fromisoformat(starts[-1][:10]).strftime("%A") != row[3]:
            return None
    days = [s[:10] for s in starts]
    return starts if len(starts) >= FULL_YEAR and days == sorted(set(days)) else None


def adopted_schedules(packets=PACKETS, meetings=OUT):
    """The schedules the Board has adopted, by year.

    Every December the Board sets the next year's regular meetings by
    resolution, with the dates attached. The Town's schedule page can take weeks
    to follow: on December 25, 2026 it still showed 2026 alone, and this site
    said no meeting was ahead when the Board had set 24 for 2027. A schedule is
    used once the meeting's own record shows that the Board adopted it.
    """
    found = {}
    for packet in sorted(packets.glob("20??-??-??-vote-packet.txt")):
        record = meetings / f"{packet.name[:10]}.json"
        meeting = json.loads(record.read_text(encoding="utf-8")) if record.exists() else {"resolutions": []}
        vote = next((r for r in meeting["resolutions"] if r.get("adopted") and SCHEDULE_RESOLUTION.search(r["title"])), None)
        if not vote:
            continue
        read = 0
        for year, table, page in SCHEDULE_TABLE.findall(packet.read_text(encoding="utf-8")):
            starts = schedule_table_starts(int(year), table)
            if not starts:
                continue
            read += 1
            document = (meeting.get("officialRecord") or {}).get("votePacket") or {}
            found[int(year)] = {
                "year": int(year),
                "starts": starts,
                "title": f"Resolution {vote['number']}, adopted {meeting['date']} (page {page} of the agenda packet)",
                "url": document.get("portalUrl") or PORTAL,
            }
        if not read:
            print(f"::warning title=Adopted schedule not read::The Board set its meeting dates in Resolution {vote['number']} on "
                  f"{meeting['date']}, but the dates in {packet.name} could not be read, so they are not on the site.")
    return found


def last_schedules(published_path):
    """The schedules in the file already published, one for each year."""
    try:
        last = json.loads(published_path.read_text())
    except (OSError, ValueError):
        return []
    if "officialSchedules" in last:
        return last["officialSchedules"]
    dates = last.get("officialScheduleDates") or []  # a file from before the yearly lists: days without times
    return [{"year": int(y), "starts": [d for d in dates if d[:4] == y], "title": SCHEDULE_TITLE, "url": SCHEDULE_PAGE}
            for y in sorted({d[:4] for d in dates})]


def meeting_schedules(page_dates, adopted, last, this_year):
    """One schedule for each year from last year on, oldest first.

    The Town's page gives the year it shows. The Board's resolution gives a year
    the page has not shown yet. Otherwise the year keeps what was last published:
    last year's dates once the page turns over, and the page's own dates when it
    cannot be read. The Town's site sometimes refuses the request (on October 29,
    2026 it reset the connection), and an empty schedule fails the deploy's check.
    """
    years = {s["year"]: s for s in last}
    for year, schedule in adopted.items():
        if years.get(year, {}).get("url") != SCHEDULE_PAGE:
            years[year] = schedule
    for y in {d[:4] for d in page_dates}:
        years[int(y)] = {"year": int(y), "starts": sorted(d for d in page_dates if d[:4] == y), "title": SCHEDULE_TITLE, "url": SCHEDULE_PAGE}
    return [years[y] for y in sorted(years) if y >= this_year - 1]


def schedule_in_effect(schedules, today):
    """The first schedule with a date still ahead, or the newest when none has one."""
    return next((s for s in schedules if s["starts"][-1][:10] >= today), schedules[-1] if schedules else None)


def missing_meetings(schedules, listed, today):
    """Meetings the Board has set that CivicClerk does not list, as events.

    CivicClerk left out February 17, 2027 and had the other 23 dates in the
    Board's 2027 schedule. Without this the site would have skipped from
    February 2 to March 2.
    """
    return [{"startDateTime": f"{at}:00Z", "eventName": "Town Board Meeting"}
            for s in schedules for at in s["starts"] if "T" in at and at[:10] >= today and at[:10] not in listed]


# CivicClerk returns Riverhead meeting clock times with a trailing Z. The site
# treats those clock values as local Riverhead time rather than shifting 2 PM to
# 10 AM during daylight time.
def event_local_datetime(value):
    try:
        return datetime.fromisoformat(value[:19]).replace(tzinfo=NY)
    except (TypeError, ValueError):
        return None


DOCKET_ITEM = re.compile(r"^\s*(\d+)\.\s*(20\d{2}-\d{3,4})\s*(.*\S)?\s*$")
ROMAN_SECTION = re.compile(r"^\s*[IVXLCDM]+\.\s+(.+?)\s*$", re.I)
FOOTER = re.compile(r"Town of Riverhead|www\.townofriverhead|Page \d+", re.I)


def clean(value):
    return re.sub(r"\s+", " ", value or "").strip()


def section_lines(text, section_name):
    """Return only lines inside one explicitly headed agenda section."""
    lines = text.splitlines()
    start = None
    target = section_name.lower()
    for i, line in enumerate(lines):
        m = ROMAN_SECTION.match(line)
        if m and clean(m.group(1)).lower() == target:
            start = i + 1
            break
    if start is None:
        return []
    out = []
    for line in lines[start:]:
        if ROMAN_SECTION.match(line):
            break
        out.append(line)
    return out


def normalize_hearing_title(value):
    value = clean(value.lstrip("●•-* "))
    value = re.sub(r"^\d{1,2}:\d{2}\s*(?:AM|PM)\s+", "", value, flags=re.I)
    value = re.sub(r"^Public Hearing\s*[-–—:]\s*", "", value, flags=re.I)
    return clean(value)


def extract_from_agenda(text):
    """Extract only explicitly listed Resolutions and Public Hearings sections."""
    docket = []
    cur = None
    for line in section_lines(text, "Resolutions"):
        if FOOTER.search(line):
            continue
        m = DOCKET_ITEM.match(line)
        if m:
            if cur:
                docket.append(cur)
            cur = {
                "seq": int(m.group(1)),
                "number": m.group(2),
                "title": clean(m.group(3) or ""),
            }
        elif cur and line.strip():
            cur["title"] = clean(cur["title"] + " " + line.strip())
    if cur:
        docket.append(cur)

    # Reject malformed/duplicate entries rather than expose ambiguous content.
    clean_docket, seen_numbers = [], set()
    for item in docket:
        if not item["title"] or item["number"] in seen_numbers:
            continue
        seen_numbers.add(item["number"])
        clean_docket.append(item)

    hearings = []
    for line in section_lines(text, "Public Hearings"):
        if "public hearing" not in line.lower():
            continue
        title = normalize_hearing_title(line)
        if title and title.lower() != "public hearings" and title not in hearings:
            hearings.append(title)
    return clean_docket, hearings


class HeadingParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_heading = False
        self.parts = []
        self.headings = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() in {"h1", "h2", "h3", "h4", "h5"}:
            self.in_heading = True
            self.parts = []

    def handle_data(self, data):
        if self.in_heading:
            self.parts.append(data)

    def handle_endtag(self, tag):
        if self.in_heading and tag.lower() in {"h1", "h2", "h3", "h4", "h5"}:
            heading = clean(" ".join(self.parts))
            if heading:
                self.headings.append(heading)
            self.in_heading = False
            self.parts = []


def official_calendar_hearings(iso_date):
    """Read only explicitly posted Public Hearing event headings for a date.

    None, not an empty list, when the calendar could not be read: an empty
    list means the Town posted no hearings, and the caller must not mistake an
    outage for that.
    """
    try:
        d = date.fromisoformat(iso_date)
        url = f"{CALENDAR_PAGE}?day={d.day}&month={d.month}&view=list&year={d.year}"
        parser = HeadingParser()
        parser.feed(http_get(url).decode("utf-8", errors="ignore"))
    except Exception:
        return None
    hearings = []
    for heading in parser.headings:
        if "public hearing" not in heading.lower() or heading.lower() == "public hearings":
            continue
        title = normalize_hearing_title(heading)
        if title and title not in hearings:
            hearings.append(title)
    return hearings


def event_item(e):
    dt = e.get("startDateTime", "")
    files = e.get("publishedFiles") or []
    agenda = next(
        (f for f in files if clean(f.get("type", "")).lower() in {"agenda", "agenda packet"}),
        None,
    )
    docket, agenda_hearings = [], []
    if agenda:
        try:
            import pypdf
            pdf = http_get(f"{API}/Meetings/GetMeetingFileStream(fileId={agenda['fileId']},plainText=false)")
            reader = pypdf.PdfReader(io.BytesIO(pdf))
            text = "\n".join((p.extract_text() or "") for p in reader.pages)
            docket, agenda_hearings = extract_from_agenda(text)
        except Exception:
            docket, agenda_hearings = [], []
        # An agenda that was published, and had resolutions the last time, but
        # gave none now (the download failed, or the PDF could not be read) is a
        # read failure, not a Board that withdrew every item. Keep the last
        # docket and say so, as the calendar and the schedule already do.
        if not docket and LAST_DOCKETS.get(dt[:10]):
            docket = list(LAST_DOCKETS[dt[:10]])
            AGENDA_MISSES.append(dt[:10])

    calendar_hearings = official_calendar_hearings(dt[:10]) if dt else []
    if calendar_hearings is None:
        # The Town's calendar did not answer: keep what was last published for
        # this date rather than erase its hearings.
        calendar_hearings = LAST_CALENDAR_HEARINGS.get(dt[:10], [])
        CALENDAR_MISSES.append(dt[:10])
    hearings = []
    for title in calendar_hearings + agenda_hearings:
        if title and title not in hearings:
            hearings.append(title)

    if docket and calendar_hearings:
        items_source = "published-agenda+official-calendar"
    elif docket or agenda_hearings:
        items_source = "published-agenda"
    elif calendar_hearings:
        items_source = "official-calendar"
    else:
        items_source = None

    return {
        "slug": dt[:10],
        "date": dt[:10],
        "startDateTime": dt,
        "type": e.get("eventName", "Town Board Meeting"),
        "agendaPublished": agenda is not None,
        "itemsSource": items_source,
        "docket": docket,
        "hearings": hearings,
    }


ITEM_SOURCE_COMPONENTS = ("published-agenda", "official-calendar")


def _is_board_meeting(item):
    return "board meeting" in clean(item.get("type", "")).lower()


def _start_key(item):
    # Missing start times sort last so they never displace a dated event.
    return item.get("startDateTime") or "9999"


def _prefers(candidate, kept):
    """True when candidate should be the surviving row for a date."""
    candidate_board, kept_board = _is_board_meeting(candidate), _is_board_meeting(kept)
    if candidate_board != kept_board:
        return candidate_board
    return _start_key(candidate) < _start_key(kept)


def _merge_items(kept, other):
    for field in ("hearings", "docket"):
        merged = list(kept.get(field) or [])
        for entry in other.get(field) or []:
            if entry not in merged:
                merged.append(entry)
        kept[field] = merged


def _merge_provenance(kept, other):
    """Carry the dropped row's sourcing onto the survivor that inherits its items.

    A survivor that absorbs a docket must also absorb the reason that docket is
    publishable, or verify-meeting-schedule rejects it: a docket requires
    agendaPublished and an itemsSource naming a published agenda. itemsSource is
    rebuilt as the union of both rows' components in canonical order, so it stays
    one of the four values the verifier allows.
    """
    kept["agendaPublished"] = bool(kept.get("agendaPublished")) or bool(other.get("agendaPublished"))
    sources = (kept.get("itemsSource") or "", other.get("itemsSource") or "")
    components = [c for c in ITEM_SOURCE_COMPONENTS if any(c in s for s in sources)]
    kept["itemsSource"] = "+".join(components) or None


def dedupe_by_slug(items):
    """Collapse events that share a date, keeping the one that is a Board meeting.

    The slug is the date alone, and CivicClerk can carry two events on one day:
    2026-09-24 arrives as both a "Special Town Board Meeting" and a generic
    "One Time Event" at the same hour. Emitting both put two entries with the
    same slug into upcoming.json, which verify-build rejects outright — it reads
    a duplicate slug as a corrupted timeline, and it is right to, because every
    consumer of this file keys on the slug.

    Preference goes to an item whose type names a Board meeting, since that is
    the one a resident is looking for; ties fall to the earlier start. Nothing
    published is discarded: hearings, docket entries and the provenance that
    makes them publishable are merged into the survivor, so a hearing noticed
    against the generic event still reaches the page.
    """
    by_slug = {}
    order = []
    for item in items:
        kept = by_slug.get(item["slug"])
        if kept is None:
            by_slug[item["slug"]] = item
            order.append(item["slug"])
            continue
        if _prefers(item, kept):
            kept, item = item, kept
            by_slug[kept["slug"]] = kept
        _merge_items(kept, item)
        _merge_provenance(kept, item)
    return [by_slug[s] for s in order]


# Filled by build() from the upcoming.json already published, so a run that
# cannot reach the Town's calendar keeps each date's hearings as they were.
LAST_CALENDAR_HEARINGS = {}
CALENDAR_MISSES = []
# The same for each date's resolutions, read from the published agenda.
LAST_DOCKETS = {}
AGENDA_MISSES = []


def last_dockets(published_path):
    """Each date's resolutions that came from a published agenda in the last published file."""
    try:
        last = json.loads(published_path.read_text())
    except (OSError, ValueError):
        return {}
    out = {}
    for m in (last.get("recent") or []) + (last.get("meetings") or []):
        if "published-agenda" in (m.get("itemsSource") or "") and m.get("docket"):
            out[m["date"]] = list(m["docket"])
    return out


def last_calendar_hearings(published_path):
    """Each date's hearings that came from the Town's calendar in the last published file."""
    try:
        last = json.loads(published_path.read_text())
    except (OSError, ValueError):
        return {}
    out = {}
    for m in (last.get("recent") or []) + (last.get("meetings") or []):
        if "official-calendar" in (m.get("itemsSource") or "") and m.get("hearings"):
            out[m["date"]] = list(m["hearings"])
    return out


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    now = datetime.now(NY)
    recent, meetings = [], []
    LAST_CALENDAR_HEARINGS.clear()
    LAST_CALENDAR_HEARINGS.update(last_calendar_hearings(OUT / "upcoming.json"))
    CALENDAR_MISSES.clear()
    LAST_DOCKETS.clear()
    LAST_DOCKETS.update(last_dockets(OUT / "upcoming.json"))
    AGENDA_MISSES.clear()
    page_dates, adopted = published_regular_meeting_dates(), adopted_schedules()
    if len(page_dates) < FULL_YEAR:
        print(f"::warning title=Town Board schedule not refreshed::The Town's schedule page ({SCHEDULE_PAGE}) "
              f"gave {len(page_dates)} dates, not a year's; the ones last published are kept. The next run tries again.")
        page_dates = set()
    schedules = meeting_schedules(page_dates, adopted, last_schedules(OUT / "upcoming.json"), now.year)
    for s in schedules:
        voted = set(adopted.get(s["year"], s)["starts"])
        if voted != set(s["starts"]):
            print(f"::warning title=Meeting dates differ::The Town's {s['year']} schedule page and {adopted[s['year']]['title']} "
                  f"differ on {', '.join(sorted(voted ^ set(s['starts'])))}. The page's dates are used.")
    regular_dates = {at[:10] for s in schedules for at in s["starts"]}
    today = now.strftime("%Y-%m-%d")
    current = schedule_in_effect(schedules, today) or {"starts": [], "title": SCHEDULE_TITLE, "url": SCHEDULE_PAGE}

    eligible = []
    for e in list_schedule():
        item = event_item(e)
        # A normal "Town Board Meeting" must appear on a schedule the Town has
        # set, when one is known. Explicitly named special/emergency meetings
        # remain eligible through CivicClerk.
        if regular_dates and clean(item["type"]).lower() == "town board meeting" and item["date"] not in regular_dates:
            continue
        eligible.append(item)
    missing = missing_meetings(schedules, {item["date"] for item in eligible}, today)
    if missing:
        print(f"On the Board's schedule but not in CivicClerk: {', '.join(e['startDateTime'][:16] for e in missing)}")
    # In order: the apps show the list as it is written.
    eligible = sorted([*eligible, *map(event_item, missing)], key=lambda item: item["startDateTime"])

    # Collapse same-date events before splitting the timeline, not after. Two
    # events on one date can straddle `now` — one already held, one still to
    # come — and deduping each half separately would leave one survivor in each
    # while verify-build checks slug uniqueness across recent + meetings together.
    for item in dedupe_by_slug(eligible):
        local_dt = event_local_datetime(item["startDateTime"])
        if local_dt and local_dt < now:
            recent.append(item)
        else:
            meetings.append(item)

    recent = list(reversed(recent[-6:]))

    payload = {
        "source": {
            "title": "Town of Riverhead Town Board schedule and published meeting items",
            "url": "https://www.townofriverheadny.gov/129/Agendas-Minutes",
        },
        # One year's dates and where they are from: this year's until its last
        # meeting, then next year's. The iPhone app counts this list as one
        # year's, so the other years are only in officialSchedules.
        "scheduleSource": {"title": current["title"], "url": current["url"]},
        "generatedAt": now.strftime("%Y-%m-%d"),
        "officialScheduleDates": [at[:10] for at in current["starts"]],
        "officialSchedules": schedules,
        "recent": recent,
        "meetings": meetings,
    }
    (OUT / "upcoming.json").write_text(json.dumps(payload, indent=1))

    if CALENDAR_MISSES:
        print(f"::warning title=Town calendar not refreshed::The Town's calendar did not answer for "
              f"{len(CALENDAR_MISSES)} meeting date(s) ({', '.join(CALENDAR_MISSES[:6])}); their hearings stay as last published.")
    if AGENDA_MISSES:
        print(f"::warning title=Agenda not read::The published agenda could not be read for "
              f"{len(AGENDA_MISSES)} meeting date(s) ({', '.join(AGENDA_MISSES[:6])}); their resolutions stay as last published.")
    with_items = sum(1 for m in recent + meetings if m["docket"] or m["hearings"])
    print(f"meeting timeline: {len(recent)} recent + {len(meetings)} upcoming ({with_items} with published items)")
    for label, rows in (("recent", recent[:3]), ("next", meetings[:4])):
        for m in rows:
            print(
                f"  {label:6} {m['startDateTime'][:16]}  agenda={m['agendaPublished']} "
                f"docket={len(m['docket'])} hearings={len(m['hearings'])} source={m['itemsSource']}"
            )


if __name__ == "__main__":
    build()
