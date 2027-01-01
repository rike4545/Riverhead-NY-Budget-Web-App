#!/usr/bin/env python3
"""Parse the Town's own "Fiscal Impact Statement" for every resolution in each
Town Board agenda packet, and emit a per-meeting corrected read.

Riverhead attaches a standardized Fiscal Impact Statement form to every
resolution in the agenda packet (a large PDF on CivicClerk, separate from the
minutes). The form's key line — "D. Will the Proposed Legislation have a Fiscal
Impact: Yes/No" — is frequently "No" or "absorbed" even on items that plainly
commit money. This script transcribes the Town's own answer for each resolution
and pairs it with a plain-English "realistic" read keyed on the resolution's
category.

Amounts: `amount` is the figure the preparer wrote in section G of the
statement, and stays null where section G names none rather than being guessed
from the backup tables. The Town's Yes/No/treatment answers parse
deterministically and are transcribed as-published.

Output: web/public/data/meetings/<date>-fiscal.json per meeting, plus a
fiscal-index.json listing the meetings that have a corrected read. A meeting
whose packet fails to download or parse stays listed with the read already
published (fiscal_index).

A date in PROTECTED (currently 2026-07-07) has a hand-curated file, and every
run merges into it rather than replacing it: its amounts, notes and reads are
kept, the parse attaches section G and the stated amounts, and the summary is
recomputed (merge_hand_curated). That file is edited by hand, with the packet's
own words as evidence; the one-off script that first wrote it is retired,
because rerunning it restored amounts the packet contradicts.
"""
from __future__ import annotations

import io
import json
import re
import ssl
import subprocess
import sys
import urllib.parse
from pathlib import Path

import pypdf

from pdf_limits import raise_town_document_limits
from safe_http import CURL_SAFE_ARGS, require_public_https

raise_town_document_limits()

ROOT = Path(__file__).resolve().parent.parent
MEETINGS = ROOT / "web/public/data/meetings"
API = "https://riverheadny.api.civicclerk.com/v1"
SINCE = "2026-01-01T00:00:00Z"
# Meetings whose dollar amounts were transcribed by hand because the parser
# could not recover them from the packet.
#
# These used to be skipped outright, which froze them at whatever the parser
# could do on the day they were written -- and for 2026-07-07 that was nothing
# at all. It was the only meeting in the corpus with no funding section on any
# resolution, 0 of 53 against 100% everywhere else, so three fund-balance votes
# sat mis-attributed: the East Creek boat launch counted against the General
# Fund when the statement charges CM2, the Meals on Wheels truck netted whole
# against the unassigned cushion when $48,128.53 of it is Assigned, and the
# Town Square bond paydown carried a note saying the resolution "states no
# amount" when it states two.
#
# So they are parsed like any other meeting and the hand work is layered back
# on top: a hand-transcribed amount always wins over a parsed one, and a
# resolution the parser drops is kept. What the parse adds -- the account codes,
# which no hand file here carries -- comes through. Re-running is idempotent.
PROTECTED = {"2026-07-07"}

MONEY = re.compile(r"\$[\d,]+(?:\.\d{2})?")


def http_get(url: str) -> bytes:
    require_public_https(url)
    try:
        import requests
        r = requests.get(url, timeout=90)
        r.raise_for_status()
        return r.content
    except Exception as exc:
        if not isinstance(exc, (ssl.SSLError, OSError)) and "SSL" not in str(exc):
            raise
        return subprocess.run(["curl", "-sf", *CURL_SAFE_ARGS, url], capture_output=True, check=True).stdout


def list_events() -> list[dict]:
    from datetime import datetime, timedelta, timezone
    until = (datetime.now(timezone.utc) + timedelta(days=1)).strftime("%Y-%m-%dT00:00:00Z")
    filt = urllib.parse.quote(
        f"categoryName eq 'Town Board' and startDateTime ge {SINCE} and startDateTime lt {until}"
    )
    url = f"{API}/Events?$filter={filt}&$orderby=startDateTime"
    events: list[dict] = []
    for _ in range(50):
        data = json.loads(http_get(url))
        events.extend(data["value"])
        url = data.get("@odata.nextLink")
        if not url:
            break
    return events


# ── Classification ────────────────────────────────────────────────────────
# Keyword rules → category. Order matters (first match wins).
CATEGORY_RULES: list[tuple[str, list[str]]] = [
    ("debt", ["bond anticipation", "serial bond", "refunding bond", "bond resolution", " ban ", "bonds"]),
    # Donations sit ABOVE capital deliberately. "Accepts Donation from the
    # Pomeroy Foundation for Purchase of a Historic Marker" matched "purchase of"
    # and came out as a capital reserve draw, when it is $2,100 in and $2,100
    # straight back out. Where a resolution names its funding source in the
    # title, the source decides what it is — not the thing being bought.
    ("donation", ["donation", "donate", "gift of", "accept the gift"]),
    # "purchase", "change order" and the bid-award variants were all missing, so
    # resolutions like "Authorizes Purchase of Kenworth Tandem Axle Dump Truck",
    # "Approves Sewer District Request For Change Order No. 1" and "Awards Bid for
    # Rehabilitation of Plant No. 7" fell through every rule and landed in
    # "procedural", whose verdict is "No direct cost". The old rule listed
    # "award bid" but the Town writes "Awards Bid". Bare "capital" went the other
    # way — too loose. It fired on "capital improvements" inside the purpose text
    # of a resolution merely authorizing a GRANT APPLICATION, which commits
    # nothing, so the specific phrases carry the signal instead.
    ("capital", ["capital project", "capital improvement", "capital budget", "capital reserve",
                 "budget adjustment", "budget transfer", "transfer of funds",
                 "change order", "purchase of", "purchase and", "authorizes purchase",
                 "awards bid", "award bid", "award of bid", "bid award", "rehabilitation of"]),
    # Settlements and claims pay real money and had no rule at all.
    ("litigation", ["settlement of", "settle the claim", "authorizes settlement",
                    "stipulation of settlement", "notice of claim", "tax certiorari"]),
    ("grant", ["grant"]),
    # The Town writes the unions' names out, not their initials: "Authorize
    # Supervisor to Execute Stipulation with Riverhead Town Police Benevolent
    # Association, Inc" (2026-1020) matched none of these and was read as
    # "procedural / no direct cost", though it sets four years of police raises.
    ("labor-contract", ["collective bargaining", "cba", "union", "pba", "csea", "soa", "memorandum of agreement",
                        "benevolent association", "superior officers association", "bargaining unit"]),
    ("personnel-out", ["retirement", "resignation", "separation", "terminate", "termination"]),
    ("personnel", ["appoint", "reappoint", "hire", "rehire", "salary", "salaries", "promote", "promotion", "provisional",
                   "permanent appointment", "part-time", "full-time", "stipend",
                   "reclassif",  # a reclassification is a pay-grade change
                   ]),
    ("appointment-volunteer", ["committee", "task force", "council on", "commission"]),
    ("fees", ["fee schedule", "set fees", "fees", "rate"]),
    ("permit", ["permit", "license", "special event", "road closure", "block party", "mass gathering"]),
    ("contract", ["contract", "agreement", "professional services", "award bid", "bid award", "renew", "extension",
                  "extends bid", "extends nunc pro tunc bid",
                  "special counsel", "authorization for an appraisal", "conduct an appraisal"]),
    ("escrow-neutral", ["escrow", "performance bond", "letter of credit", "release of"]),
    ("legislative", ["local law", "introductory", "public hearing", "amend chapter", "zoning"]),
    # Attending a conference is not free: there is a registration fee and there
    # is mileage, and both are charged to a real appropriation line. Seventeen of
    # these came through as "procedural / no direct cost" — on several of which
    # the TOWN ITSELF answered "Yes, this has a fiscal impact". Reading them as
    # costless was this site under-reporting where the Town over-reported.
    ("training", ["training", "seminar", "conference", "workshop", "symposium",
                  "certification course", "annual meeting &", "attendance at"]),
    # "pay bills" never matched, because the Town writes "Pays Bills". Every one
    # of the eighteen warrants in the corpus fell through to "procedural".
    ("warrant", ["warrant", "abstract", "audit of claims", "pay bills", "pays bills",
                 "payment of bills", "approves claims"]),
]

# category → (fiscalImpact-aware) realistic verdict. Some categories flip on Yes/No.
# A bond resolution authorizes BORROWING. Nothing leaves fund balance when it
# passes — which is why calling it a reserve draw was wrong. What it creates is
# debt service on future levies, every year until the bond matures, and that is a
# larger fact for the 2027 budget than a one-time draw would be. The Ambulance
# Building Project bond (2026-833) is the live example: a future capital project
# whose cost lands on taxpayers through the levy, not through surplus.
BOND_AUTHORIZATION = re.compile(
    r"(bond resolution|authoriz\w*\s+the\s+issuance|serial bonds?|bond anticipation note"
    r"|\bBAN\b|authoriz\w*\s+.{0,30}\bborrow)",
    re.I,
)


def realistic_read(category: str, fiscal_impact: str, title: str = "") -> dict:
    yes = fiscal_impact == "Yes"
    if category == "debt" and BOND_AUTHORIZATION.search(title):
        return {
            "verdict": "Creates debt service on future budgets",
            "reason": (
                "A bond resolution authorizes borrowing. Nothing comes out of fund balance when it "
                "passes — the cost arrives as debt service in every budget until the bond matures, "
                "paid out of the levy. For a future capital project that is the whole fiscal impact, "
                "and it is the part a single-year form is worst at showing."
            ),
            "flag": "future-debt",
        }
    # A "Yes" is the Town saying the vote costs something, and this read agrees. It is a draw on savings only where the Town's own
    # account codes or the adopted budget table say so (apply_funding_evidence). Until December 31, 2026 the category alone put
    # "draws reserves" on 154 "Yes" votes, "Sets Salaries of General Town Employees" among them; the codes show a draw on 34.
    agrees = {
        "verdict": "Real cost — the Town says so" if category in ("personnel", "labor-contract", "contract", "capital", "debt", "board-seat") else
                   "Real effect on the budget — the Town says so",
        "reason": "The Town answered “Yes”, and this read agrees. The statement names no account, so it doesn’t show whether this year’s budget, savings or borrowing pays.",
        "flag": "agrees",
    }
    if category == "board-seat":
        return agrees if yes else {
            "verdict": "No new cost \u2014 a seat on a board or committee",
            "reason": "The vote fills a seat on a board or committee. It hires nobody.",
            "flag": "fair",
        }
    if category in ("capital", "debt"):
        return agrees if yes else {
            "verdict": "Likely understated — the form says 'no fiscal impact'",
            "reason": "A capital or debt item marked 'no fiscal impact' usually still moves money the Town must fund.",
            "flag": "understated",
        }
    if category == "litigation":
        return {
            "verdict": "Real cost — a payment the Town owes",
            "reason": "A settlement or claim is money leaving the Town, usually from the General Fund or an insurance reserve, whatever the form says about absorption.",
            "flag": "agrees" if yes else "understated",
        }
    if category in ("grant", "donation", "escrow-neutral"):
        return {
            "verdict": "Revenue in / offsetting",
            "reason": "Money flows, but from a grant, donation, or a developer's own escrow — not the tax levy.",
            "flag": "neutral",
        }
    if category == "personnel-out":
        return {
            "verdict": "Actually a saving",
            "reason": "A departure reduces payroll — the opposite of a cost.",
            "flag": "saving",
        }
    if category in ("personnel", "labor-contract", "fees", "contract"):
        return agrees if yes else {
            "verdict": "Likely understated — the form says 'no fiscal impact'",
            "reason": "A salary, contract, or fee item marked 'no fiscal impact' typically still moves money.",
            "flag": "understated",
        }
    if category == "warrant":
        return {
            "verdict": "Authorizes payment — the money leaves here",
            "reason": (
                "A warrant is the Board signing off on actual disbursement: checks written and funds "
                "transferred. The obligations were incurred earlier, so this is not new spending — but "
                "it is the moment the cash goes out, and the resolution that releases it is the one "
                "place the total is put in front of the Board."
            ),
            "flag": "disbursement",
        }
    if category == "training":
        if yes:
            return {
                "verdict": "Small real cost — and the Town says so",
                "reason": (
                    "Registration or tuition plus mileage and travel, charged to a conference or "
                    "training line. Individually minor; the Town answered honestly here."
                ),
                "flag": "small-cost",
            }
        return {
            "verdict": "Likely understated — the form says 'no fiscal impact'",
            "reason": (
                "Attending a training, seminar or conference carries a registration fee and mileage or "
                "travel reimbursement. Both are charged to a budget line. On other, near-identical "
                "attendance resolutions the Town answered \u201cYes\u201d."
            ),
            "flag": "understated",
        }
    # Until December 31, 2026 a "Yes" here read "no direct levy cost identified", on the vote that adopted the 2027 budget among others.
    if yes:
        return agrees
    # procedural, permit, legislative, committees, other
    return {
        "verdict": "No direct cost",
        "reason": "The title names a procedural, permit or administrative step, and the resolution states no cost.",
        "flag": "fair",
    }


# "Authorizes Amendment #3 to the 2027 Preliminary Budget" changes a budget the Board has not adopted yet, so the accounts on its form
# are that budget's. Amendment 3 (2026-937) names $70,000 of fund balance and lowers it: "additional reductions to the property tax
# levy and appropriated fund balance for 2027". Read as this year's, it came out as a draw on savings.
AMENDS_NEXT = re.compile(r"\bAmendment\s+(?:#|No\.?|Number)?\s*\d+\s+to\s+the\s+(20\d\d)\s+(?:Tentative|Preliminary)\s+Budget\b", re.I)


def next_budget_read(realistic: dict, fiscal_impact: str, title: str) -> dict:
    m = AMENDS_NEXT.search(title)
    if not m or fiscal_impact != "Yes":
        return realistic
    return {
        "verdict": f"Changes the {m.group(1)} budget, not this year's",
        "reason": f"The Board changed the {m.group(1)} budget before adopting it. This vote spends nothing this year and takes nothing out of savings.",
        "flag": "agrees",
        "evidence": "resolution-text",
    }


# ── Capital-project closeouts ────────────────────────────────────────────────
# Closing a finished capital project commits no new money. The category read
# calls every capital item the Town marks "no fiscal impact" understated, and
# all 32 closeouts on June 16, 2026 (2026-566 to 2026-597) came out that way,
# though each returns its unspent balance to the fund or the developer that
# paid it in, had it moved by an earlier resolution, or has none left. The
# Board's own RESOLVED clause is the evidence: "authorizes the Finance
# Department to close Capital Project #12101". A closeout that covers an
# overrun, draws appropriated fund balance or moves its balance on to another
# project does commit money, so any of those keeps the category read.
CLOSES_PROJECT = re.compile(r"\bclose(?:-?out)?\s+(?:[A-Za-z]+\s+){0,3}Capital\s+Project\s*(?:#|No\.?)?\s*(\d+)", re.I)
PROJECT_NUMBER = re.compile(r"Capital\s+Project\s*(?:#|No\.?)?\s*(\d+)", re.I)
NEW_MONEY = re.compile(
    r"deficit|over-?runs?\b|shortfall|over-?expend|insufficient"
    # Not "Assigned Unappropriated Fund Balance", where 2026-569 RETURNS money.
    # "from ... fund balance" in prose, not a table's "FROM TO" header.
    r"|(?<!un)appropriated\s+fund\s+balance|\b(?!FROM\s+TO\b)from\s+(?:the\s+)?(?:\w+\s+){0,3}fund\s+balance",
    re.I,
)
# The resolution's account tables. A row that starts with an account code counts
# wherever it sits; inside a budget-adjustment table, which runs from "FROM TO" or
# "the following budget adjustment(s)" to the next "be it further", every label
# with its dollar figure is a row, code or not. Each row keeps its whole label, so
# "Assigned Unappropriated Fund Balance" is never cut down to "Fund Balance". A
# fund-balance row says "Fund Balance" or names a 9999 account: the Town writes a
# bare "Fund Balance" (CM4-9999-000-00000-0 on 2026-642), "Assigned Fund Balance"
# and "Ambulance District Fund Balance", so "Appropriated" cannot be required.
ACCOUNT_ROW = re.compile(r"\b[A-Z]{1,3}\d{1,2}[A-Z0-9]?(?:-[A-Z0-9]+){2,}\s+[^$]{0,120}?\$")
TABLE_HEAD = re.compile(r"\bFROM\s+TO\b|\b[Ff]ollowing\s+budget\s+adjustments?\b")
TABLE_END = re.compile(r"\bbe\s+it\s+further\b|\bRESOLVED\b|THE VOTE", re.I)
TABLE_ROW = re.compile(r"[^$]+?\$\s*[\d,]+(?:\.\d+)?")
FUND_BALANCE_ROW = re.compile(r"fund\s+balance|\b[A-Z]{1,3}\d{1,2}[A-Z0-9]?-9999-", re.I)
RETURNED_TO_BALANCE = re.compile(r"\breturn(?:ed|s)?\s+to\s+(?:the\s+|that\s+|this\s+|its\s+)?(?:[\w-]+\s+){0,4}?balance\b", re.I)


