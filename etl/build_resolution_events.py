#!/usr/bin/env python3
"""One list of what each adopted personnel resolution did.

Reads the fiscal companions (web/public/data/meetings/<date>-fiscal.json),
where etl/parse_fiscal_impact.py has put each personnel resolution's own terms
under "personnel" (personnel_terms), and writes
web/public/data/meetings/resolution-events.json: one event per adopted
resolution, with the account the Fiscal Impact Statement charges, so a page
reads hires, departures and board seats from one place instead of re-reading
the companions.

Kinds:
  hires and pay     appointment, reappointment, rehire, promotion,
                    reclassification, status-change, salary-adjustment,
                    salary-schedule
  amendments        amendment: changes the resolution it names, and its terms
                    are applied to that resolution's event
  departures        retirement, resignation, termination, separation
  board seats       board-appointment, board-reappointment

What goes in is what the resolution states. A pay rate, a start date or a term
the text does not give is null. Departures carry the job title only, never a
name: terminations name a payroll file number, and
etl/build_personnel_actions.py decides whether a name may be shown. Board
appointees are named, as the Town's own titles name them.

Only resolutions the vote record shows as adopted are listed; the rest are
counted under "notAdopted".

The reader can miscount: one vote can hire six people in three clauses, and
"Appoints a Senior Accountant" can move someone from another Town job. The votes
kept in etl/data/salary/job-changes.json were read by hand, so where one is on
file it settles how many people a vote gave a job, how many of them were new to
the salaried staff, and the last day of someone who was leaving (checked_votes).
"""
from __future__ import annotations

import json
import re
import statistics
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "etl"))
from build_peer_title_pay import canonical  # noqa: E402
from build_purchasing_power import MIN_ANNUAL  # noqa: E402
import job_records  # noqa: E402
from parse_fiscal_impact import PT_DATE, pt_iso  # noqa: E402

MEETINGS = ROOT / "web/public/data/meetings"
OUT = MEETINGS / "resolution-events.json"

HIRES = ("appointment", "reappointment", "rehire", "promotion", "reclassification",
         "status-change", "salary-adjustment", "salary-schedule")
DEPARTURES = ("retirement", "resignation", "termination", "separation")
BOARDS = ("board-appointment", "board-reappointment")
# "Immediately places her on an unpaid leave until June 8, 2026": hired on one day and paid from a later one (2026-487).
UNPAID_UNTIL = re.compile(rf"\bunpaid\s+leave(?:\s+of\s+absence)?\s+until\s+({PT_DATE})", re.I)


def appointee(title: str) -> str | None:
    """The person a board resolution's title names: "Reappoints Megan Carrick to ..."."""
    m = re.search(r"\b(?:Re)?[Aa]ppoint(?:s|es|ing)?\s+(?:and\s+Appoints\s+)?(.+?)\s+(?:to|as|for)\b", title, re.I)
    if not m:
        tail = re.search(r"\s-\s?([A-Z][a-z'’.-]+\s+[A-Z][a-z'’-]+)$", title)
        return tail.group(1) if tail else None
    name = re.sub(r",?\s*(?:as\s+)?(?:a\s+)?(?:Member|Chair\w*|Vice-?Chair\w*).*$", "", m.group(1)).strip(" ,")
    if not re.match(r"[A-Z][a-z'’.-]+(?:\s+[A-Z]\.?)?\s+[A-Z]", name) or re.search(r"\b(?:Members?|Committee|Board)\b", name):
        return None
    return name


def title_key(title: str | None) -> str | None:
    """A job title in the form the January salary resolutions use, so "Police
    Detective" finds "Detective", "Minibus Driver" finds "Mini-Bus Driver" and
    "Network & Systems" finds "Network and Systems"."""
    if not title:
        return None
    t = re.sub(r"[’']s\b", "", title)
    t = re.sub(r"^(?:Probationary|Provisional|Temporary)\s+", "", t.strip(), flags=re.I)
    t = re.sub(r"&", " and ", t)
    t = re.sub(r"\bmini-?\s?bus\b", "mini bus", t, flags=re.I)
    t = re.sub(r"^Police\s+(?=(?:Detective|Sergeant|Lieutenant|Captain)\b)", "", t.strip(), flags=re.I)
    t = re.sub(r"s$", "", t) if re.search(r"(?:Operator|Dispatcher|Officer|Mechanic|Attendant|Specialist)s$", t) else t
    return canonical(t)


