"""Watch the State's list of campaign filers for new Riverhead committees.

Anyone who raises or spends money to run for a Town office registers with the
State Board of Elections, which publishes the whole list every day (data.ny.gov,
Campaign Finance Filer Data, 7x2g-h32p). This keeps the part /campaign-finance/
needs: every filer listed for the Town of Riverhead that is open, and every
committee the page has a card for, open or closed. An open entry that was not
there last time is dated, so the page can show it as new, and a scheduled run
hands its name to a GitHub issue: a person decides whether it gets a card.

The State's list also has each filer's street address and its treasurer's name.
This never asks for them (FIELDS is the whole request), and
scripts/verify-campaign-filers.mjs fails if one reaches the published file.

Writes web/public/data/campaign-filers.json. If data.ny.gov cannot be reached,
or answers with far fewer Riverhead filers than it has ever had, the file stays
as it was and the run prints a warning: a changed column must not read as
"every committee closed".
"""

from __future__ import annotations

import json
import os
import re
import secrets
import sys
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_campaign_reports import DATASET, SourceUnavailable, filer_ids, http_get  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OFFICIALS = ROOT / "web/public/data/campaign-finance.json"
OUT = ROOT / "web/public/data/campaign-filers.json"
FILERS = "https://data.ny.gov/resource/7x2g-h32p.json"
FILERS_PAGE = "https://data.ny.gov/Transparency/Campaign-Finance-Filer-Data-Beginning-1974/7x2g-h32p"

# The whole request. No address, city or treasurer column, on purpose.
FIELDS = ("filer_id", "filer_name", "filer_status", "committee_type_desc", "office_desc", "municipality_desc_subdivision")
# Riverhead had 159 filers, open and closed, on December 23, 2026. Closed ones stay on the list, so it only grows.
FEWEST_FILERS = 100


def list_url(tracked: list[str]) -> str:
    ids = ",".join(f"'{i}'" for i in tracked)
    params = {
        "$select": ",".join(FIELDS),
        "$where": f"upper(municipality_desc_subdivision) like 'RIVERHEAD,%' or filer_id in({ids})",
        "$order": "filer_id",
        "$limit": "50000",
    }
    return f"{FILERS}?{urllib.parse.urlencode(params)}"


def latest_url(ids: list[str], today: str) -> str:
    """Each filer's latest itemized entry. Schedule N is left out: it repeats an old loan's own date in every report."""
    quoted = ",".join(f"'{i}'" for i in ids)
    params = {
        "$select": "filer_id,max(sched_date) as latest",
        "$where": f"filer_id in({quoted}) and filing_sched_abbrev!='N' and sched_date<='{today}T23:59:59'",
        "$group": "filer_id",
        "$limit": "50000",
    }
    return f"{DATASET}?{urllib.parse.urlencode(params)}"


def clean(text: str | None) -> str | None:
    """One line of plain text, however the State's list spaces it."""
    return " ".join((text or "").split()) or None


def in_riverhead(row: dict) -> bool:
    return (row.get("municipality_desc_subdivision") or "").upper().startswith("RIVERHEAD,")


def filers(rows: list[dict], latest: list[dict], tracked: list[str]) -> list[dict]:
    """The open Riverhead filers and every committee the page has a card for, by name."""
    last = {r["filer_id"]: (r.get("latest") or "")[:10] or None for r in latest}
    out = []
    for r in rows:
        is_open = (r.get("filer_status") or "").upper() == "ACTIVE"
        if r["filer_id"] not in tracked and not (is_open and in_riverhead(r)):
            continue
        kind = clean(r.get("committee_type_desc"))
        out.append({
            "id": r["filer_id"],
            "name": clean(r.get("filer_name")),
            "kind": "committee" if kind else "candidate",
            "type": kind,
            "office": clean(r.get("office_desc")),
            "open": is_open,
            "riverhead": in_riverhead(r),
            "latest": last.get(r["filer_id"]),
        })
    return sorted(out, key=lambda f: (f["name"].lower(), int(f["id"])))