def table_rows(body: str) -> list[str]:
    """Each row of the resolution's account tables, with its whole label."""
    body = PACKET_NOISE.sub("", body)
    rows = [m.group(0) for m in ACCOUNT_ROW.finditer(body)]
    for head in TABLE_HEAD.finditer(body):
        table = body[head.end():]
        end = TABLE_END.search(table)
        rows += [m.group(0) for m in TABLE_ROW.finditer(table[: end.start() if end else len(table)])]
    return rows


# A budget-adjustment table as the resolution prints it: the rows in order, each
# with its account code (where it names one), label and amount. The Town lists
# the FROM rows before the TO rows they pay for, so a table reads as one or more
# blocks in a row, each a run of FROM rows followed by a run of TO rows that add
# up to the same amount:
#   2026-934  FB $100,000 | Drainage $100,000                      one block
#   2026-642  $92,059 | $92,059 | $7,212,941 | $7,212,941          two pairs
#   2026-1027 two ambulance revenues | three ambulance lines,
#             then a sewer revenue | its sewer lines                two funds
# The shortest block that balances is taken each time. A table whose rows
# cannot all be covered that way gets no sides: its direction is then left to
# section G, or to a person.
ROW_AMOUNT = re.compile(r"\$\s*(\d[\d,]*(?:\.\d+)?)(?![\d,])")
FROM_TO = re.compile(r"\bFROM\s+TO\b")


def _block_split(amounts: list[float]) -> int | None:
    """Where the FROM rows end within one block: the one index at which the rows
    above add up to the rows below, or None when there is none or several."""
    total = sum(amounts)
    hits, run = [], 0.0
    for k, a in enumerate(amounts[:-1], start=1):
        run += a
        if abs(run * 2 - total) < 0.5:
            hits.append(k)
    return hits[0] if len(hits) == 1 else None


def table_sides(amounts: list[float]) -> list[str] | None:
    """"from" or "to" for each row, reading the table as consecutive balanced
    blocks: the shortest block that balances and leaves the rest readable
    (2026-156: $20,000 + $30,000 + $50,000 FROM, $100,000 TO, not a $20,000 +
    $30,000 | $50,000 block that strands the $100,000). None when the rows
    cannot all be read that way."""
    def read(i: int) -> list[str] | None:
        if i == len(amounts):
            return []
        for j in range(i + 2, len(amounts) + 1):
            k = _block_split(amounts[i:j])
            if k is None:
                continue
            rest = read(j)
            if rest is not None:
                return ["from"] * k + ["to"] * (j - i - k) + rest
        return None
    return read(0) if len(amounts) <= 40 else None


def budget_tables(body: str) -> list[dict]:
    """Each budget-adjustment table in the resolution's own text, row by row."""
    body = PACKET_NOISE.sub("", body)
    out: list[dict] = []
    taken_to = -1
    for head in TABLE_HEAD.finditer(body):
        if head.start() < taken_to:
            continue
        # "the following budget adjustments; FROM TO": one table, one head.
        start = head.end()
        nxt = FROM_TO.search(body, head.start(), head.end() + 200)
        if nxt and nxt.start() >= head.start():
            start = max(start, nxt.end())
        segment = body[start:]
        end = TABLE_END.search(segment)
        segment = segment[: end.start() if end else len(segment)]
        taken_to = start + len(segment)
        rows = []
        for m in TABLE_ROW.finditer(segment):
            text = " ".join(m.group(0).split())
            amount = ROW_AMOUNT.search(text)
            if not amount:
                continue
            code = FULL_ACCOUNT_RE.search(text)
            label = text[: amount.start()]
            if code:
                label = label.replace(code.group(1), "")
            rows.append({
                "code": re.sub(r"\s+", "", code.group(1)) if code else None,
                "label": " ".join(label.strip(" :;-").split()) or None,
                "amount": float(amount.group(1).replace(",", "")),
            })
        if not rows:
            continue
        from_to = bool(nxt) or bool(FROM_TO.search(head.group(0)))
        sides = table_sides([r["amount"] for r in rows]) if len(rows) >= 2 else None
        for r, side in zip(rows, sides or [None] * len(rows)):
            r["side"] = side
        out.append({"headed": "FROM TO" if from_to else "list", "rows": rows, "read": sides is not None})
    return out


def closes_project(body: str) -> bool:
    """True when the Board resolves to close a capital project and nothing in
    the resolution puts money into it or moves its balance to another project.

    A fund-balance row in the resolution's own tables counts as money going in,
    whatever its label, unless every such row is an unappropriated balance and
    the resolution says the leftover is "returned to" it, as 2026-569 and
    2026-577 return Community Benefit Funds; the same "Assigned Unappropriated
    Fund Balance" label is a draw on 2026-361. Only table rows count: a recital
    of how the project was first funded ("established using General Fund
    Balance in the amount of $100,000") is history, not this resolution's money."""
    start = body.find("RESOLVED")
    resolved = body[start:] if start >= 0 else ""
    closing = CLOSES_PROJECT.search(resolved)
    if not closing or NEW_MONEY.search(body):
        return False
    rows = [r for r in table_rows(body) if FUND_BALANCE_ROW.search(r)]
    returned = RETURNED_TO_BALANCE.search(body) and all(re.search(r"unappropriated", r, re.I) for r in rows)
    if rows and not returned:
        return False
    return set(PROJECT_NUMBER.findall(resolved)) <= {closing.group(1)}


def closeout_read(realistic: dict, fiscal_impact: str) -> dict:
    """The read for a resolution that closes a finished capital project.

    Only a "No" that the category read called understated is corrected. Where
    the Town answered "Yes", or section G's accounts decided the read, it stands.
    """
    if fiscal_impact != "No" or realistic.get("flag") != "understated" or realistic.get("evidence") != "category":
        return realistic
    return {
        "verdict": "No new cost — the project is closed",
        "reason": (
            "The Board closes a finished capital project. That commits no new money: whatever was "
            "left unspent is returned, or an earlier resolution already moved it. The Town's "
            "'no fiscal impact' is fair."
        ),
        "flag": "fair",
        "evidence": "resolution-text",
    }


# ── What the resolution itself says about cost ──────────────────────────────
#
# The category read is a guess from the title. Until December 31, 2026 it called 270 of the Town's 752 "No" answers understated
# or a draw on savings, and 119 of those were seats on boards and committees. Others said "at no cost to the Town", published a
# notice, called a hearing or accepted someone else's money. So a "No" is only called understated on the category alone when the
# resolution's own words don't settle it. Each quotation is the resolution's, as printed.
NO_COST = re.compile(r"\bno\s+(?:additional\s+|direct\s+|further\s+)?(?:cost|expense)s?(?:\s*/\s*no\s+time\s+change|\s+to\s+the\s+(?:Town|(?:Riverhead\s+)?(?:Sewer\s+|Water\s+)?District))\b", re.I)
TOWN_PAYS = re.compile(r"\bsole\s+cost\s+of\s+the\s+Town\b", re.I)
DEVELOPER_PAYS = re.compile(r"\ball\s+costs\s+associated\s+with\s+this\s+\w+\s+shall\s+be\s+borne\s+by\s+the\s+(?:petitioner|developer|owner)s?\b", re.I)
OWNER_CHARGED = re.compile(r"\bshall\s+be\s+levied\s+and\s+assessed\s+against\s+the\s+premises\b", re.I)
UNPAID = re.compile(r"\bshall\s+be\s+unpaid\b|\bwithout\s+compensation\b|\bunpaid\s+intern(?:ship)?\b", re.I)
SAME_PAY = re.compile(r"\bno\s+(?:other\s+)?changes?\s+(?:to|in)\s+(?:(?:his|her|their|the)\s+)?(?:current\s+|hourly\s+)?(?:salar|compensation|rate|pay)\w*", re.I)
MOVES_A_DATE = re.compile(r"\bamended\s+to\s+reflect\s+(?:a\s+rain\s+date|an\s+effective\s+date)\b", re.I)
ACCEPTS_FUNDS = re.compile(r"\baccept\s+funds\b", re.I)
APPLIES = re.compile(r"\bto\s+Apply\s+for\b|\bApplication\s+for\b.*\b(?:Assistance|Grant|Funding|Funds)\b", re.I)
LOCAL_MATCH = re.compile(r"\b(?:required\s+)?\d+%\s+(?:grant\s+|local\s+)?match\b|\bas\s+a\s+\d+%\s+match\b", re.I)
# The boards the January 2026 salary resolutions pay (etl/data/salary/january-lists.csv). No other board is on them.
PAID_BOARDS = re.compile(r"\bPlanning\s+Board\b|\bZoning\s+Board\b|\bBoard\s+of\s+Assessment\s+Review\b|\bConservation\s+Advisory\b|\bArchitectural\s+Review\b", re.I)


def own_words(title: str, body: str, personnel: dict | None) -> dict | None:
    """What the resolution's own words say about a cost the category read would only guess at, or None."""
    text = _flat(body)
    fair = lambda verdict, reason, flag="fair": {"verdict": verdict, "reason": reason, "flag": flag, "evidence": "resolution-text"}
    said = lambda m: f"\u201c{m.group(0)}\u201d"
    # A vote that only starts something comes first: a hearing on a main the Town would pay for commits nothing yet.
    if re.search(r"\bPublic\s+Hearing\b", title, re.I) and re.match(r"(?:Authoriz|Resolution\s+Calling|Calls|Sets)", title, re.I):
        return fair("No cost yet \u2014 it calls a public hearing", "This vote sets a hearing and commits no money. If the Town goes ahead, a later vote does.")
    if re.search(r"\bNotice\s+to\s+Bidders\b|\bRequest\s+for\s+(?:Qualifications|Proposals)\b", title, re.I):
        return fair("No cost yet \u2014 it asks for bids or proposals", "This vote publishes a notice and commits no money. If the Town goes ahead, a later vote does.")
    if re.match(r"Rejects?\b.*\bBids?\b", title, re.I):
        return fair("No cost \u2014 the bids were turned down", "The Board turned down the bids, so this vote buys nothing.")
    if (personnel or {}).get("kind", "").startswith("board-"):
        seat = f"{personnel.get('board') or ''} {title}"
        why = ("The January salary resolution already set what this board\u2019s members are paid, so filling the seat adds nothing to it."
               if PAID_BOARDS.search(seat) else
               "The resolution says the seat is unpaid." if (personnel.get("pay") or {}).get("basis") == "unpaid" else
               "The resolution states no pay for the seat, and the January salary resolutions list none for this board.")
        return fair("No new cost \u2014 a seat on a board or committee", why)
    if (m := NO_COST.search(text)) and not TOWN_PAYS.search(text):
        return fair("No cost to the Town \u2014 the resolution says so", f"The resolution\u2019s own words are {said(m)}. The Town\u2019s \u2018no fiscal impact\u2019 is fair.")
    if (m := DEVELOPER_PAYS.search(text)) and not TOWN_PAYS.search(text):
        return fair("The developer pays \u2014 the resolution says so", f"The resolution\u2019s own words are {said(m)}.")
    if (m := OWNER_CHARGED.search(text)):
        return fair("Charged to the property owner", f"The Town paid for the work and bills the property: the cost {said(m)}.", "neutral")
    pay = (personnel or {}).get("pay") or {}
    m = UNPAID.search(text)
    if pay.get("basis") == "unpaid" or (m and not pay.get("amount")):
        return fair("No cost \u2014 the post is unpaid", f"The resolution\u2019s own words are {said(m)}." if m else "The resolution says the post is unpaid.")
    if (personnel or {}).get("kind") == "status-change" and (m := SAME_PAY.search(text)):
        return fair("No new cost \u2014 same job, same pay", f"The vote settles the status of someone already in the job. The resolution\u2019s own words are {said(m)}.")
    if (m := MOVES_A_DATE.search(text)):
        return fair("No new cost \u2014 it changes a date", f"The resolution\u2019s own words are {said(m)}. An earlier vote made the commitment.")
    if re.search(r"\bMarriage\s+Officer\b", title, re.I) and not pay.get("amount"):
        return fair("No cost stated", "The resolution states no pay for the post, and the January salary resolutions list none.")
    match = LOCAL_MATCH.search(text)
    if APPLIES.search(title):
        if match:
            return fair("Grant with a local share \u2014 not cost-free", f"The Town is applying for a grant that needs money of its own beside it: {said(match)}.", "understated")
        return fair("An application \u2014 no money moves yet", "The Town is applying for someone else\u2019s money. An award, and any share the Town has to pay, would take a later vote.", "neutral")
    if ACCEPTS_FUNDS.search(text) and not match:
        return fair("Money coming in", "The resolution has the Town accept money from someone else, and states no share for the Town to pay.", "neutral")
    return None


def own_words_read(realistic: dict, fiscal_impact: str, words: dict | None, category: str = "",
                   personnel: dict | None = None, stated_cost: float | None = None, stated: list | None = None) -> dict:
    """Let the resolution's own words overrule, or bear out, a "No" that only the category read called understated."""
    if fiscal_impact != "No" or realistic.get("evidence") != "category":
        return realistic
    states = lambda reason: {"verdict": "Understated — the resolution states a cost", "reason": reason, "flag": "understated", "evidence": "resolution-text"}
    if realistic.get("flag") == "fair" and category != "board-seat":
        # Few votes of these kinds cost anything. The ones that do say so: a $1,278 music license (2026-45), a bond of up to $1,880,000 (2026-328).
        borrowed = max((a["amount"] for a in stated or [] if a.get("role") == "debt" and a.get("clause") == "resolved"), default=None)
        return (states(f"The resolution approves borrowing up to ${borrowed:,.0f}, which later budgets would repay.") if borrowed else
                states(f"The resolution’s own text states a cost of ${stated_cost:,.0f}.") if stated_cost else realistic)
    if realistic.get("flag") != "understated" and category != "board-seat":
        return realistic
    if words:
        return words
    pay = (personnel or {}).get("pay") or {}
    each = f" for each of {personnel['people']} people" if ((personnel or {}).get("people") or 1) > 1 else ""
    sets = (f"The resolution sets a salary of ${pay['amount']:,.2f} a year{each}." if pay.get("basis") == "annual" and pay.get("amount") else
            f"The resolution sets pay of ${pay['amount']:,.2f} an hour{each}." if pay.get("basis") == "hourly" and pay.get("amount") else
            f"The resolution’s own text states a cost of ${stated_cost:,.0f}." if stated_cost else None)
    if sets:
        return states(sets)
    # A seminar can cost a fee and mileage. Where the resolution names neither, that is a guess, not a reading.
    if category == "training":
        spent = max((a["amount"] for a in stated or [] if a.get("role") in ("cost", "fee", "rate", "revenue")), default=None)
        if spent:
            return states(f"The resolution allows up to ${spent:,.0f} in expenses.")
        return {"verdict": "No cost stated", "reason": "Attending a seminar can carry a fee and mileage. This resolution states neither.", "flag": "fair", "evidence": "resolution-text"}
    return realistic