# Year-round staff move the headcount; hourly, seasonal, part-time and unpaid
# appointments are not on the January salary resolutions and are left out.
def year_round(e: dict) -> bool:
    return not e.get("partTime") and (e.get("pay") or {}).get("basis") not in ("hourly", "unpaid", "no-change")


def salaried_in_january(year: int) -> dict[str, dict]:
    """person id -> their job's line, for everyone the January salary resolutions put on a yearly salary.

    From the lists checked by hand, which spell a job one way ("Assistant Superintendent of Recreatiob" is the Assistant
    Superintendent of Recreation I) and tell someone's job from a second post or a stipend. Where the list still printed a job
    the Board had already changed, the title is the one the person held.
    """
    held = {b["person"]: b["held"] for b in job_records.record()["behind"] if b["year"] == year}
    lines = {p: job_records.on_staff(p).get(year) for p in job_records.by_person()}
    return {p: {**r, "title": held.get(p, r["title"])} for p, r in lines.items() if r and r["per"] == "year" and r["amount"] >= MIN_ANNUAL}


def checked_votes(events: list[dict], year: int) -> None:
    """Put the votes read by hand over what the reader took from the packets, for one year's events.

    Adds, where the vote is on file: "job", the job's title as the checked lists spell it; "newStaff", how many of the people
    hired were not already salaried staff; "fromPosition", the salaried job someone moved from; and for a departure
    "salaried", whether the person was on a yearly salary, and the day it took effect.
    """
    record = job_records.record()
    gave: dict[str, list[dict]] = defaultdict(list)
    ended: dict[str, list[dict]] = defaultdict(list)
    for key, votes in (("changes", gave), ("left", ended)):
        for c in record[key]:
            if c.get("resolution"):
                votes[c["resolution"]].append(c)
    staff = {p: r["title"] for p, r in salaried_in_january(year).items()}
    for e in sorted(events, key=lambda e: e.get("meeting") or ""):
        if not (e.get("meeting") or "").startswith(str(year)):
            continue
        if e["group"] == "departure" and e["number"] in ended:
            gone = ended[e["number"]]
            # The day is often in the letter the resolution quotes, not in the clause the reader reads.
            e["effective"] = e.get("effective") or max(c["effective"] for c in gone)
            e["salaried"] = all(c["person"] in staff for c in gone)
            jobs = {staff.pop(c["person"], None) for c in gone}
            if e["salaried"] and len(jobs) == 1:
                e["job"] = jobs.pop()
        elif e["group"] == "hire" and e["number"] in gave and e["kind"] != "salary-adjustment":
            people = {c["person"]: c["to"] for c in gave[e["number"]]}
            held = {staff[p] for p in people if p in staff}
            e["people"], e["newStaff"] = len(people), sum(p not in staff for p in people)
            e.pop("fromPosition", None)
            jobs = set(people.values())
            if len(jobs) == 1:
                e["job"] = next(iter(jobs))
            # A post held along with a job, such as Chief of Staff in 2026, moves nobody out of the job.
            if any(c.get("second") for c in gave[e["number"]]):
                continue
            if not e["newStaff"] and len(held) == 1 and held != jobs:
                e["fromPosition"] = next(iter(held))
            if year_round(e):
                staff.update(people)


