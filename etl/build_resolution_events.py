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
"""
from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MEETINGS = ROOT / "web/public/data/meetings"
OUT = MEETINGS / "resolution-events.json"

HIRES = ("appointment", "reappointment", "rehire", "promotion", "reclassification",
         "status-change", "salary-adjustment", "salary-schedule")
DEPARTURES = ("retirement", "resignation", "termination", "separation")
BOARDS = ("board-appointment", "board-reappointment")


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