# ── Section G: the Town's own statement of who pays ─────────────────────────
#
# Every Fiscal Impact Statement carries a "G. Proposed Source of Funding" block,
# and section E(b) a free-text explanation. Between them the Town names the
# funding source on 99% of statements, attaches a GL account code on about an
# eighth, and — crucially — states a dollar amount on about a quarter.
#
# This file used to say amounts "live in interleaved backup tables that don't
# reliably tie to a single resolution, so they are left blank rather than
# guessed". That is true of the backup tables and wrong about section G, which
# sits inside the statement for one resolution and names its own figure. Reading
# it takes priced resolutions from roughly 2% of the corpus to roughly 27%, and
# replaces title-keyword guesses about which fund is touched with the account
# prefix the Town wrote down.
#
# Account prefixes are the Town's own fund codes, taken from the adopted budget.
FUND_PREFIXES: dict[str, str] = {
    "A01": "General Fund", "DA1": "Highway Fund", "EW1": "Water District",
    "ES1": "Riverhead Sewer District", "ES5": "Riverhead Scavenger Waste",
    "SR1": "Refuse and Garbage District", "SM1": "Ambulance District",
    "SL1": "Street Lighting District", "CM4": "Community Preservation Fund",
    "SW1": "Calverton Sewer District", "CD1": "Community Development",
    "V01": "Debt Service Fund", "PK1": "Public Parking District",
    "BID": "Business Improvement District",
    # Observed in section G and absent from the operating-fund list: capital and
    # developer-fee funds. They matter because money moving through them is NOT
    # a draw on any operating fund's balance.
    "H01": "Capital Projects Fund",
    "EW3": "Water District — developer fees",
    "ES2": "Sewer — developer fees",
    "CM5": "Community Preservation — capital",
    # The rest of the adopted budget's funds. Without these a real draw reports
    # its fund as unknown: resolution 2026-275 charges Z14 fund balance $30,000
    # and came through with no fund name at all.
    # Two sewer funds that appear only in capital-project statements and are
    # absent from the adopted-budget extract. Their official titles are not
    # published anywhere this site can cite, so they are labeled by what the
    # Town's own account descriptions on the statement establish — sewer funds —
    # and nothing more is asserted. Capital project 82210 (Biosolids Facility)
    # moves money through both: ES7 holds the fund balance and transfers out to
    # ES2 and ES6.
    "ES6": "Sewer District (ES6)",
    # ES7 is named by the Town's own resolutions: 2026-473 draws $800,000 from
    # ES7-9999 and says "the Riverhead Sewer Denitrification Reserve Fund
    # Balance be used for $800,000"; 2026-767 draws $650,000 from ES7-9999 and
    # calls it "the No-Net Nitrogen fund". Neither names a GASB 54 tier, so none
    # is assumed (fund_balance_class below).
    "ES7": "Sewer Denitrification Reserve (ES7)",
    "Z14": "Calverton Parks Community Development Agency",
    "A04": "Police Athletic League", "A06": "Recreation Program Fund",
    "CM1": "Business Improvement District", "CM2": "East Creek Docking Facility",
    "ES3": "Calverton Sewer District", "MS1": "Workers Compensation Fund",
    "MS2": "Risk Retention Fund", "ST1": "Public Parking District",
}

# How the money is raised, in the Town's own words. Ordered: the first match
# wins, so the more specific sources are checked before the general ones.
FUNDING_RULES: list[tuple[str, list[str]]] = [
    ("fund-balance", ["fund balance", "unassigned", "retained earnings", "reserve"]),
    ("grant", ["grant", "pass-through", "pass through", "federal", "state aid", "nys "]),
    ("donation", ["donation", "donated", "gift"]),
    ("escrow", ["escrow", "letter of credit", "performance bond", "performance security"]),
    ("borrowing", ["bond anticipation", "serial bond", "bond proceeds", "ban proceeds", "borrowing"]),
    ("insurance", ["insurance", "indemnif", "recovery"]),
    ("fee-revenue", ["fee revenue", "fees collected", "user fee", "permit revenue"]),
    ("appropriation-transfer", ["appropriation transfer", "budget transfer", "transfer from"]),
    ("existing-appropriation", ["existing appropriation", "budgeted", "approved town annual budget",
                                "existing resources", "absorbed"]),
]

# A grant is not automatically costless to the Town, and the statement usually
# says so. Two conditions change what a grant means for the levy:
#
#   a MATCH   — the Town must put up its own money alongside the award, so a
#               "fully grant funded" project still costs the local share.
#   REIMBURSEMENT — the Town spends first and is paid back later, so it fronts
#               the cash even when the net cost is zero, and carries the risk
#               that the claim is reduced or denied.
#
# Both are read from what the preparer wrote, and "not stated" stays not stated.
MATCH_REQUIRED = re.compile(
    r"(required?\s+\d+\s*%\s*match|\d+\s*%\s*(?:local\s+)?match|match(?:ing)?\s+funds?"
    r"|matched\s+funding|local\s+share|cost[-\s]?shar|in[-\s]?kind\s+(?:match|contribution))",
    re.I,
)
MATCH_NOT_REQUIRED = re.compile(
    r"(does\s+not\s+require\s+(?:any\s+)?match|no\s+(?:local\s+)?match(?:\s+is)?\s+(?:required|needed)"
    r"|match\s*:\s*(?:none|n/?a|0)|without\s+a\s+match)",
    re.I,
)
MATCH_PERCENT = re.compile(r"(\d{1,3}(?:\.\d+)?)\s*%\s*(?:local\s+)?match", re.I)
REIMBURSEMENT = re.compile(
    r"(reimburs|paid\s+back|on\s+a\s+reimbursement\s+basis|funds?\s+are\s+recovered"
    r"|the\s+town\s+(?:will\s+)?front)",
    re.I,
)

MONEY_RE = re.compile(r"\$\s*([\d,]+(?:\.\d{2})?)")
# Fund codes run one to three letters then one or two digits: A01 (General
# Fund), H01 (capital projects), DA1 (Highway), EW3 (water developer fees). An
# earlier pattern required two letters and missed A01 entirely — the General
# Fund, which is the one that matters most here.
ACCOUNT_RE = re.compile(r"\b([A-Z]{1,3}\d{1,2})-[\d\-]{6,}")

# The whole sub-account, not just its fund prefix. Riverhead uses the NY chart
# of accounts in two shapes, and the shape alone says which side of the ledger
# a code sits on:
#
#   appropriation  FUND-F-DDDD-OOO-SSS-PPPPP   A01-1-1420-433-000-00000
#   revenue        FUND-RRRR-SSS-PPPPP-T       A01-9999-000-00000-0
#
# All 848 appropriation lines and all 161 revenue lines in the adopted-budget
# extract follow those two shapes exactly, so the second segment's width (1
# digit vs. 4) is a reliable discriminator — no keyword guessing needed.
# The separator tolerates whitespace because the PDF wraps long codes AFTER the
# hyphen: the packets carry "EW1-8-8320-402- 000-00000" and "ES5-8- 8189-426-
# 075-00000". Without this the first of those truncated to EW1-8-8320-402 and
# leaked its tail into the account NAME, and the second broke before the
# three-segment minimum and was dropped from the statement altogether. Captured
# whitespace is stripped, so the code is normalized back to its real form.
FULL_ACCOUNT_RE = re.compile(r"\b([A-Z]{1,3}\d{1,2}(?:-\s*[\dA-Z]+){3,5})")

# Revenue object 9999 is "Appropriated Fund Balance" — the Town's own journal
# entry for taking money out of a fund's accumulated surplus. When it appears in
# section G the draw is documented, not inferred from the resolution's title.
FUND_BALANCE_OBJECT = "9999"

# GASB Statement 54 splits a fund's balance into five classifications by how
# hard the money is to spend, and the Town sometimes names the classification in
# the account's own description: resolution 2026-361 charges "Assigned
# Unappropriated Fund Balance - CBF". That word is load-bearing. A reserve
# policy, and every headroom figure on this site, is measured against the
# UNASSIGNED tier, so netting an Assigned draw against it reports a cushion
# shrinking when the cushion has not moved. Where the Town states a tier it is
# carried through; where it says nothing the tier is left null rather than
# assumed, because the object code alone does not distinguish them.
FUND_BALANCE_CLASS = re.compile(
    r"\b(nonspendable|non-spendable|restricted|committed|assigned|unassigned)\b", re.I
)
FUND_BALANCE_CLASS_NAMES = {
    "nonspendable": "Nonspendable",
    "non-spendable": "Nonspendable",
    "restricted": "Restricted",
    "committed": "Committed",
    "assigned": "Assigned",
    "unassigned": "Unassigned",
}


def fund_balance_class(name: str | None) -> str | None:
    """The GASB 54 tier the Town named on this account, if it named one.

    "Unassigned" must be tested before "Assigned" would match inside it, which
    the alternation handles by word boundary rather than by order.
    """
    if not name:
        return None
    m = FUND_BALANCE_CLASS.search(name)
    return FUND_BALANCE_CLASS_NAMES[m.group(1).lower()] if m else None


# A capital-project resolution opens new sub-accounts under a project number it
# names in its own title — "Budget Adoption for Capital Project #12620" creates
# H01-1-1940-435-000-12620. Such a code is absent from the adopted budget
# because it did not exist when the budget was adopted. That is a different fact
# from "this site does not recognize the code", and the two must not be shown
# the same way.
PROJECT_NO = re.compile(r"(?:capital\s+)?project\s*#?\s*(\d{4,6})", re.I)
CREATES_ACCOUNT = re.compile(
    r"(budget\s+adoption|adopts?\s+.{0,40}capital\s+project|establish(?:es|ing)?"
    r"|creat(?:es|ing)|new\s+capital\s+project|opens?\s+.{0,20}account)",
    re.I,
)

# Funds that hold capital projects and developer-paid work. Money moving through
# them is not a draw on any operating fund's balance, so a capital resolution
# whose accounts all sit here is not competing with the 2027 options.
CAPITAL_FUNDS = {"H01", "EW3", "ES2", "CM5", "SW1"}


def _section(block_text: str, start_pat: str, end_pat: str) -> str:
    """Text between two lettered headings of the statement, or ''."""
    m = re.search(start_pat, block_text)
    if not m:
        return ""
    rest = block_text[m.end():]
    e = re.search(end_pat, rest)
    return (rest[: e.start()] if e else rest[:1200]).strip()


# The statement's own printed labels. They must be stripped before any keyword
# match: "Grant or other Revenue Source:" is pre-printed on every form, so
# matching it tagged 138 of 143 statements as grant-funded on the first pass.
# What matters is what the preparer WROTE, not what the form asks.
FORM_LABELS = re.compile(
    r"(G?rant or other Revenue Source|Appropriation Account to be Charged"
    r"|Appropriation Transfer \(list account\(s\) and amount\)|Appropriation Transfer"
    r"|Proposed Source of Funding|The description/explanation of fiscal impact is set forth as follows"
    r"|total Financial Cost of Funding over|the current fiscal year)",
    re.I,
)

# Section G is not free text — it is three labeled fields, and every one of the
# 143 statements in the corpus prints all three in this order. Splitting on them
# is what lets an account be read as "charged", "funded by" or "transferred to"
# instead of being lumped into one undifferentiated list.
G_FIELDS: list[tuple[str, str]] = [
    ("charge", r"Appropriation Account to be Charged\s*:"),
    ("revenue", r"Grant or other Revenue Source\s*:"),
    ("transfer", r"Appropriation Transfer[^:\n]*:"),
]


def split_section_g(g: str) -> dict[str, str]:
    """Section G text split into its three pre-printed fields."""
    marks = []
    for role, pat in G_FIELDS:
        m = re.search(pat, g, re.I)
        if m:
            marks.append((m.start(), m.end(), role))
    marks.sort()
    out: dict[str, str] = {}
    for i, (_, end, role) in enumerate(marks):
        stop = marks[i + 1][0] if i + 1 < len(marks) else len(g)
        out[role] = g[end:stop].strip()
    return out


def _accounts_in(field_text: str, role: str) -> list[dict]:
    """Every sub-account named in one field, with the name and amount beside it.

    The form writes each account followed by its own description and its own
    dollar figure, so the figures can be tied to a specific budget line rather
    than to the resolution as a whole. Both are optional — an appointment names
    an account with no amount at all.
    """
    hits = list(FULL_ACCOUNT_RE.finditer(field_text))
    out = []
    for i, m in enumerate(hits):
        tail = field_text[m.end(): hits[i + 1].start() if i + 1 < len(hits) else len(field_text)]
        money = MONEY_RE.search(tail)
        label = tail[: money.start()] if money else tail
        # Onto one line first: a label the PDF breaks in two ("Revenue\nSource") was being kept as the account's name.
        label = " ".join(re.sub(r"\(\s*\)", " ", FORM_LABELS.sub(" ", " ".join(label.split()))).split()).strip(" -–—:(")
        code = re.sub(r"\s+", "", m.group(1))
        parts = code.split("-")
        # An appropriation code that lost its trailing project segment to a PDF
        # line break: 5 segments where the second is a single function digit.
        if len(parts) == 5 and len(parts[1]) == 1:
            code += "-00000"
        kind = "revenue" if len(parts) > 1 and len(parts[1]) == 4 else "appropriation"
        out.append({
            "code": code,
            "role": role,
            "kind": kind,
            "fund": parts[0],
            "name": label[:80] or None,
            "amount": round(float(money.group(1).replace(",", "")), 2) if money else None,
        })
    return out