def headcount_ledger(events: list[dict], year: int) -> dict:
    """Salaried positions by title: the January salary resolutions, then each
    adopted hire, departure and move between titles in the year."""
    january: dict[str, list[float]] = defaultdict(list)
    label: dict[str, str] = {}
    for r in salaried_in_january(year).values():
        k = title_key(r["title"])
        january[k].append(r["amount"])
        # Detective Grade I, II and III are one title here, so they go by the name they share.
        label[k] = r["title"] if label.get(k, r["title"]) == r["title"] else k[:1].upper() + k[1:]
    def on_list(k: str | None) -> str | None:
        # "Public Safety Dispatcher" hires are to the list's "Public Safety Dispatcher I".
        if k and k not in january and f"{k} i" in january:
            return f"{k} i"
        return k

    rows: dict[str, Counter] = defaultdict(Counter)
    untitled = 0
    not_salaried = 0
    on_leave = 0
    def seat(title: str | None, checked: bool = True) -> str | None:
        k = title_key(title) if checked else on_list(title_key(title))
        if k:
            label.setdefault(k, title)
        return k

    for e in sorted(events, key=lambda e: e.get("meeting") or ""):
        if not (e.get("meeting") or "").startswith(str(year)):
            continue
        n = e.get("people") or 1
        title = e.get("job") or e.get("position")
        if e["group"] == "departure":
            if (e.get("effective") or e["meeting"]) < f"{year}-01-01":
                # Gone before the January salary resolutions, though the Board voted on it after.
                continue
            k = seat(title, bool(e.get("job"))) if year_round(e) else None
            filled = k in january or any((rows.get(k) or {}).get(x) for x in ("hired", "movedIn"))
            if not year_round(e) or e.get("salaried") is False or (k and not filled):
                # An hourly or part-time post (Traffic Control Specialist), or a title neither on the January list nor
                # filled this year, is not a salaried seat.
                not_salaried += n
            elif not k:
                # "Ratifies the Termination of an Employee": the vote doesn't say what the job was, so it can't be called salaried.
                untitled += n
            else:
                rows[k]["left"] += n
        elif not year_round(e):
            continue
        elif e.get("fromPosition") and e["kind"] in ("appointment", "rehire", "promotion", "reclassification"):
            src, dst = seat(e["fromPosition"], bool(e.get("job"))), seat(title, bool(e.get("job")))
            if src and dst and src != dst:
                rows[src]["movedOut"] += n
                rows[dst]["movedIn"] += n
        elif e["kind"] in ("appointment", "rehire") and title and e.get("newStaff", n):
            rows[seat(title, bool(e.get("job")))]["hired"] += e.get("newStaff", n)
            on_leave += e.get("onLeave") or 0
    out = []
    for k, c in rows.items():
        start = len(january.get(k, []))
        out.append({
            "title": label[k],
            "january": start,
            "hired": c["hired"], "left": c["left"], "movedIn": c["movedIn"], "movedOut": c["movedOut"],
            "now": start + c["hired"] + c["movedIn"] - c["left"] - c["movedOut"],
            "onJanuaryList": k in january,
        })
    out.sort(key=lambda r: (-(r["hired"] + r["left"] + r["movedIn"] + r["movedOut"]), r["title"]))
    jan_total = sum(len(v) for v in january.values())
    hired = sum(r["hired"] for r in out)
    left = sum(r["left"] for r in out)
    return {
        "year": year,
        "source": f"Town Board January {year} salary resolutions (etl/data/salary/january-lists.csv), salaried jobs only",
        "january": jan_total,
        "hired": hired,
        "hiredOnLeave": on_leave,
        "left": left,
        "leftTitleNotStated": untitled,
        "leftNotOnSalariedList": not_salaried,
        "now": jan_total + hired - left,
        "titles": out,
        "medianSalary": {k: round(statistics.median(v), 2) for k, v in january.items()},
        "labels": label,
    }


def charge_account(res: dict) -> dict | None:
    """The appropriation line the Fiscal Impact Statement charges, if it names one."""
    for a in (res.get("funding") or {}).get("accounts") or []:
        if a.get("kind") == "appropriation" and a.get("code"):
            return {"code": a["code"], "name": a.get("name"), "fund": a.get("fund")}
    return None