def date_new(current: list[dict], previous: dict | None, today: str) -> list[dict]:
    """Carry each filer's `added` date over, date the open ones not seen before, and return those."""
    known = {f["id"]: f for f in (previous or {}).get("filers", [])}
    new = []
    for f in current:
        if f["id"] in known:
            if known[f["id"]].get("added"):
                f["added"] = known[f["id"]]["added"]
        elif previous is not None and f["open"] and f["riverhead"]:
            f["added"] = today
            new.append(f)
    return new


def issue_body(new: list[dict]) -> str:
    """The issue's text. The names are the State's data, so nothing in them can be a mention, a link or markup."""
    plain = lambda text: re.sub(r"[^\w .,&'()/-]", "", text or "")
    lines = [
        "The State Board of Elections’ list of campaign filers has a new open entry for the Town of Riverhead:"
        if len(new) == 1 else f"The State Board of Elections’ list of campaign filers has {len(new)} new open entries for the Town of Riverhead:",
        "",
    ]
    for f in new:
        what = plain(f["type"]) if f["kind"] == "committee" else f"candidate for {plain(f['office']) or 'an office the list does not name'}"
        lines.append(f"- `{plain(f['name'])}`, filer {plain(f['id'])} ({what})")
    lines += [
        "",
        "The [campaign finance page](https://rike4545.github.io/Riverhead-NY-Budget-Web-App/campaign-finance/#open-committees) lists it already. "
        "To count it on someone’s card, or to add a card, put the filer ID in `web/public/data/campaign-finance.json` and run "
        "`etl/build_campaign_filers.py`, `etl/build_campaign_totals.py`, `etl/build_campaign_reports.py` and `etl/build_donation_map.py`.",
        "",
        f"Source: [{'Campaign Finance Filer Data'}]({FILERS_PAGE}), New York State Board of Elections.",
    ]
    return "\n".join(lines) + "\n"


def tell_workflow(new: list[dict]) -> None:
    """On a scheduled run, hand the new entries to the job that opens an issue."""
    path = os.environ.get("GITHUB_OUTPUT")
    if not path:
        return
    mark = f"end-{secrets.token_hex(8)}"
    with open(path, "a", encoding="utf-8") as out:
        out.write(f"new={'true' if new else 'false'}\n")
        if new:
            out.write(f"body<<{mark}\n{issue_body(new)}{mark}\n")


def main() -> int:
    tracked = filer_ids(json.loads(OFFICIALS.read_text(encoding="utf-8")))
    today = datetime.now(timezone.utc).date().isoformat()
    previous = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else None
    try:
        rows = json.loads(http_get(list_url(tracked)))
        found = sum(in_riverhead(r) for r in rows)
        if found < FEWEST_FILERS:
            raise SourceUnavailable(f"The State's list gave {found} Riverhead filers, open and closed; it had 159 on December 23, 2026.")
        missing = sorted(set(tracked) - {r["filer_id"] for r in rows}, key=int)
        if missing:
            raise SourceUnavailable(f"The State's list has no filer {', '.join(missing)}, which campaign-finance.json gives a card.")
        wanted = sorted({r["filer_id"] for r in rows if r["filer_id"] in tracked or (r.get("filer_status") or "").upper() == "ACTIVE"}, key=int)
        latest = json.loads(http_get(latest_url(wanted, today)))
    except SourceUnavailable as exc:
        if previous is None:
            raise
        print(f"::warning title=Riverhead campaign committees not checked::{exc} {OUT.relative_to(ROOT)} stays as last read; the next run tries again.")
        tell_workflow([])
        return 0
    current = filers(rows, latest, tracked)
    new = date_new(current, previous, today)
    tell_workflow(new)
    for f in new:
        print(f"  new on the State's list: {f['name']} (filer {f['id']})")
    if previous and previous.get("filers") == current:
        print(f"  {OUT.relative_to(ROOT)}: no change in the State's list")
        return 0
    out = {
        "source": {"label": "New York State Board of Elections, Campaign Finance Filer Data (data.ny.gov)", "url": FILERS_PAGE},
        "watchBegan": previous["watchBegan"] if previous else today,
        "fetchedOn": today,
        "filers": current,
    }
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    shown = [f for f in current if f["open"] and f["riverhead"]]
    print(f"wrote {OUT.relative_to(ROOT)}: {len(shown)} open Riverhead filers, {len(current) - len(shown)} other tracked, {len(new)} new")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