def funding_from_block(block_text: str, title: str = "", purpose: str = "") -> dict:
    """Read the Town's own funding statement: source, accounts, amount.

    Everything here is transcribed or directly derived from the statement. When
    the Town did not write a figure, the amount stays None — the point of reading
    section G is to stop guessing, not to guess more precisely.
    """
    g = _section(block_text, r"G\.\s*Proposed Source of Funding", r"\n\s*H\.")
    eb = _section(block_text, r"\(b\)\s*The description/explanation[^:]*:", r"\n\s*F\.")
    hay = FORM_LABELS.sub(" ", f"{g} {eb}").lower()

    # A statement can name more than one source — one real example funds a
    # project from bond proceeds AND state aid. Collect every match rather than
    # taking the first, and keep the first as the headline for display.
    sources = [name for name, kws in FUNDING_RULES if any(kw in hay for kw in kws)]
    source = sources[0] if sources else None

    fields = split_section_g(g)
    accounts: list[dict] = []
    # A code printed twice in the same field is a restatement and is dropped.
    # A code printed twice carrying DIFFERENT money is two lines, and dropping
    # the second loses real dollars: resolution 2026-361 charges
    # A01-9999-000-00000-0 twice, $5,000 for Nextera Community Health &
    # Wellness and $108,613 for Nextera Easement Phase 1. Keying on the code and
    # role alone kept only the $5,000 and reported that as the whole draw, when
    # the statement's own transfer line reads $113,613. The name and amount are
    # what make a line distinct, so they belong in the key.
    seen: set[tuple[str, str, str, float | None]] = set()
    for role in ("charge", "revenue", "transfer"):
        for a in _accounts_in(fields.get(role, ""), role):
            key = (a["code"], a["role"], a["name"] or "", a["amount"])
            if key in seen:
                continue
            seen.add(key)
            accounts.append(a)
    # Any code the field split missed — a statement whose labels did not print.
    if not accounts and g:
        accounts = _accounts_in(g, "unspecified")

    # Every fund gets carried, named or not. Dropping the unnamed ones let a
    # statement's fund list show the WRONG fund: resolution 2026-473 draws
    # $800,000 out of ES7 fund balance, and because ES7 had no name the display
    # attributed the draw to "Sewer — developer fees", which is ES2. An
    # unrecognized code appears as itself rather than vanishing.
    prefixes: list[str] = []
    funds: list[str] = []
    for a in accounts:
        if a["fund"] not in prefixes:
            prefixes.append(a["fund"])
        fund = FUND_PREFIXES.get(a["fund"], a["fund"])
        if fund not in funds:
            funds.append(fund)

    # The Town's own journal entry for a fund-balance draw, if it made one.
    fund_balance = [
        a for a in accounts
        if a["kind"] == "revenue" and a["code"].split("-")[1] == FUND_BALANCE_OBJECT
    ]
    for a in fund_balance:
        a["fundBalanceClass"] = fund_balance_class(a["name"])

    # The largest figure named in section G. Several rows can repeat the same
    # sum (revenue in, appropriation out); the maximum is the size of the action.
    amounts = [float(a.replace(",", "")) for a in MONEY_RE.findall(g)]
    amount = round(max(amounts), 2) if amounts else None

    # What the grant actually costs the Town. Searched over the full statement
    # text rather than the truncated display string, because the sentence that
    # names a match is usually the last one in the explanation.
    full = FORM_LABELS.sub(" ", f"{g} {eb}")
    if MATCH_NOT_REQUIRED.search(full):
        match_required = False
    elif MATCH_REQUIRED.search(full):
        match_required = True
    else:
        match_required = None
    pct = MATCH_PERCENT.search(full)

    # Accounts this resolution opens. A project number in the title that also
    # appears as a code's project segment means the code is being created here.
    projects = set(PROJECT_NO.findall(f"{title} {purpose}"))
    creating = bool(projects) and bool(CREATES_ACCOUNT.search(f"{title} {purpose}"))
    for a in accounts:
        seg = a["code"].split("-")[-1]
        a["createdHere"] = creating and (seg in projects or seg.lstrip("0") in projects)

    # One draw can fund many lines. Riverhead does this routinely — resolution
    # 2026-522 splits a single $72,400 fund-balance draw across nine
    # appropriation sub-accounts, payroll and FICA and equipment separately. The
    # split is the interesting part, so it is measured rather than flattened.
    spend_lines = [a for a in accounts if a["kind"] == "appropriation" and a["amount"]]

    return {
        "source": source,
        "sources": sources,
        "sourceText": " ".join(FORM_LABELS.sub(" ", eb or g).split())[:400] or None,
        "fundCodes": prefixes,
        "funds": funds,
        "amount": amount,
        # Full sub-accounts, each tied to the field the Town wrote it in. These
        # join to the adopted budget's line items in web/lib/account-lookup.ts.
        "accounts": accounts,
        "fundBalanceAccounts": [a["code"] for a in fund_balance],
        # The fund the draw actually comes out of. Taken from the 9999 account
        # itself, because a capital statement routinely touches several funds and
        # the first one named is not necessarily the one being drawn down.
        "fundBalanceFunds": [
            FUND_PREFIXES.get(a["fund"], a["fund"])
            for a in fund_balance
        ],
        "fundBalanceDraw": round(sum(a["amount"] for a in fund_balance if a["amount"]), 2)
        if any(a["amount"] for a in fund_balance) else None,
        # The GASB 54 tier each draw names, parallel to fundBalanceAccounts.
        # null where the Town named none — not a guess that it is Unassigned.
        "fundBalanceClasses": [a.get("fundBalanceClass") for a in fund_balance],
        # Documented by account code rather than inferred from the title.
        "drawsFundBalance": bool(fund_balance),
        # A grant with a match is not a free grant, and one paid on a
        # reimbursement basis is money the Town fronts. null means the statement
        # did not say, which is not the same as "no".
        "matchRequired": match_required,
        "matchPercent": float(pct.group(1)) if pct else None,
        "reimbursementBasis": bool(REIMBURSEMENT.search(full)),
        # How many budget lines one action charges, and whether any of them are
        # being opened by this resolution rather than carried in the budget.
        "splitAcross": len(spend_lines),
        "createsAccounts": [a["code"] for a in accounts if a.get("createdHere")],
    }


# A year-round job or a union agreement is in the next budget too, without another vote. A summer or temporary job may not be, and
# a contract can be for an appraisal or a design that is paid for once.
SHORT_JOB = re.compile(r"\btemporary\b|\bseasonal\b|\bintern(?:ship)?s?\b|\bcall-?\s?in\b", re.I)


def comes_back(category: str, title: str, personnel: dict | None) -> bool:
    """Whether the cost of a vote goes on into the next budget by itself."""
    if category == "personnel":
        return bool(personnel) and not personnel.get("through") and not SHORT_JOB.search(title)
    return category == "labor-contract"


def apply_funding_evidence(realistic: dict, funding: dict, category: str, draws: list[dict] | None = None, lasting: bool = False) -> dict:
    """Let the Town's own account codes overrule a keyword guess.

    The category read is an inference from the resolution's title. Section G,
    when it names accounts, is the Town's accounting. Where the two disagree the
    accounting wins, and the read records which one it used. `draws` is the
    fund-balance draw by fund (adopted_draws), where the budget table the Board
    adopted can correct section G's figure. `lasting` is comes_back's answer.
    """
    accounts = funding.get("accounts") or []

    # A GRANT IS NOT AUTOMATICALLY FREE. The category read for a grant is
    # "Revenue in / offsetting — money flows, but from a grant, not the tax
    # levy". That is only true when the Town puts up nothing. Where the
    # statement says a match is required, the local share is levy money and the
    # page should say so; where it says the money is reimbursed, the Town spends
    # first and carries the risk that the claim is reduced. This runs before the
    # accounts check because a grant statement often names no account at all.
    if funding.get("matchRequired") or funding.get("reimbursementBasis"):
        if funding.get("matchRequired"):
            pct = funding.get("matchPercent")
            share = f"a {pct:g}% local match" if pct else "a local match"
            return {
                "verdict": "Grant with a local share — not cost-free",
                "reason": (
                    f"The statement says this award requires {share}. The grant covers most of the "
                    "cost, but the Town's share is its own money, and it comes from the levy or from "
                    "fund balance like any other spending."
                ),
                "flag": "understated" if realistic.get("flag") in ("fair", "neutral") else realistic["flag"],
                "evidence": "statement-text",
            }
        return {
            "verdict": "Reimbursed — the Town pays first",
            "reason": (
                "The statement describes money the Town spends and is paid back for. The net cost may "
                "well be nothing, but the cash goes out before it comes in, and a claim that is reduced "
                "or denied leaves the difference with the Town."
            ),
            "flag": "neutral",
            "evidence": "statement-text",
        }

    # A DRAW THE TABLE ALONE RECORDS. Section G names no fund-balance account,
    # but the budget table the Board adopted moves money out of Appropriated
    # Fund Balance into spending lines (table_row_reads): 2026-767 buys a
    # $650,000 sewer truck from the Sewer Denitrification Reserve while its
    # statement answers "No" and leaves section G blank. The vote is the
    # appropriation, so the read says so and quotes the row.
    unnamed = [d for d in draws or [] if not d.get("named", True)]
    if unnamed and not funding.get("drawsFundBalance"):
        where = " and ".join(d["fund"] for d in unnamed)
        total = sum(d["table"] for d in unnamed)
        rows = "; ".join(r for d in unnamed for r in d["rows"])
        return {
            "verdict": "Draws fund balance — on the budget table the Board adopted",
            "reason": (
                f"The budget table the Board adopted moves ${total:,.0f} out of fund balance in the "
                f"{where} and into spending lines (\u201c{rows}\u201d). Section G of the statement names no "
                "fund-balance account, but the vote is the appropriation: every dollar of it is surplus that is "
                "no longer available for anything else."
            ),
            "flag": "reserve-draw",
            "evidence": "adopted-table",
        }

    if not accounts:
        return {**realistic, "evidence": "category"}

    # The account code wins, including over the bond-title heuristic. Resolution
    # 2026-762 is the case that proves it: its title says "Pay Down of Town Square
    # ... BAN", so the heuristic calls it future debt — while its own section G
    # books $1,874,218 out of A01-9999 Appropriated Fund Balance. Both things are
    # true, and the one the Town wrote in its ledger is the one that governs. An
    # earlier guard here had the precedence backwards and suppressed the largest
    # documented draw in the corpus.
    if funding.get("drawsFundBalance") and draws != []:
        drawn = list(dict.fromkeys(funding.get("fundBalanceFunds") or funding.get("funds") or []))
        where = " and ".join(drawn) if drawn else "a Town fund"
        draw = funding.get("fundBalanceDraw")
        also_debt = realistic.get("flag") == "future-debt"
        # Where the budget table the Board adopted puts a different figure on
        # the account, the read leads with the vote and quotes section G. A
        # fund the table alone draws on is said separately, after it.
        named = [d for d in draws or [] if d.get("named", True)]
        corrected = table_corrections(named)
        if corrected:
            voted = sum(d["table"] for d in corrected)
            stated = [d["statement"] for d in corrected]
            total = sum(d["amount"] or 0 for d in named)
            priced = [s for s in stated if s is not None]
            g_says = (
                "section G of the statement names that account without an amount" if not priced
                else f"section G of the statement names ${sum(priced):,.0f}" if len(priced) == len(stated)
                else f"section G of the statement names ${sum(priced):,.0f} and leaves the rest without an amount"
            )
            lead = (
                f"The budget table the Board adopted moves ${voted:,.0f} out of Appropriated Fund Balance "
                f"in the {where}; {g_says}. The vote is the appropriation, so the draw is ${total:,.0f}. "
            )
        else:
            lead = (f"Section G charges ${draw:,.0f} to Appropriated Fund Balance in the {where}. " if draw else
                    f"Section G charges Appropriated Fund Balance in the {where} and gives no amount. ")
        unnamed = [d for d in draws or [] if not d.get("named", True)]
        if unnamed:
            lead += (
                f"The budget table the Board adopted also moves ${sum(d['table'] for d in unnamed):,.0f} out of "
                f"Appropriated Fund Balance in the {' and '.join(d['fund'] for d in unnamed)}, which section G does not name. "
            )
        return {
            "verdict": "Draws fund balance — stated on the Town's own form",
            "reason": (
                lead
                + "This is not an inference from the title: it is the account the Town wrote down, "
                "and every dollar of it is surplus that is no longer available for anything else."
                + (
                    " The title also refers to borrowing, and both are true: surplus is being spent "
                    "now to retire or service debt. The draw is what leaves the balance sheet today."
                    if also_debt else ""
                )
            ),
            "flag": "reserve-draw",
            "evidence": "account-code",
        }

    # A capital project run entirely through a capital or developer-fee fund does
    # not touch an operating fund's balance. Borrowing is excluded — bond
    # proceeds are not a draw today but they are debt service on a future levy.
    all_capital = all(a["fund"] in CAPITAL_FUNDS for a in accounts)
    offsetting = {"grant", "donation", "escrow", "fee-revenue"}
    if (
        category in ("capital", "debt")
        and all_capital
        and "borrowing" not in (funding.get("sources") or [])
        and (offsetting & set(funding.get("sources") or []) or funding.get("source") is None)
    ):
        funds = funding.get("funds") or []
        where = funds[0] if funds else "a capital fund"
        return {
            "verdict": "Capital fund — no draw on an operating balance",
            "reason": (
                f"Every account named in section G sits in the {where}. The money moves through a "
                "capital or developer-paid fund, so it does not reduce the General Fund surplus the "
                "Town would need for anything else."
            ),
            "flag": "neutral",
            "evidence": "account-code",
        }

    # A PAYROLL LINE IS NOT A RESERVE. An appointment charged to
    # DA1-5-5110-101-NON-00000, Repair - Personal Services in the Highway Fund,
    # is levy-funded payroll. So where the statement names only appropriation
    # accounts and no 9999, a cost that comes back every year is reported as what it is.
    charges_only = accounts and all(a["kind"] == "appropriation" for a in accounts)
    if (
        realistic.get("flag") == "agrees"
        and lasting
        and charges_only
        and not funding.get("drawsFundBalance")
    ):
        lines = [a["name"] for a in accounts if a.get("name")]
        where = f" ({lines[0]})" if lines else ""
        return {
            "verdict": "Real, recurring cost — paid from the yearly budget",
            "reason": (
                f"Section G charges this to an appropriation account{where} and names no fund-balance "
                "account. It is ongoing money in the yearly budget, paid for by taxes and the fund's other "
                "income, not a draw on savings."
            ),
            "flag": "recurring",
            "evidence": "account-code",
        }

    # Money in and money straight back out, inside one fund, from a source that is
    # not the Town's own surplus: a donation received and spent, a grant passed
    # through, a developer's escrow drawn down. The two sides balancing is the
    # proof — it is what the preparer wrote in section G, not a reading of the
    # title.
    revenue_side = round(sum(a["amount"] or 0 for a in accounts if a["kind"] == "revenue"), 2)
    spend_side = round(sum(a["amount"] or 0 for a in accounts if a["kind"] == "appropriation"), 2)
    one_fund = len({a["fund"] for a in accounts}) == 1
    if (
        revenue_side > 0
        and revenue_side == spend_side
        and one_fund
        and "borrowing" not in (funding.get("sources") or [])
        and offsetting & set(funding.get("sources") or [])
    ):
        return {
            "verdict": "Offsetting — in and straight back out",
            "reason": (
                f"Section G books ${revenue_side:,.0f} in and the same ${spend_side:,.0f} out, "
                f"both in the {(funding.get('funds') or ['same fund'])[0]}. The money is real but it "
                "is not the Town's, and it leaves the fund's balance where it started."
            ),
            "flag": "neutral",
            "evidence": "account-code",
        }

    # What is left is a "Yes" with accounts and no draw on savings among them: bond money, or a line already in a budget.
    if realistic.get("flag") == "agrees":
        bonds = [a for a in accounts if a["kind"] == "revenue" and re.match(r"[A-Z0-9]+-57[0-9]{2}-", a["code"])]
        if bonds:
            source = "part of the source" if any(a["kind"] == "revenue" and a not in bonds for a in accounts) else "the source"
            return {
                "verdict": "Paid with borrowing — stated on the Town's own form",
                "reason": f"Section G names bond or note money as {source}. Nothing leaves savings today, and the cost comes back as debt payments in later budgets.",
                "flag": "future-debt",
                "evidence": "account-code",
            }
        if funding.get("drawsFundBalance"):
            # The form names fund balance and the adopted table takes nothing out of it, so "names no fund-balance account" would be untrue.
            return {
                "verdict": "Takes nothing out of savings — on the budget table the Board adopted",
                "reason": "Section G names a fund-balance account, but the budget table the Board adopted only returns money to that balance or swaps it for other income.",
                "flag": "agrees",
                "evidence": "resolution-text",
            }
        line = next((a["name"] for a in accounts if a["kind"] == "appropriation" and a.get("name")), None)
        if any(a["kind"] == "appropriation" for a in accounts):
            return {
                "verdict": "Real cost — charged to a budget line",
                "reason": f"Section G charges this to {f'an appropriation account ({line})' if line else 'an appropriation account'} and names no fund-balance account, so the Town's own form shows no draw on savings.",
                "flag": "agrees",
                "evidence": "account-code",
            }

    return {**realistic, "evidence": "category"}


# A keyword starts a word. Matched anywhere, "termination" was found in "Determination" and "rate" in "Hydrated Lime": until
# December 31, 2026 a finding under the Eminent Domain Procedure Law read as "Actually a saving: a departure reduces payroll".
CATEGORY_WORDS = [(category, re.compile("|".join(rf"(?<![a-z]){re.escape(k.strip())}" + (r"(?![a-z])" if k.endswith(" ") else "") for k in kws)))
                  for category, kws in CATEGORY_RULES]