def build() -> dict:
    index = json.loads((MEETINGS / "fiscal-index.json").read_text())["meetings"]
    events: list[dict] = []
    not_adopted = 0
    for slug in index:
        meeting = json.loads((MEETINGS / f"{slug}-fiscal.json").read_text())
        for res in meeting.get("resolutions", []):
            terms = res.get("personnel")
            if not terms:
                continue
            if (res.get("vote") or {}).get("adopted") is not True:
                not_adopted += 1
                continue
            kind = terms["kind"]
            event = {
                "meeting": meeting["meetingDate"],
                "number": res.get("number"),
                "title": res.get("title"),
                "kind": kind,
                "group": "board" if kind in BOARDS else "departure" if kind in DEPARTURES else "amendment" if kind == "amendment" else "hire",
                **{k: v for k, v in terms.items() if k != "kind"},
                "account": charge_account(res),
            }
            if kind in BOARDS:
                event["person"] = appointee(res.get("title") or "")
            if event["group"] == "hire" and (unpaid := UNPAID_UNTIL.search(terms.get("quote") or "")):
                event["paidFrom"] = pt_iso(unpaid.group(1))
            events.append(event)

    # An amending resolution changes the one it names: a later start date
    # ("to reflect an effective date of August 1, 2026"), a pay rate or an end
    # date. The original keeps its place and takes the amended terms, with the
    # amending resolution named; the amendment is not counted as a second hire.
    by_number = {e["number"]: e for e in events if e.get("number")}
    for e in events:
        if e["kind"] != "amendment":
            continue
        target = by_number.get(e.get("amends"))
        if target is None or target is e:
            continue
        for key in ("effective", "through", "pay"):
            if e.get(key):
                target[key] = e[key]
        target.setdefault("amendedBy", []).append(e["number"])
        e["appliedTo"] = target["number"]

    checked_votes(events, 2026)
    ledger = headcount_ledger(events, 2026)
    # A year-round departure priced at the median January salary for its title,
    # never at a named person's pay: the resolution states no salary for one.
    for e in events:
        if e["group"] != "departure" or not year_round(e):
            continue
        k = title_key(e.get("job") or e.get("position"))
        if k and k not in ledger["medianSalary"] and f"{k} i" in ledger["medianSalary"]:
            k = f"{k} i"
        median = ledger["medianSalary"].get(k) if k else None
        if median is not None:
            holders = next((r["january"] for r in ledger["titles"] if title_key(r["title"]) == k), None)
            e["estimatedSalary"] = {
                "amount": median,
                "basis": f"median January {ledger['year']} salary for the title",
                "holders": holders,
            }
    del ledger["medianSalary"], ledger["labels"]

    by_kind = Counter(e["kind"] for e in events)

    # Board seats: the latest appointment the record shows for each person on
    # each board, with the term it gives.
    seats: dict[tuple[str, str], dict] = {}
    for e in sorted((e for e in events if e["group"] == "board"), key=lambda e: e["meeting"]):
        if not e.get("board") or not e.get("person"):
            continue
        seats[(e["board"], e["person"])] = e
    boards: dict[str, list[dict]] = defaultdict(list)
    for (board, person), e in sorted(seats.items()):
        boards[board].append({
            "person": person,
            "chair": e.get("chair", False),
            "termStart": e.get("termStart"),
            "termEnd": e.get("termEnd"),
            "termYears": e.get("termYears"),
            "unpaid": (e.get("pay") or {}).get("basis") == "unpaid",
            "number": e["number"],
            "meeting": e["meeting"],
        })

    return {
        "note": (
            "Each adopted personnel resolution in the Town Board's agenda packets, as its own words state it: "
            "the job, the pay rate and start date for a hire; the job title and date for a departure; the board, "
            "the person and the term for a board seat. A figure or date the resolution does not state is null. "
            "Departures carry no names. Built by etl/build_resolution_events.py from the fiscal companions."
        ),
        "meetings": len(index),
        "counts": {
            "events": len(events),
            "hires": sum(1 for e in events if e["group"] == "hire"),
            "departures": sum(1 for e in events if e["group"] == "departure"),
            "boardSeats": sum(1 for e in events if e["group"] == "board"),
            "byKind": dict(sorted(by_kind.items())),
            "notAdopted": not_adopted,
        },
        "headcount": ledger,
        "boards": {b: seats_ for b, seats_ in sorted(boards.items())},
        "events": events,
    }


def main() -> None:
    doc = build()
    OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    c = doc["counts"]
    print(f"wrote {OUT.relative_to(ROOT)}: {c['events']} events ({c['hires']} hires and pay, "
          f"{c['departures']} departures, {c['boardSeats']} board seats) across {doc['meetings']} meetings; "
          f"{len(doc['boards'])} boards")


if __name__ == "__main__":
    main()