# Votes whose title carries a staff, fee or contract word and that hire, release or pay nobody.
NOT_ABOUT_PAY = re.compile(
    r"\bStandard Work Day\b|\bOfficial\b.{0,20}\bNewspapers?\b|\bDisciplinary Charges\b|\bHold Harmless\b|\bExtension of Time to Remit\b"
    r"|\bPolling Place\b|\bStudent Intern Agreement\b|\bto Establish Fees by Resolution\b"
    r"|^(?!.*appoint).*\bLeave of Absence\b", re.I)
ENDS_AGREEMENT = re.compile(r"\bTerminat\w+\s+(?:the\s+|an?\s+)?(?:\w+\s+){0,2}(?:Agreement|Contract|Lease|License|Easement)\b", re.I)
ENDS_LEAVE = re.compile(r"\bTerminat\w+\s+(?:the\s+|an?\s+)?(?:LOA|Leave)\b", re.I)
# "Grants Special Permit Approval" gives permission, and "Granting the State of New York Authority to Perform the Adjustment" lets the
# State do its own road work. Neither is a grant of money.
GIVES_PERMISSION = re.compile(r"\bGrants\s+(?:Special|Administrative|Approval|Extension|Preliminary|Final|Conditional|In-?\s*Part)\b|\bGranting\s+the\s+State\b", re.I)


def classify(title: str, purpose: str) -> str:
    if NOT_ABOUT_PAY.search(title):
        return "procedural"
    if GIVES_PERMISSION.search(title):
        return "permit"
    hay = f" {title} {purpose} ".lower()
    for category, words in CATEGORY_WORDS:
        if category == "personnel-out" and (ENDS_AGREEMENT.search(title) or ENDS_LEAVE.search(title)):
            continue
        if words.search(hay):
            return category
    return "procedural"


# ── Packet parsing ──────────────────────────────────────────────────────────
#
# The form's title and purpose are single labeled fields that WRAP. The Clerk
# writes titles longer than the line, and the PDF breaks them, so reading only
# the first line silently truncated every long one:
#
#   "Ratifies the Authorization for the Supervisor to Execute Stipulation with the"
#
# — which cuts off exactly the part that says which union. It also cost the
# classifier every keyword past the first line, since `purpose` feeds the
# category rules. A field runs until the next lettered heading.
NEXT_HEADING = re.compile(r"\n\s*[A-Z]\.\s")


# ── Amounts the resolution itself states ──────────────────────────────────
#
# The Fiscal Impact Statement is the Town's answer about money. The resolution
# printed just above it is what the Board votes on, and it often names the
# money outright: "a 2026 or newer VACTOR truck with an estimated/projected
# cost of $650,000.00" (2026-767) sits above a statement that answers "No"
# fiscal impact. In the 2026 packets, 268 statements carry no amount in
# section G while the resolution above them states a dollar figure, and the
# Town answered "No" on 160 of those.
#
# A dollar sign is not a cost, though. Every special-event approval states the
# $1,000,000 / $2,000,000 of insurance the applicant must carry, and the
# application fee the applicant paid the Town. So each figure is labelled by
# the words around it and quoted as printed, and only a figure that reads as
# the Town paying out counts toward the resolution's stated cost.

RES_HEADER = re.compile(r"TB Resolution\s+(\d{4}-\d{1,4})")
# Running heads and stamps a packet prints between pages of one resolution.
PACKET_NOISE = re.compile(
    r"^\s*(?:Page \d+ of \d+|\d{1,2}/\d{1,2}/\d{4}\s+[IVXL]+\.\s*\d+\.?"
    r"|ADOPTED|TABLED|DEFEATED|FAILED|WITHDRAWN|TOWN OF RIVERHEAD)\s*$",
    re.M,
)
# "$549K" and "$1.545M" are written that way in grant resolutions (2026-211);
# without the suffix the second read as one dollar.
STATED_MONEY = re.compile(r"\$\s*(\d[\d,]*(?:\.\d+)?)(?![\d,])\s*([KM]\b|million\b|thousand\b)?", re.I)
MONEY_SCALE = {"k": 1_000, "thousand": 1_000, "m": 1_000_000, "million": 1_000_000}
CLAUSE_WORD = re.compile(r"\b(WHEREAS|RESOLVED)\b")

# First match wins, tried against the words from the start of the figure's
# clause up to the figure and the few words after it. The order is the point:
# every label that says the money is NOT the Town paying out is tried before
# "cost", because a figure can carry cost words and still run the other way.
# "...to accept funds from Suffolk County Office for the Aging ... in an amount
# not to exceed $408,211.00" (2026-255) reads "not to exceed" and is money IN.
STATED_ROLES: list[tuple[str, re.Pattern]] = [
    # The one kind of license the Town buys: ASCAP's and SESAC's, for the music it plays (2026-45, 2026-80).
    ("cost", re.compile(r"\bASCAP\b|\bSESAC\b|\bBMI\b")),
    # Coverage a third party must carry. Not money the Town pays or receives.
    ("insurance", re.compile(r"insur|polic(?:y|ies)\s+limit|per\s+occurrence|aggregate|additional\s+insured", re.I)),
    # A developer's security the Town holds or releases.
    ("security", re.compile(
        r"performance\s+(?:bond|security|guarantee)|letter\s+of\s+credit|maintenance\s+bond|escrow|surety"
        r"|security\s+deposit|cash\s+bond|restoration\s+bond", re.I)),
    # Money coming to the Town: a grant, aid, a reimbursement, funds accepted.
    ("revenue", re.compile(
        r"accept(?:s|ing)?\s+(?:the\s+)?(?:funds|monies|payment|grant|donation)|funds\s+from|reimburs"
        r"|\bgrants?\b|state\s+aid|federal\s+aid|apply\s+for|seeking\s+(?:to\s+apply|funding)"
        r"|funding\s+in\s+the\s+(?:estimated\s+)?amount|forfeiture|donat|\bgift|defray"
        # A check "payable to the Town" (2026-690); a cleanup cost "levied and
        # assessed" back onto the property it was spent on (2026-471).
        r"|payable\s+to\s+the\s+town|submit(?:ted)?\s+a\s+check|levied\s+and\s+assessed|assessed\s+against"
        r"|received\s+(?:a\s+)?check|private\s+match|state\s+funds|will\s+provide|made\s+available|allocation", re.I)),
    ("rate", re.compile(
        r"hourly|per\s+hour|an\s+hour|rate\s+of\s+pay|pay\s+rate|salary|salaries|per\s+annum|annual\s+rate"
        r"|stipend|wage|per\s+(?:unit|month|day|week|diem|linear|dwelling|notice|inspection|gallon|quarter)", re.I)),
    # A fee, rent or charge. Usually paid TO the Town (application, permit,
    # dockage, license, key-money fees); never counted as a Town cost.
    ("fee", re.compile(r"\bfees?\b|dockage|key\s+money|surcharge|\brent\b|license\s+agreement|consideration", re.I)),
    # Borrowing: real money, owed through future levies rather than paid now.
    ("debt", re.compile(
        r"\bbonds?\b|bond\s+anticipation|\bnotes?\b|borrow|maximum\s+estimated\s+cost|estimated\s+maximum\s+cost", re.I)),
    ("fund-balance", re.compile(r"fund\s+balance", re.I)),
    # A figure describing something already done -- a project "considered
    # complete at a cost of $127,646.68", money "unspent" and "returned", a
    # contract awarded "by Resolution 2025-...", an estimate for which "a budget
    # transfer was authorized" a year earlier (2026-471) -- is background, not
    # what this resolution commits.
    ("context", re.compile(
        r"\bcomplete[d]?\b|unspent|\breturned?\b|leaving|previously|(?:by|under|pursuant\s+to)\s+"
        r"(?:Town\s+Board\s+)?Resolution|adopted\s+on|decommission|appraisal\s+of|appraised\s+value"
        r"|transferred\s+back|subsequent\s+to|(?:was|were|had\s+been)\s+(?:previously\s+)?"
        r"(?:authorized|approved|awarded)"
        # Proceeds an earlier contract already earmarks (2026-641: "$660,000.00 is
        # contractually designated to various Town Square projects").
        r"|contractually\s+designated", re.I)),
    ("petty-cash", re.compile(r"petty\s+cash", re.I)),
    ("cost", re.compile(
        r"not\s+to\s+exceed|at\s+a\s+cost|total\s+cost|cost\s+of|purchase|payment\s+of|authorizes?\s+payment"
        r"|change\s+order|award(?:s|ed)?\s+(?:the\s+)?(?:bid|contract)|lowest\s+(?:responsible\s+)?bidder"
        r"|contract\s+(?:price|amount|sum)|in\s+the\s+amount\s+of|the\s+sum\s+of|lump\s+sum|compensation"
        r"|retainer|consult", re.I)),
]


def _quote(body: str, start: int, end: int) -> str:
    """The words around a figure, whitespace collapsed, cut at word boundaries."""
    a, b = max(0, start - 110), min(len(body), end + 40)
    snippet = " ".join(body[a:b].split())
    if a > 0 and " " in snippet:
        snippet = "…" + snippet.split(" ", 1)[1]
    if b < len(body) and " " in snippet:
        snippet = snippet.rsplit(" ", 1)[0] + "…"
    return snippet


def stated_amounts(body: str) -> list[dict]:
    """Every dollar figure a resolution's own text states, labelled and quoted.

    `clause` is where it sits: "whereas" (the recitals), "resolved" (what the
    Board orders) or "table" (a budget-adjustment line naming an account).
    """
    body = PACKET_NOISE.sub("", body)
    clauses = [(m.start(), m.group(1).lower()) for m in CLAUSE_WORD.finditer(body)]
    out: list[dict] = []
    seen: set[tuple[float, str]] = set()
    for m in STATED_MONEY.finditer(body):
        scale = MONEY_SCALE.get((m.group(2) or "").lower(), 1)
        amount = round(float(m.group(1).replace(",", "").rstrip(".")) * scale, 2)
        if amount < 1:
            continue
        prior = [c for c in clauses if c[0] < m.start()]
        clause_start, clause = prior[-1] if prior else (0, "heading")
        line_start = body.rfind("\n", 0, m.start()) + 1
        if FULL_ACCOUNT_RE.search(body[line_start:m.start()]):
            role, clause = "budget-line", "table"
        else:
            before = body[max(clause_start, m.start() - 240):m.start()]
            tail = body[m.end():m.end() + 80]
            stop = re.search(r";|\.\s", tail)
            window = f"{before} {tail[:stop.start()] if stop else tail}"
            role = next((name for name, pat in STATED_ROLES if pat.search(window)), "other")
        if role == "insurance" or (amount, role) in seen:
            continue
        seen.add((amount, role))
        out.append({"amount": amount, "role": role, "clause": clause, "quote": _quote(body, m.start(), m.end())})
    return out


# A resolution applying for a grant lists what the grant would pay for --
# "for the purchase of equipment in the amount of $1.545M" (2026-211) -- which
# is funding requested, not the Town spending.
GRANT_APPLICATION = re.compile(r"\bappl(?:y|ies|ication)\b.*\b(?:grant|funding|funds)\b|\b(?:grant|funding)\b.*\bapplication\b", re.I)


# How a recital describes a program on offer, as opposed to money the Town has.
PROGRAM_OFFER = re.compile(r"opportunit|offers?\s+funding|available\s+(?:through|statewide)", re.I)


def mark_program_totals(amounts: list[dict]) -> list[dict]:
    """A grant program's size, recited before what the Town applies for, is not
    money coming in: "a GTSC grant opportunity that would provide funding in
    the amount up to $54,000,000.00", then "apply for funding in the amount of
    $13,045.00" (2026-773). A recital figure that describes a program on offer
    and is larger than the money the Board resolves to seek is the program's.
    A donation is not a program, though the Board may place only part of it
    (2026-643: a $2,000 gift, $1,000 placed)."""
    sought = [a["amount"] for a in amounts if a["role"] == "revenue" and a["clause"] == "resolved"]
    if not sought:
        return amounts
    return [{**a, "role": "program"}
            if a["role"] == "revenue" and a["clause"] == "whereas" and a["amount"] > max(sought)
            and PROGRAM_OFFER.search(a["quote"]) else a
            for a in amounts]


def statement_below_table(funding: dict | None, amounts: list[dict]) -> dict | None:
    """Section G names less than the budget adjustment the resolution orders:
    2026-765's statement says $150,000, while its table moves $280,000 out of
    Appropriated Fund Balance. A section G figure larger than every table line
    is often their sum (two $1,000 donations, 2026-643), so only a smaller one
    that matches no line is flagged."""
    g = (funding or {}).get("amount")
    table = [a["amount"] for a in amounts if a["role"] == "budget-line"]
    if not g or not table or g >= max(table) or any(abs(g - t) < 0.5 for t in table):
        return None
    return {"statement": g, "table": max(table)}


# ── The adopted table's fund-balance lines ──────────────────────────────────
# Section G is the preparer's summary of the funding. The budget table in the
# RESOLVED clause is what the Board adopts. Where the two put different figures
# on the same fund's 9999 account, the table's figure is the draw, because the
# vote is the appropriation. They agree on every adopted draw in the corpus but
# 2026-765: its section G charges A01-9999 $150,000, while its table moves
# "A01-9999-000-00000-0 Appropriated Fund Balance $280,000" into the Town
# Attorney's legal-fees line.
#
# The table's FROM and TO columns do not survive text extraction, but the rows
# keep their order, and budget_tables() reads which side each is on from the
# amounts: FROM rows come first and balance the TO rows they pay for.
# table_row_reads() then says what each 9999 row does:
#   "draw"    FROM, against spending lines: fund balance spent by the vote
#             (2026-284: "From - Appropriated Fund Balance" $399,625 "To -
#             Machinery-Equipment" in the Highway Fund);
#   "return"  TO: money given back to the balance (2026-569 returns $17,972.55
#             of Community Benefit Funds from a closed project);
#   "swap"    FROM, against revenue lines: the funding of something already
#             spent moves from fund balance to another revenue (2026-471 moves
#             $7,677.64 to the property-tax line that recovers a lot cleanup);
#   None      a table the amounts could not read, or one against a mix.
# In a fund section G names as a fund-balance source, a row counts unless it
# reads "return" or "swap". In a fund section G does not name, only a "draw"
# counts: the table is then the only record of it.


# 917 is the State's account code for unassigned fund balance. One table uses it: "FROM A01-917-000-00000 Unassigned Fund Balance
# $500.00" (2026-23).
TABLE_BALANCE_OBJECTS = (FUND_BALANCE_OBJECT, "917")


def table_fund_balance(body: str) -> list[dict]:
    """Every 9999 or 917 account the resolution's RESOLVED clauses name, with the
    first dollar figure after it and the row as printed, whitespace collapsed.

    A row runs from the account code to its figure, wrapped labels included
    ("A01-9999-000-00000-0 Assigned Unappropriated Fund Balance – CBF -
    Nextera Easement Phase 1 $108,613", 2026-361). It ends at the next account
    code or clause, so an account printed without a figure takes no one else's.
    """
    body = PACKET_NOISE.sub("", body)
    start = body.find("RESOLVED")
    if start < 0:
        return []
    resolved = body[start:]
    hits = list(FULL_ACCOUNT_RE.finditer(resolved))
    out = []
    for i, m in enumerate(hits):
        code = re.sub(r"\s+", "", m.group(1))
        parts = code.split("-")
        if len(parts) < 2 or parts[1] not in TABLE_BALANCE_OBJECTS:
            continue
        tail = resolved[m.end(): hits[i + 1].start() if i + 1 < len(hits) else len(resolved)]
        end = TABLE_END.search(tail)
        money = MONEY_RE.search(tail[: end.start()] if end else tail)
        if not money:
            continue
        name = " ".join(tail[: money.start()].split()).strip(" -–—:")
        out.append({
            "code": code,
            "fund": parts[0],
            "name": name[:120] or None,
            "amount": round(float(money.group(1).replace(",", "")), 2),
            "row": " ".join(f"{code} {tail[: money.end()]}".split()),
        })
    return out


def _account_kind(code: str | None) -> str | None:
    """"revenue" or "appropriation", by the rule accounts_from_field uses: a
    revenue code's second segment is a four-digit object (A01-1001-002), an
    appropriation's a one-digit function (DA1-5-5130-240). None without a code."""
    parts = (code or "").split("-")
    if len(parts) < 2:
        return None
    return "revenue" if len(parts[1]) == 4 else "appropriation"


def table_row_reads(table_fb: list[dict], tables: list[dict]) -> list[dict]:
    """Each 9999 row of the adopted table with what it does ("reads": see the
    note above), the fund's name and the tier its label names.

    A row is matched to its place in the resolution's budget tables by account
    and amount, each table row used once. Within a table the rows run in
    blocks, FROM rows then the TO rows they balance, so a FROM row is judged
    against the TO rows of its own block.
    """
    placed: list[tuple[dict, str | None]] = []
    for t in tables or []:
        if not t.get("read"):
            continue
        block_to: list[dict] = []
        blocks: list[tuple[list[dict], list[dict]]] = []
        for row in t["rows"]:
            if row.get("side") == "from":
                if not blocks or blocks[-1][1]:
                    blocks.append(([], []))
                blocks[-1][0].append(row)
            elif row.get("side") == "to" and blocks:
                blocks[-1][1].append(row)
        for froms, tos in blocks:
            kinds = {_account_kind(r.get("code")) for r in tos}
            into = "draw" if kinds == {"appropriation"} else "swap" if kinds == {"revenue"} else None
            placed += [(r, into) for r in froms]
            placed += [(r, "return") for r in tos]
    used: set[int] = set()
    out = []
    for row in table_fb or []:
        reads = None
        for i, (r, into) in enumerate(placed):
            if i not in used and r.get("code") == row["code"] and abs(r["amount"] - row["amount"]) < 0.005:
                used.add(i)
                reads = into
                break
        out.append({
            **row,
            "reads": reads,
            "fundName": FUND_PREFIXES.get(row["fund"], row["fund"]),
            "tier": fund_balance_class(row.get("name")),
        })
    return out


def adopted_draws(funding: dict | None, table: list[dict] | None) -> list[dict]:
    """Each fund the resolution draws fund balance from, with section G's
    figure and the table's.

    One entry per fund, as web/lib/fund-balance-lines.ts splits them:
    `statement` adds up section G's 9999 lines in the fund (None when none
    states an amount), `table` adds up the adopted table's 9999 rows in the
    same fund (None when it names none), and `amount` is the draw, the table's
    figure where there is one and section G's otherwise. `named` says whether
    section G names the fund as a fund-balance source. A fund it does not name
    is drawn on only where the table reads a "draw" (see above).
    """
    funding = funding or {}
    names = funding.get("fundBalanceFunds") or []
    lines = [a for a in funding.get("accounts") or []
             if a.get("kind") == "revenue" and a["code"].split("-")[1:2] == [FUND_BALANCE_OBJECT]]
    groups: dict[str, list[dict]] = {}
    for i, a in enumerate(lines):
        groups.setdefault(names[i] if i < len(names) else a["fund"], []).append(a)
    out = []
    named_codes: set[str] = set()
    for fund, own in groups.items():
        codes = {a["fund"] for a in own}
        named_codes |= codes
        priced = [a["amount"] for a in own if a.get("amount") is not None]
        printed = [t for t in table or [] if t["fund"] in codes]
        rows = [t for t in printed if t.get("reads") in (None, "draw")]
        # The adopted table only puts money back into this balance, or swaps it, so the line on the form is not a draw (2026-937).
        if printed and not rows:
            continue
        statement = round(sum(priced), 2) if priced else None
        voted = round(sum(t["amount"] for t in rows), 2) if rows else None
        out.append({
            "fund": fund,
            "statement": statement,
            "table": voted,
            "amount": voted if voted is not None else statement,
            "rows": [t["row"] for t in rows],
            "named": True,
        })
    unnamed: dict[str, list[dict]] = {}
    for t in table or []:
        if t.get("reads") == "draw" and t["fund"] not in named_codes:
            unnamed.setdefault(t.get("fundName") or FUND_PREFIXES.get(t["fund"], t["fund"]), []).append(t)
    for fund, rows in unnamed.items():
        voted = round(sum(t["amount"] for t in rows), 2)
        out.append({"fund": fund, "statement": None, "table": voted, "amount": voted,
                    "rows": [t["row"] for t in rows], "named": False})
    return out


def table_corrections(draws: list[dict]) -> list[dict]:
    """The funds where the adopted table's figure differs from section G's."""
    return [d for d in draws if d["table"] is not None and d["table"] != d["statement"]]


def corrected_amount(amount: float | None, corrected: list[dict]) -> float | None:
    """Section G's figure for the action, once the adopted table corrects a draw.

    A 9999 line section G priced is part of that figure, so the table moves it
    by the difference: 2026-765's $150,000 becomes the $280,000 voted. A line
    section G left blank never was part of it. The action's cost is already in
    section G's other lines, so the table's figure stands beside them rather
    than on top: a $25,000 appropriation drawn from a blank 9999 line the table
    prices at $25,000 stays $25,000, not $50,000. The larger of the two is the
    size of the action, as section G's largest figure is.
    """
    if not corrected:
        return amount
    moved = (amount or 0) + sum(d["table"] - d["statement"] for d in corrected if d["statement"] is not None)
    blank = sum(d["table"] for d in corrected if d["statement"] is None)
    return round(max(moved, blank), 2)


def stated_cost(amounts: list[dict]) -> float | None:
    """The largest figure the resolution states as the Town paying out.

    What the Board orders (a RESOLVED clause) outranks the recitals: a recital
    can list every bid received, while the resolved clause names the one
    awarded.
    """
    costs = [a for a in amounts if a["role"] == "cost"]
    operative = [a["amount"] for a in costs if a["clause"] == "resolved"]
    pool = operative or [a["amount"] for a in costs]
    return max(pool) if pool else None


def _field(block_text: str, label_pat: str) -> str:
    m = re.search(label_pat, block_text)
    if not m:
        return ""
    rest = block_text[m.end():]
    end = NEXT_HEADING.search(rest)
    return " ".join((rest[: end.start()] if end else rest[:400]).split()).strip()


# ── Who signed the statement ───────────────────────────────────────────────
#
# Sections H to M of every statement are the preparer's name, signature and
# date, then the Accounting Office's. A dated block is the record that someone
# signed it; an empty one is the record that no one did. Only that is kept,
# not the names: the page reports how often the forms were reviewed, not by
# whom. A date is matched only in the few lines after its label, so a date in
# the next resolution's text is never read as a signature.
SIGNOFF_DATE = re.compile(r"\b\d{1,2}/\d{1,2}/\d{2,4}\b")


def _dated_after(block_text: str, label_pat: str, stop_pat: str) -> bool | None:
    m = re.search(label_pat, block_text)
    if not m:
        return None
    rest = block_text[m.end(): m.end() + 160]
    stop = re.search(stop_pat, rest)
    return bool(SIGNOFF_DATE.search(rest[: stop.start()] if stop else rest))


def signoff(block_text: str) -> dict | None:
    """Whether the preparer (J) and the Accounting Office (M) dated the
    statement. None where the statement has no sign-off block to read."""
    preparer = _dated_after(block_text, r"J\.\s*Date", r"K\.\s*Accounting")
    accounting = _dated_after(block_text, r"M\.\s*Date", r"Page \d+ of \d+|TB Resolution|FISCAL IMPACT")
    if preparer is None and accounting is None:
        return None
    return {"preparerDated": bool(preparer), "accountingDated": bool(accounting)}


# ── Personnel terms ──────────────────────────────────────────────────────────
#
# What a personnel resolution itself says, beside its Fiscal Impact Statement.
# The statement names the account a hire is charged to and never the pay; the
# RESOLVED clause usually says both what the job pays and when it starts:
# "sets his salary at Group 6, Step 4A of the CSEA Operational and Technical
# Salary Schedule which is $57,912.70 per annum" (2026-1003), "at an hourly
# rate of $28.00, effective December 2, 2026". Board and committee appointments
# state a term instead: "for a three (3) year term ... commenced on January 1,
# 2026 and set to expire on December 31, 2028". This reads those words and
# nothing else; where a resolution does not state a figure or a date it is left
# out, never inferred. Terminations and discipline name only a payroll file
# number and are left to etl/build_personnel_actions.py, which gates names.

PERSONNEL_CATEGORIES = ("personnel", "personnel-out", "board-seat", "appointment-volunteer")

PT_MONTH = r"(?:January|February|March|April|May|June|July|August|September|October|November|December)"
PT_DATE = rf"{PT_MONTH}\.?\s+\d{{1,2}}(?:st|nd|rd|th)?,?\s+20\d\d(?!\d)"
PT_MONTHS = {m: i for i, m in enumerate(
    ["january", "february", "march", "april", "may", "june", "july", "august",
     "september", "october", "november", "december"], 1)}

BOARD_WORDS = re.compile(
    r"\b(Board|Committee|Commission|Task\s*Force|Council|Advisory|Authority|Agency)\b(?!\s+of\s+(?:Elections|Assessors))", re.I)
NOT_A_BOARD = re.compile(r"\bTown Board\b(?! Coordinator)", re.I)
# Professionals retained by resolution (counsel, advisers, hearing officers) are
# contracts, not jobs; /contracts/ covers them.
# A Youth Counselor is on staff; bond counsel is not.
PROFESSIONAL = re.compile(r"\bCounsel\b|Financial Advis|Legal Representation|Hearing Officer|Professional Services|Marriage Officer|\bAgreement\b|\bFirm\b", re.I)
PT_SEPARATION = (
    ("retirement", re.compile(r"\bretire", re.I)),
    ("resignation", re.compile(r"\bresign", re.I)),
    ("termination", re.compile(r"\bterminat", re.I)),
    ("separation", re.compile(r"\bseparat", re.I)),
)
PT_HIRE = (
    ("salary-adjustment", re.compile(r"\badjusts?\s+the\s+(?:hourly\s+)?rate|salary (?:adjustment|increase)|sets salaries", re.I)),
    ("status-change", re.compile(r"provisional status|permanent (?:title|status)|changes the status", re.I)),
    ("promotion", re.compile(r"\bpromot", re.I)),
    ("reclassification", re.compile(r"\breclassif", re.I)),
    ("rehire", re.compile(r"\brehire", re.I)),
    ("reappointment", re.compile(r"\breappoint", re.I)),
    ("appointment", re.compile(r"\bappoint|\bhire[sd]?\b|approves an?\s+(?:temporary|part-?\s?time|seasonal)", re.I)),
)


def pt_iso(text: str | None) -> str | None:
    if not text:
        return None
    m = re.match(rf"({PT_MONTH})\.?\s+(\d{{1,2}})(?:st|nd|rd|th)?,?\s+(20\d\d)", text.strip())
    if not m:
        return None
    return f"{m.group(3)}-{PT_MONTHS[m.group(1).lower()]:02d}-{int(m.group(2)):02d}"


def _flat(body: str) -> str:
    return re.sub(r"\s+", " ", PACKET_NOISE.sub("", body)).strip()


def _operative(flat: str) -> str:
    """The RESOLVED clauses, without the filing boilerplate that follows them."""
    start = flat.find("RESOLVED")
    text = flat[start:] if start >= 0 else flat
    return re.split(r"(?:RESOLVED,?\s*(?:that\s+)?)?(?:all\s+)?Town Hall Departments may|Town Clerk (?:is|be) (?:hereby )?directed", text, maxsplit=1, flags=re.I)[0]


def _pay(text: str) -> dict | None:
    """The rate the resolution sets, as it states it."""
    # An "unpaid leave of absence" until the police academy starts is not the job's rate of pay.
    if re.search(r"\bunpaid\b(?!\s+leave)|without compensation|no compensation", text, re.I):
        return {"basis": "unpaid", "amount": 0}
    if re.search(r"no change to (?:his|her|their|the)?\s*(?:current )?salar", text, re.I):
        return {"basis": "no-change", "amount": None}
    # A change "from $20.00 per hour to $28.00 per hour" sets the second rate.
    to = re.search(r"from\s+\$\s?[\d,.]+[^$]{0,40}?\bto\s+\$\s?([\d,]+(?:\.\d\d)?)\s*(per\s+hour|an\s+hour|per\s+annum|per\s+year)?", text, re.I)
    if to:
        return {"basis": "annual" if to.group(2) and re.search(r"annum|year", to.group(2), re.I) else "hourly",
                "amount": float(to.group(1).replace(",", ""))}
    m = re.search(r"\$\s?([\d,]+(?:\.\d\d)?)\s*(?:per\s+annum|per\s+year|annually|a\s+year)", text, re.I) \
        or re.search(r"annual\s+salary\s+of\s+\$\s?([\d,]+(?:\.\d\d)?)", text, re.I)
    if m:
        out = {"basis": "annual", "amount": float(m.group(1).replace(",", ""))}
    else:
        m = re.search(r"\$\s?([\d,]+(?:\.\d\d)?)\s*(?:per\s+hour|an\s+hour|/\s*hour|hourly)", text, re.I) \
            or re.search(r"(?:hourly\s+rate|rate\s+of\s+pay|rate)\s+(?:of\s+(?:pay\s+of\s+)?)?\$\s?([\d,]+(?:\.\d\d)?)", text, re.I)
        if m:
            out = {"basis": "hourly", "amount": float(m.group(1).replace(",", ""))}
        elif re.search(r"labor contract|collective bargaining|as provided in the current|set forth in the current", text, re.I):
            return {"basis": "contract", "amount": None}
        elif re.search(r"as determined by the Town Board", text, re.I):
            return {"basis": "set-elsewhere", "amount": None}
        else:
            return None
    step = re.search(r"Group\s+(\w+),?\s+Step\s+([\w-]+)\s+of\s+the\s+(.{3,80}?Schedule)", text, re.I)
    if step:
        out.update({"group": step.group(1), "step": step.group(2), "schedule": re.sub(r"^the\s+", "", step.group(3))})
    hours = re.search(r"no more than\s+(\d+)\s+hours\s+per\s+week", text, re.I)
    if hours:
        out["maxHoursPerWeek"] = int(hours.group(1))
    return out


def _effective(text: str) -> tuple[str | None, str | None]:
    period = re.search(rf"(?:for the period of|from)\s+({PT_DATE})\s+(?:through|to|until)\s+({PT_DATE})", text, re.I)
    if period:
        return pt_iso(period.group(1)), pt_iso(period.group(2))
    start = re.search(rf"effective\s+(?:date\s+of\s+|on\s+|as of\s+|today,?\s+|close of business,?\s+)?({PT_DATE})", text, re.I) \
        or re.search(rf"\bwill\s+start\s+as\b[^.;$]{{0,80}}?\bon\s+({PT_DATE})", text, re.I) \
        or re.search(rf"(?:commenc\w*|deemed to have commenced)\s+(?:on\s+)?({PT_DATE})", text, re.I) \
        or re.search(rf"\bas of\s+({PT_DATE})", text, re.I)
    # "On an unpaid leave until June 8, 2026" says when the pay starts, not when the job ends.
    ends = re.sub(rf"\bunpaid\s+leave(?:\s+of\s+absence)?\s+until\s+{PT_DATE}", "", text, flags=re.I)
    end = re.search(rf"(?:through|expir\w*\s+(?:on\s+)?|set to expire\s+(?:on\s+)?|until)\s*({PT_DATE})", ends, re.I)
    return (pt_iso(start.group(1)) if start else None), (pt_iso(end.group(1)) if end else None)


def _position(text: str) -> str | None:
    m = re.search(r"(?:position|positions|title|rank)\s+of\s+(?:a\s+|an\s+)?(.{3,80}?)(?=\s*(?:,|;|\.\s|\beffective\b|\bat\b|\band\b(?!\s+(?-i:[A-Z]))|\bfrom\b|\bto be paid\b|\bwith\b|\bin the\b|\bfor the\b|\bplacing\b|\bpending\b|$))", text, re.I)
    if not m:
        return None
    title = re.sub(r"\s*-\s*", "-", m.group(1)).strip(" ,;")
    return title[:1].upper() + title[1:] if title else None


PT_NAME = r"[A-Z][a-z'’.-]+(?:\s+[A-Z]\.?)?\s+(?:Mc|Mac)?[A-Z][a-z'’-]+(?:-[A-Z][a-z'’-]+)?(?:\s+(?:Jr|Sr|II|III|IV)\.?)?"


def _on_leave(text: str) -> int:
    """How many the clause appoints and puts on unpaid leave until the police academy's next class."""
    m = re.search(rf"((?:{PT_NAME},?\s+(?:and\s+)?)+)(?:are|is)\s+hereby\s+appointed\b[^;]{{0,160}}?\bunpaid\s+leave\s+of\s+absence\s+until\b", text)
    return len(re.findall(PT_NAME, m.group(1))) if m else 0


def _people(text: str, title: str) -> int | None:
    """How many people the clause appoints, from the names it lists; None where it points to an attached list instead."""
    if re.search(r"\battached\s+list\s+of\b", text, re.I):
        return None
    word = re.search(r"\b(?:Appoints|Hires|Rehires|Promotes)\s+(Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)\b", title, re.I)
    if word:
        return ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"].index(word.group(1).lower()) + 2
    listed = re.findall(rf"({PT_NAME})\s+effective\s+{PT_DATE}", text)
    if len(listed) > 1:
        return len(listed)
    # Six police officers can be appointed in three clauses, so every one counts.
    passive = {n for m in re.finditer(rf"((?:{PT_NAME},?\s+(?:and\s+)?)+)(?:are|is)\s+hereby\s+(?:appointed|promoted)", text) for n in re.findall(PT_NAME, m.group(1))}
    if passive:
        return len(passive)
    m = re.search(r"(?:hereby\s+)?(?:appoints?|appointment of|rehires?|promotion of)\s*:?\s+(.{3,260}?)(?=\s+(?:to the (?:position|title|rank)|as\b|effective\b|and sets\b|to the\b)|;)", text, re.I)
    if not m:
        return 1
    names = re.findall(r"\b[A-Z][a-z'’.-]+(?:\s+[A-Z]\.?)?\s+(?:[A-Z][a-z'’-]+(?:-[A-Z][a-z'’-]+)?)(?:\s+(?:Jr|Sr|II|III)\.?)?", m.group(1))
    return max(1, len(names))


BOARD_NAME = re.compile(
    r"((?:[A-Z][\w’'&.-]*,?\s+(?:and\s+|of\s+|for\s+|on\s+)?){0,7}?"
    r"(?:Board|Committee|Commission|Task\s*Force|Council|Authority|Agency)"
    r"(?:\s+(?:of|for|on)\s+(?:Appeals|Ethics|Assessment Review|the\s+[A-Z]\w+(?:\s+[A-Z]\w+){0,3}))?)",
    re.I)


def board_name(text: str) -> str | None:
    """The board a resolution names, from its own words, without "Town of
    Riverhead" in front; never the Town Board itself."""
    for m in BOARD_NAME.finditer(text):
        name = re.sub(r"\s+", " ", m.group(1)).strip(" ,")
        name = re.sub(r"^(?:.*?\b(?:to|of|on|as)\s+(?:serve\s+as\s+)?(?:a\s+)?(?:member|chair\w*|vice-?chair\w*)?\s*(?:to|of|on)?\s*)?(?:the\s+)?(?:Town\s+(?:of|or)\s+Riv\w*\s+)?(?:Riverhead\s+)?", "", name, flags=re.I)
        name = re.sub(r"^(?:Appoints|Reappoints|Ratifies|Reappointment|Appointment|Member|of|to|the)\s+", "", name, flags=re.I).strip()
        name = re.sub(r"\s+of\s+the\s+Town\s+of\s+Riverhead$", "", name, flags=re.I)
        if not name or re.search(r"Town Board|RESOLVED|^Establish", name, re.I) or re.fullmatch(r"Board(?:\s+Coordinator)?", name, re.I):
            continue
        return " ".join(w if w.isupper() and len(w) > 1 else (w[:1].upper() + w[1:].lower() if w.lower() not in ("of", "for", "on", "and", "the") else w.lower()) for w in name.split())
    return None


def personnel_terms(title: str, body: str) -> dict | None:
    """The personnel action a resolution's own words take, or None."""
    if re.match(r"(?:Establishes|Ratifies Name Change|Increases|Changes the Name)\b", title, re.I):
        return None
    # Naming the Town's official newspaper, or ending a license agreement, puts nobody in or out of a job.
    if NOT_ABOUT_PAY.search(title) or ENDS_AGREEMENT.search(title):
        return None
    flat = _flat(body)
    text = _operative(flat)
    if not text:
        return None
    head = f"{title} {text[:400]}"
    start, end = _effective(text)
    is_board = bool(BOARD_WORDS.search(title)) and not NOT_A_BOARD.search(title) and (
        re.search(r"\bterm\b|\bmember\b|\bChair", text, re.I)
        or re.search(r"\bto\s+the\s+.{0,60}?\b(?:Committee|Commission|Council|Task\s*Force|Board)\b", title, re.I))
    if is_board and re.search(r"appoint|reappoint", head, re.I):
        board = board_name(title) or board_name(text)
        years = re.search(r"\b(?:a|an)?\s*(\w+)\s*\(\s*(\d+)\s*\)\s*year\s+term", text, re.I)
        # A term end the Town misprinted ("expires on September 1, 2007" for a
        # term that began in 2025; "March 31, 20127") is left blank, with the
        # words as printed, rather than corrected by guess.
        printed = re.search(rf"expir\w*\s+(?:on\s+)?({PT_MONTH}\.?\s+\d{{1,2}},?\s+\d{{4,5}})", text, re.I)
        end_as_printed = None
        if printed and (end is None or (start and end < start)):
            end, end_as_printed = None, printed.group(1)
        return {
            "kind": "board-reappointment" if re.search(r"reappoint", head, re.I) else "board-appointment",
            "board": board,
            "chair": bool(re.search(r"\bChair(?:man|woman|person)?\b", head)),
            "termYears": int(years.group(2)) if years else None,
            "termStart": start,
            "termEnd": end,
            **({"termEndAsPrinted": end_as_printed} if end_as_printed else {}),
            "pay": _pay(text),
            "people": _people(text, title),
            "quote": text[:420],
        }
    for kind, pat in PT_SEPARATION:
        if pat.search(title) and not re.search(r"\bLOA\b|Leave of Absence", title, re.I):
            if kind in ("termination",) or re.search(r"GFZ\s*#?\s*\d", text):
                # Named by payroll file number only; build_personnel_actions.py
                # handles these and decides whether a name may be shown.
                # The title the resolution's own heading gives ("Ratifies the
                # Termination of a Senior Accountant"); "an Employee" gives none.
                named = re.search(r"Termination\s+of\s+(?:(?:an|a|the)\s+)?(?:Part-?\s?time\s+)?(.{3,70}?)(?:\s*\(|$)", title, re.I)
                position = named.group(1).strip() if named and not re.fullmatch(r"Employee", named.group(1).strip(), re.I) else None
                return {"kind": kind, "effective": start, "position": position,
                        "partTime": bool(re.search(r"part-?\s?time", title, re.I)), "people": 1, "quote": None}
            pos = re.search(r"(?:Retirement|Resignation|Separation)\s+of\s+(?:(?:an|a|the)\s+)?(?:Part-?\s?time\s+)?(.{3,70}?)(?:\s*\(|$)", title, re.I)
            position = pos.group(1).strip() if pos else None
            if position:
                # Some titles add the retiree's surname ("Police Officer Brogan",
                # "Police Detective_Schmidt"); the event keeps the title only.
                rank = re.match(r"(Police\s+(?:Officer|Detective|Sergeant|Lieutenant|Captain))\b", position, re.I)
                position = rank.group(1) if rank else re.split(r"\s*[-_]\s*[A-Z][a-z]+$", position)[0]
            return {
                "kind": kind,
                "effective": start,
                "position": position,
                "partTime": bool(re.search(r"part-?\s?time", title, re.I)),
                "people": 1,
                "quote": text[:320],
            }
    if PROFESSIONAL.search(title):
        return None
    if re.search(r"\bSets Salaries\b", title, re.I):
        return {"kind": "salary-schedule", "effective": start, "partTime": bool(re.search(r"call-?\s?in|seasonal|part-?\s?time", title, re.I)), "quote": text[:320]}
    amends = re.search(r"\b(?:Amends|Corrects|Amendment\s+(?:of|to))\b.*?(?:Resolution|Res\.?)\s*#?\s*(\d{2,4}-\d+)", title, re.I)
    if amends and re.search(r"Appoint|Hire|Salar|Position|Intern|Employ|Promot|Reclassif", title, re.I):
        number = amends.group(1)
        if re.match(r"\d{2}-", number):
            number = "20" + number
        changed = re.search(rf"effective\s+date\s+of\s+({PT_DATE})", text, re.I)
        return {
            "kind": "amendment",
            "amends": number,
            "effective": pt_iso(changed.group(1)) if changed else start,
            "through": end if end and end != start else None,
            "pay": _pay(text),
            "position": _position(text),
            "quote": text[:420],
        }
    for kind, pat in PT_HIRE:
        # "Appoints an Account Clerk" can be a vote that "removes the provisional status" of someone already in the job.
        if pat.search(title) or (kind == "appointment" and pat.search(text[:200])) or (kind == "status-change" and re.search(r"\bremov\w+\s+(?:the|his|her|their)\s+provisional\s+status", text, re.I)):
            pay = _pay(text)
            position = _position(text)
            heading = re.search(r"\b(?:Appoints|Hires|Promotes|Reclassifies)\s+(?:(?:an|a|two|three|four)\s+)?(.{3,70}?)\s+(?:to\s+the\b|$)", title, re.I)
            if heading and (not position or (heading.group(1).lower().startswith(position.lower()) and len(heading.group(1)) > len(position))):
                position = heading.group(1).strip()
            if not position:
                # "Approves a Temporary Part-time Account Clerk" names the job in its title alone.
                approved = re.search(r"\bApproves\s+an?\s+(?:(?:temporary|part-?\s?time|seasonal)\s+)+([A-Z].{2,60})$", title.strip(), re.I)
                position = approved.group(1).strip() if approved else None
            moved_from = None
            if kind in ("promotion", "reclassification"):
                move = re.search(
                    r"(?:Reclassif\w*|Promot\w*)\s+(?:of\s+)?(?:(?:an|a|two|three)\s+)?(.{3,60}?)\s+(?:from\s+.+?\s+)?to\s+(?:the\s+(?:Rank|Position|Title)\s+of\s+)?(?:(?:an|a)\s+)?(.{3,60}?)(?:\s*\(|\s+and\b|$)",
                    title, re.I)
                if move:
                    src = re.sub(r"^(?:the\s+)?", "", move.group(1).strip())
                    moved_from = None if re.fullmatch(r"(?:an?\s+)?Employees?", src, re.I) else re.sub(r"s$", "", src) if re.search(r"Officers$", src) else src
                    if not position or re.search(r"Rank|Position", move.group(0), re.I):
                        position = move.group(2).strip()
            return {
                "kind": kind,
                "position": position,
                **({"fromPosition": moved_from} if moved_from else {}),
                "effective": start,
                "through": end if end and end != start else None,
                "pay": pay,
                "partTime": bool(re.search(r"part-?\s?time|call-?\s?in|seasonal|temporary|intern", f"{title} {text}", re.I)),
                "people": _people(text, title) if kind not in ("salary-adjustment",) else None,
                **({"onLeave": _on_leave(text)} if _on_leave(text) else {}),
                "quote": text[:420],
            }
    return None


def parse_packet(text: str) -> list[dict]:
    marker = "FISCAL IMPACT STATEMENT"
    starts = [m.start() for m in re.finditer(marker, text)]
    headers = [(m.start(), m.end(), m.group(1)) for m in RES_HEADER.finditer(text)]
    out = []
    for i, start in enumerate(starts):
        b = text[start + len(marker): starts[i + 1] if i + 1 < len(starts) else len(text)]
        # The resolution a statement belongs to is the one printed just above it,
        # after the previous statement. Matching on title instead put two
        # back-to-back "Appoints a Call-In Park Attendant" statements on the
        # first of the pair (2026-229 for 2026-230) and found nothing at all for
        # one 2026-05-20 statement.
        floor = starts[i - 1] if i else 0
        header = next((h for h in reversed(headers) if floor <= h[0] < start), None)
        body = text[header[1]:start].split("THE VOTE")[0] if header else ""
        d = re.search(r"Will the Proposed Legislation have a Fiscal Impact:\s*(Yes|No)", b)
        if not d:
            continue
        title = _field(b, r"Title of Proposed Legislation:")
        purpose = _field(b, r"Purpose of Proposed Legislation:")
        if not title:
            continue
        fiscal_impact = d.group(1)
        # Treatment: (a) absorbed if initials follow the (a) line; else described.
        absorbed = bool(re.search(r"\(a\)\s*\nDetail/Initials:\s*[A-Za-z]", b))
        treatment = "absorbed" if absorbed else "described"
        amounts = stated_amounts(body)
        if GRANT_APPLICATION.search(title):
            amounts = [{**a, "role": "revenue"} if a["role"] == "cost" else a for a in amounts]
        amounts = mark_program_totals(amounts)
        tables = budget_tables(body)
        out.append({
            "title": title,
            "purpose": purpose,
            "fiscalImpact": fiscal_impact,
            "treatment": treatment,
            "funding": funding_from_block(b, title, purpose),
            "printedNumber": header[2] if header else None,
            "statedAmounts": amounts,
            "statedCost": stated_cost(amounts),
            "closesProject": closes_project(body),
            "tableFundBalance": table_row_reads(table_fund_balance(body), tables),
            "budgetTables": tables,
            "signoff": signoff(b),
            "personnel": (terms := personnel_terms(title, body)),
            "ownWords": own_words(title, body, terms),
        })
    return out


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def match_resolution(title: str, meeting_resolutions: list[dict]) -> dict | None:
    nt = norm(title)
    for r in meeting_resolutions:
        if norm(r.get("title", "")) == nt:
            return r
    # loose contains match as a fallback
    for r in meeting_resolutions:
        rn = norm(r.get("title", ""))
        if rn and (rn in nt or nt in rn):
            return r
    return None


def count_summary(resolutions: list[dict]) -> dict:
    """The Town's Yes/No answers and this read's corrections, counted."""
    flag = [(r.get("realistic") or {}).get("flag") for r in resolutions]
    answer = [r.get("townFiscalImpact") for r in resolutions]
    return {
        "total": len(resolutions),
        "markedNo": answer.count("No"),
        "markedYes": answer.count("Yes"),
        "understated": sum(f in ("understated", "reserve-draw") for f in flag),
        # A "No" this read corrects, either kind: a cost the form leaves out
        # ("understated") or a fund-balance draw ("reserve-draw": 2026-774's own
        # section G charges a fund balance; 2026-767's adopted table moves
        # $650,000 out of one).
        "understatedMarkedNo": sum(a == "No" and f in ("understated", "reserve-draw") for a, f in zip(answer, flag)),
    }


def largest_understated_marked_no(resolutions: list[dict]) -> list | None:
    """[amount, number, title] of the largest amount on a resolution the Town
    answered "no fiscal impact" and this read corrects, as understated or as a
    fund-balance draw: the shape the hand-curated 2026-07-07 file uses and
    /fiscal-impact/ reads. A "No" on a developer's security release is not
    understated, however large."""
    best = max((r for r in resolutions if r.get("amount") and r.get("townFiscalImpact") == "No"
                and (r.get("realistic") or {}).get("flag") in ("understated", "reserve-draw")),
               key=lambda r: r["amount"], default=None)
    return [best["amount"], best.get("number"), best.get("title")] if best else None


def derived_summary(resolutions: list[dict]) -> dict:
    """The summary figures read from each statement's section G and each
    resolution's own text, as opposed to its amounts and Yes/No reads.

    A hand-curated meeting keeps the counts and amounts a person computed, but
    these come from the parse attached to every merged resolution, so they are
    recomputed for it too; kept from the hand file, they would be missing."""
    funding = [r.get("funding") or {} for r in resolutions]
    drawn = [d for d in (adopted_draws(r.get("funding"), r.get("tableFundBalance")) for r in resolutions) if d]
    stated_no = [r for r in resolutions if r.get("statedCost") and r.get("townFiscalImpact") == "No"]
    largest = max(stated_no, key=lambda r: r["statedCost"], default=None)
    return {
        # Sub-account coverage: how much of this meeting's read rests on the
        # Town's own accounting rather than on a keyword match against the
        # resolution title.
        "withAccounts": sum(1 for f in funding if f.get("accounts")),
        "accountEvidence": sum(1 for r in resolutions if (r.get("realistic") or {}).get("evidence") == "account-code"),
        # A resolution whose section G names no fund-balance account but whose
        # adopted table draws on one counts too (table_row_reads).
        "fundBalanceDraws": len(drawn),
        # At the figure the Board adopted, where the budget table and section G differ (2026-765).
        "fundBalanceDrawTotal": round(sum(d["amount"] or 0 for draws in drawn for d in draws), 2),
        # Resolutions whose own text states a cost, and those of them the Town
        # answered "No" fiscal impact on.
        "statedCostResolutions": sum(1 for r in resolutions if r.get("statedCost")),
        "statementBelowTable": sum(1 for r in resolutions if r.get("statementBelowTable")),
        "statedCostMarkedNo": len(stated_no),
        "largestStatedCostMarkedNo": {"number": largest.get("number"), "amount": largest["statedCost"]} if largest else None,
        # Sections H to M: how many statements carry a sign-off block, and how
        # many of those the preparer and the Accounting Office dated.
        "signoffRead": sum(1 for r in resolutions if r.get("signoff")),
        "preparerDated": sum(1 for r in resolutions if (r.get("signoff") or {}).get("preparerDated")),
        "accountingDated": sum(1 for r in resolutions if (r.get("signoff") or {}).get("accountingDated")),
    }


def build_meeting(date: str, packet_text: str) -> dict | None:
    meeting_path = MEETINGS / f"{date}.json"
    meeting = json.loads(meeting_path.read_text()) if meeting_path.exists() else {"resolutions": []}
    # A preliminary meeting has no vote record yet, so "resolutions" is empty
    # and the resolution numbers live in "docket" instead. Without this fallback
    # every row for such a meeting came through with number: null, which is what
    # the Fiscal Impact table's empty "Res #" column was showing.
    meeting_res = meeting.get("resolutions") or meeting.get("docket") or []

    parsed = parse_packet(packet_text)
    if not parsed:
        return None

    by_number = {r.get("number"): r for r in meeting_res if r.get("number")}
    resolutions = []
    for p in parsed:
        printed = p.get("printedNumber")
        matched = by_number.get(printed) if printed else None
        number_source = "printed" if matched else None
        if matched is None:
            matched = match_resolution(p["title"], meeting_res)
            number_source = "title" if matched else None
        category = classify(p["title"], p["purpose"])
        # A seat on a board or committee is not a job, so it is kept out of the counts of hiring and pay.
        if category == "personnel" and ((p.get("personnel") or {}).get("kind") or "").startswith("board-"):
            category = "board-seat"
        funding = p.get("funding") or {}
        table_fb = p.get("tableFundBalance") or []
        draws = adopted_draws(funding, table_fb)
        realistic = apply_funding_evidence(
            realistic_read(category, p["fiscalImpact"], p["title"]), funding, category, draws,
            comes_back(category, p["title"], p.get("personnel")),
        )
        # Section G's figure, corrected where the adopted table puts a
        # different one on a fund's 9999 account.
        amount = corrected_amount(funding.get("amount"), table_corrections(draws))
        realistic = next_budget_read(realistic, p["fiscalImpact"], p["title"])
        if p.get("closesProject"):
            realistic = closeout_read(realistic, p["fiscalImpact"])
        realistic = own_words_read(realistic, p["fiscalImpact"], p.get("ownWords"), category, p.get("personnel"), p.get("statedCost"), p.get("statedAmounts"))
        # Nothing the Town answered "Yes" to is understated.
        if p["fiscalImpact"] == "Yes" and realistic["flag"] == "understated":
            realistic = {**realistic, "flag": "agrees"}
        vote = None
        if matched:
            vote = {
                "adopted": matched.get("adopted"),
                "tag": matched.get("tag"),
                "ayes": matched.get("ayesCount"),
                "nays": matched.get("naysCount"),
            }
        # The minutes can print an item without its number (2026-1012 on
        # November 17, 2026) while the packet prints it; keep the packet's.
        number = (matched.get("number") if matched else None) or printed
        if number and (number_source is None or (number == printed and not (matched or {}).get("number"))):
            number_source = "printed"
        # A packet can print one resolution's form two or three times (2026-175, 2026-227, 2026-452), once unsigned and again signed.
        # It is still one resolution, so it is listed once, and it counts as signed if any copy is.
        first = next((r for r in resolutions if number and number_source == "title" and (r["number"], r["title"]) == (number, p["title"])), None)
        if first:
            dated = [s for s in (first["signoff"], p.get("signoff")) if s]
            first["signoff"] = {k: any(s[k] for s in dated) for k in ("preparerDated", "accountingDated")} if dated else None
            continue
        resolutions.append({
            "number": number,
            "numberSource": number_source,
            "seq": len(resolutions) + 1,
            "title": p["title"],
            "category": category,
            "townFiscalImpact": p["fiscalImpact"],
            "townTreatment": p["treatment"],
            # Read from the statement's own section G rather than guessed, except
            # where the budget table the Board adopted puts a different figure on
            # a fund's 9999 account (corrected_amount): 2026-765 reads the
            # $280,000 voted, not section G's $150,000. Still None when the Town
            # named no figure — most statements do not.
            "amount": amount,
            "funding": funding,
            # What the resolution's own text states, beside the Town's answer
            # on the statement. statedCost is null when no figure reads as the
            # Town paying out.
            "statedAmounts": p.get("statedAmounts") or [],
            "statedCost": p.get("statedCost"),
            # Section G naming less than the resolution's own budget table moves.
            "statementBelowTable": statement_below_table(funding, p.get("statedAmounts") or []),
            # The 9999 rows of that table, kept only where there are any.
            **({"tableFundBalance": table_fb} if table_fb else {}),
            # The resolution's own budget-adjustment tables, row by row, with
            # where the FROM rows end when the rows split cleanly (budget_tables).
            **({"budgetTables": p["budgetTables"]} if p.get("budgetTables") else {}),
            # What a personnel resolution's own words set: the job, its pay and
            # start date, or a board seat and its term (personnel_terms).
            **({"personnel": p["personnel"]} if p.get("personnel") and category in PERSONNEL_CATEGORIES else {}),
            "realistic": realistic,
            # Whether the preparer and the Accounting Office dated the form.
            "signoff": p.get("signoff"),
            "vote": vote,
        })

    return {
        "slug": date,
        "meetingDate": date,
        "source": {
            "title": f"Town of Riverhead Town Board Agenda Packet, {date} (Fiscal Impact Statements)",
            "url": "https://www.townofriverheadny.gov/129/Agendas-Minutes",
        },
        "method": (
            "Each resolution's Town 'Fiscal Impact Statement' answer (Yes/No and absorbed vs. detailed) is "
            "transcribed as-published from the agenda packet, alongside a plain-English read. The Town's account codes and "
            "the resolution's own words come first; where neither settles it, the read goes by the kind of vote and says "
            "'likely'. The amount comes from section G of the statement, where the preparer "
            "wrote one. Where the budget table the Board adopted puts a different figure on a fund's Appropriated "
            "Fund Balance account, the table's figure is used, because the vote is the appropriation, and section "
            "G's is shown beside it. Separately, every dollar figure the resolution's own text states is listed and quoted, "
            "each labelled by its wording (a cost, a pay rate, a fee paid to the Town, a grant, a fund-balance "
            "transfer, a budget-adjustment line or background); insurance limits an applicant must carry are left "
            "out. The stated cost is the largest figure that reads as the Town paying out, taking what the Board "
            "resolves over the recitals. Where section G names less than the resolution's own budget table moves, "
            "both figures are shown."
        ),
        "summary": {
            **count_summary(resolutions),
            # Now that section G is read, these are real: the sum of every amount
            # the Town itself wrote on a statement at this meeting, and the
            # largest one it wrote while answering "no fiscal impact".
            "identifiedDollarsAtStake": round(sum(r["amount"] for r in resolutions if r["amount"]), 2),
            "pricedResolutions": sum(1 for r in resolutions if r["amount"] is not None),
            "largestUnderstatedMarkedNo": largest_understated_marked_no(resolutions),
            **derived_summary(resolutions),
        },
        "resolutions": resolutions,
    }


def agenda_packet_file_id(event: dict) -> int | None:
    for f in (event.get("publishedFiles") or []):
        if f.get("type") == "Agenda Packet":
            return f.get("fileId")
    return None



# The reads that say a vote commits the Town's money, whichever way the Town answered.
COMMITS_MONEY = ("understated", "reserve-draw", "agrees", "future-debt", "recurring")


def merge_hand_curated(date: str, parsed: dict) -> dict:
    """Layer a hand-curated file's dollar amounts back onto a fresh parse.

    The hand work and the parse each know something the other does not. The
    hand file carries amounts a human read out of the packet -- 2026-655's
    $113,497.14 for two appointments, among nine the parser returns as None or
    reads differently. The parse carries the section G
    account codes, which say which FUND and which GASB tier the money comes
    from, and no hand file here has them at all.

    So neither replaces the other. A hand amount always wins; a parsed amount
    fills a hand blank; a resolution only the hand file has is kept; and the
    parsed funding section is attached either way. The summary is computed
    from the merged resolutions, with the hand file's own definition of
    dollars in play (see below).
    """
    path = MEETINGS / f"{date}-fiscal.json"
    if not path.exists():
        return parsed
    hand = json.loads(path.read_text(encoding="utf-8"))
    hand_by_num = {r["number"]: r for r in hand.get("resolutions", []) if r.get("number")}
    parsed_by_num = {r["number"]: r for r in parsed.get("resolutions", []) if r.get("number")}

    kept_amounts = 0
    filled_amounts = 0
    out = []
    for res in hand.get("resolutions", []):
        merged = dict(res)
        p = parsed_by_num.get(res.get("number"))
        if p is not None:
            if p.get("funding"):
                merged["funding"] = p["funding"]
            for key in ("numberSource", "statedAmounts", "statedCost", "statementBelowTable", "signoff"):
                merged[key] = p.get(key)
            if p.get("personnel"):
                merged["personnel"] = p["personnel"]
            else:
                merged.pop("personnel", None)
            if p.get("tableFundBalance"):
                merged["tableFundBalance"] = p["tableFundBalance"]
            else:
                merged.pop("tableFundBalance", None)
            if p.get("budgetTables"):
                merged["budgetTables"] = p["budgetTables"]
            else:
                merged.pop("budgetTables", None)
            if merged.get("amount") is None and p.get("amount") is not None:
                merged["amount"] = p["amount"]
                filled_amounts += 1
            elif merged.get("amount") is not None and p.get("amount") != merged.get("amount"):
                kept_amounts += 1
        out.append(merged)

    dropped = [n for n in parsed_by_num if n not in hand_by_num]
    for number in dropped:
        out.append(parsed_by_num[number])

    result = dict(hand)
    result["resolutions"] = out
    # Every summary figure is recomputed from the merged list, so it cannot
    # drift from the hand amounts again: 2026-642's $7,212,941 was added to the
    # hand file in September and never reached its stored total. The hand
    # file's definition of dollars in play is kept -- the amounts on the
    # resolutions it reads as committing the Town's money -- which
    # reproduces the $3,622,209 it was built with.
    corrections = [r for r in out if r.get("amount") and (r.get("realistic") or {}).get("flag") in COMMITS_MONEY]
    result["summary"] = {
        **(hand.get("summary") or {}),
        **count_summary(out),
        "identifiedDollarsAtStake": round(sum(r["amount"] for r in corrections), 2),
        "pricedResolutions": sum(1 for r in out if r.get("amount") is not None),
        "largestUnderstatedMarkedNo": largest_understated_marked_no(out),
        **derived_summary(out),
    }
    with_funding = sum(1 for r in out if r.get("funding"))
    print(
        f"  {date}: hand-curated merge — {with_funding}/{len(out)} now carry funding, "
        f"{kept_amounts} hand amounts kept over a differing parse, {filled_amounts} blanks filled, "
        f"{len(dropped)} parsed-only added"
    )
    return result


def fiscal_index(rebuilt: list[str]) -> list[str]:
    """The meetings fiscal-index.json lists, newest first: every one with a fiscal file.

    A meeting this run did not rebuild keeps the read already published, with a
    warning, rather than leaving the site. On October 16, 2026, pypdf 6.21's
    parsing budget failed the February 18 and April 7 packets, and the index
    that run wrote from the rebuilt meetings alone left both off the site.
    Deleting a meeting's fiscal file is the way to unpublish it.
    """
    listed = sorted((p.name[:10] for p in MEETINGS.glob("????-??-??-fiscal.json")), reverse=True)
    for date in sorted(set(listed) - set(rebuilt)):
        print(f"::warning::{date}: the fiscal read was not rebuilt this run, so the one published earlier is kept")
    return listed


def main() -> int:
    # --packet-dir DIR reads each packet's extracted text from DIR/<date>.txt
    # when it is there instead of downloading the PDF again, so the parse can be
    # re-run and checked without fetching every packet each time.
    packet_dir = Path(sys.argv[sys.argv.index("--packet-dir") + 1]) if "--packet-dir" in sys.argv else None
    events = list_events()
    print(f"Town Board events since {SINCE[:10]}: {len(events)}")
    generated: list[str] = []

    for e in events:
        date = e["startDateTime"][:10]
        fid = agenda_packet_file_id(e)
        if not fid:
            continue
        cached = packet_dir / f"{date}.txt" if packet_dir else None
        try:
            if cached and cached.exists():
                text = cached.read_text(encoding="utf-8")
            else:
                pdf = http_get(f"{API}/Meetings/GetMeetingFileStream(fileId={fid},plainText=false)")
                reader = pypdf.PdfReader(io.BytesIO(pdf))
                text = "\n".join((p.extract_text() or "") for p in reader.pages)
        except Exception as exc:
            print(f"::warning::{date}: packet fetch/parse failed ({exc}); skipped")
            continue
        meeting = build_meeting(date, text)
        if not meeting:
            print(f"  {date}: no fiscal-impact statements found — skipped")
            continue
        if date in PROTECTED:
            meeting = merge_hand_curated(date, meeting)
        (MEETINGS / f"{date}-fiscal.json").write_text(json.dumps(meeting, indent=1), encoding="utf-8")
        generated.append(date)
        s = meeting["summary"]
        print(f"  {date}: {s['total']} resolutions, {s['markedNo']} marked no, {s['understatedMarkedNo']} understated-marked-no")

    index = {"meetings": fiscal_index(generated)}
    (MEETINGS / "fiscal-index.json").write_text(json.dumps(index, indent=1), encoding="utf-8")
    print(f"Done: {len(index['meetings'])} meetings with a corrected fiscal read.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
