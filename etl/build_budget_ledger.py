"""Apply the Town Board's adopted budget resolutions to the adopted budget.

The 2026 adopted budget (the "adopted" column of the 2027 Budget Supplement,
web/public/data/budget-supplement/current-lines.json) is the starting point.
Every resolution the Board adopted in 2026 that changes a budget, as read by
etl/parse_fiscal_impact.py from the agenda packets, is applied to it line by
line, with a sign, so each account ends with an amended figure and the list of
votes that moved it. What could not be applied is listed with the reason,
for a person to check.

Which way each line moves comes from one of two places, in this order:

1. The resolution's own budget-adjustment table ("budgetTables"). The Town
   lists FROM rows before the TO rows they pay for; parse_fiscal_impact.py
   splits each table into balanced blocks and marks every row "from" or "to".
   This is what the Board voted, so it wins where section G differs
   (2026-765: the table moves $280,000 of fund balance, section G says $150,000).
2. Otherwise, section G of the Fiscal Impact Statement, read as
   web/lib/budget-change-rules.ts readTable() reads it: the revenue field and,
   when the transfer field is filled, the charged accounts are the sources;
   the transfer field (or, when it is empty, the charged accounts) are the
   destinations; and the two must add up to the same amount.

How a line moves the budget:
  FROM a revenue account   the revenue estimate goes up (for a -9999 account,
                           more of the fund's savings is used)
  TO an appropriation      that spending line goes up
  FROM an appropriation    that spending line goes down (money moved out)
  TO a revenue account     the revenue estimate goes down (a -9999 TO row
                           puts money back in savings)
Every block balances, so each applied resolution leaves its fund's budget
balanced: what it adds to spending it adds to revenue or takes from another line.

Not every budget vote is about the 2026 budget. Amendments to the 2027
Preliminary or Tentative Budget, and adjustments to a prior year's budget
(2026-640, "... 2025 Budget Adjustment"), are listed by the year they change
and are not applied to 2026. Accounts in capital project funds and other funds
the operating budget does not carry are applied from $0 and kept apart, so the
operating totals stay comparable to the adopted budget.

Nothing here infers a figure. A table that splits no clean way, a row that
names no account, and a statement whose sources and destinations differ are
all listed, not netted.

Writes web/public/data/budget-ledger-2026.json.
"""

from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MEETINGS = ROOT / "web/public/data/meetings"
BASELINE = ROOT / "web/public/data/budget-supplement/current-lines.json"
OUT = ROOT / "web/public/data/budget-ledger-2026.json"
YEAR = 2026

# The same test web/lib/budget-change-rules.ts applies to a title.
BUDGET_TITLE = re.compile(
    r"budget (adjustment|transfer|amendment|modification|adoption)|amends? .{0,40}budget|modif\w* .{0,40}budget", re.I
)
STAGE = re.compile(r"\b(20\d\d)\s+(Preliminary|Tentative)\s+Budget\b", re.I)
PRIOR_YEAR = re.compile(r"\b(20\d\d)\s+(?:Budget|Ambulance District Budget|[A-Z][\w ]{0,30}Budget)\s+(?:Adjustment|Transfer|Amendment)s?\b", re.I)
AMENDS = re.compile(r"\bAmends?\s+(?:Town\s+Board\s+)?Resolution\s*(?:#|No\.?)?\s*(\d{2,4}-\d{1,4})", re.I)
# "replacing the budget adjustments from 2026-17": the later resolution's table
# takes the place of the earlier one's, which then must not be counted too.
REPLACES = re.compile(r"\breplac\w*\s+the\s+budget\s+adjustments?\s+(?:from|in|of|made\s+(?:in|by))\s+(?:Resolution\s*(?:#|No\.?)?\s*)?(\d{2,4}-\d{1,4})", re.I)
# A table's first label can carry the resolution's prose up to "FROM TO".
FROM_TO_LEAD = re.compile(r"^.*\bFROM\s+TO\s+", re.I | re.S)


def clean_name(name: str | None) -> str | None:
    """An account's name without a bracket the form opened and never closed ("Contingencies (")."""
    return re.sub(r"\s*\($", "", name) or None if name else name


def zero_key(code: str) -> str:
    """The code with each all-zero segment written as one 0, so a table that
    prints A06-7-7310-415-00000-00000 finds A06-7-7310-415-000-00000 (2026-643)."""
    return "-".join("0" if set(p) == {"0"} else p for p in code.split("-"))


def kind_of(code: str) -> str | None:
    """"appropriation" or "revenue" from the code's shape: A01-1-1010-101-...
    is a spending line (one-digit function group), A01-2705-000-... a revenue
    line (four-digit revenue code)."""
    parts = code.split("-")
    if len(parts) < 3:
        return None
    if len(parts[1]) == 1 and parts[1].isdigit():
        return "appropriation"
    # 917 is the State's code for unassigned fund balance: savings, as 9999 is (2026-23).
    if parts[1] == "917" or (len(parts[1]) == 4 and parts[1].isdigit()):
        return "revenue"
    return None


def source_of(code: str) -> str:
    """What kind of money a revenue line is, as budget-change-rules.ts sourceOf()."""
    seg = code.split("-")[1] if "-" in code else ""
    if seg in ("9999", "917"):
        return "savings"
    if seg.startswith("57"):
        return "borrowed"
    if seg.startswith("50"):
        return "moved"
    if seg.startswith(("3", "4")) or seg in ("2705", "2706"):
        return "grants"
    return "fees"


def target_year(res: dict, meeting_year: int) -> tuple[int, str]:
    """The budget a resolution changes: (year, "adopted" | "preliminary" | "tentative")."""
    text = " ".join([res.get("title") or ""] + [a.get("quote") or "" for a in res.get("statedAmounts") or []])
    m = STAGE.search(text)
    if m:
        return int(m.group(1)), m.group(2).lower()
    m = PRIOR_YEAR.search(res.get("title") or "")
    if m and int(m.group(1)) != meeting_year:
        return int(m.group(1)), "adopted"
    return meeting_year, "adopted"


def replaces(res: dict) -> str | None:
    """The number of an earlier resolution whose budget adjustments this one replaces."""
    texts = [r.get("label") or "" for t in res.get("budgetTables") or [] for r in t.get("rows") or []]
    texts += [q.get("quote") or q.get("text") or "" for q in res.get("statedAmounts") or [] if isinstance(q, dict)]
    for t in texts:
        m = REPLACES.search(t)
        if m:
            return m.group(1)
    return None


def is_budget_change(res: dict) -> bool:
    accounts = (res.get("funding") or {}).get("accounts") or []
    return bool(
        BUDGET_TITLE.search(res.get("title") or "")
        or any(a.get("role") == "transfer" for a in accounts)
        or any((a.get("code") or "").split("-")[1:2] == ["9999"] for a in accounts)
        or any(t.get("read") for t in res.get("budgetTables") or [])
    )


def effect(side: str, kind: str) -> tuple[str, int]:
    """("appropriation" | "revenue", +1 | -1) for a row on one side of a table."""
    if kind == "revenue":
        return "revenue", 1 if side == "from" else -1
    return "appropriation", 1 if side == "to" else -1


def lines_from_tables(res: dict, kinds: dict[str, str]) -> tuple[list[dict] | None, list[str]]:
    """Signed lines from the resolution's own tables, or None with the reasons."""
    tables = res.get("budgetTables") or []
    if not tables:
        return None, ["The resolution prints no budget-adjustment table."]
    why: list[str] = []
    out: list[dict] = []
    for t in tables:
        if not t.get("read"):
            why.append("Its table's rows do not split into FROM and TO rows that add up.")
            continue
        for row in t["rows"]:
            code = row.get("code")
            if not code:
                why.append(f"A table row names no account: “{row.get('label') or '?'}” ${row['amount']:,.2f}.")
                continue
            kind = kinds.get(code) or kind_of(code)
            if kind is None:
                why.append(f"Account {code} is not in a shape this reader knows.")
                continue
            what, sign = effect(row["side"], kind)
            label = FROM_TO_LEAD.sub("", row.get("label") or "").strip().lstrip("\u2013- ").strip() or None
            label = clean_name(label)
            out.append({"code": code, "name": label, "kind": kind, "side": row["side"],
                        "changes": what, "delta": round(sign * row["amount"], 2),
                        **({"source": source_of(code)} if kind == "revenue" and row["side"] == "from" else {})})
    return (out if out and not why else None), why


def lines_from_section_g(res: dict) -> tuple[list[dict] | None, str | None]:
    """Signed lines from section G, as budget-change-rules.ts readTable()."""
    accounts = (res.get("funding") or {}).get("accounts") or []
    if not accounts:
        return None, "Its fiscal impact statement lists no accounts."
    if any(a.get("amount") is None for a in accounts):
        return None, "Some of its accounts are listed without an amount."
    transfers = [a for a in accounts if a["role"] == "transfer"]
    charges = [a for a in accounts if a["role"] == "charge"]
    revenues = [a for a in accounts if a["role"] == "revenue"]
    if any(a["kind"] == "revenue" for a in transfers):
        return None, "Its transfer field moves revenue lines as well as budget lines, so which way each moves cannot be read."
    if any(a["kind"] != "revenue" for a in revenues):
        return None, "Its revenue field lists a budget line."
    sources = [(a, "revenue") for a in revenues] + ([(a, "appropriation") for a in charges] if transfers else [])
    dests = transfers if transfers else charges
    if not sources:
        return None, "It names what the money pays for but no source."
    s_total = sum(a["amount"] for a, _ in sources)
    d_total = sum(a["amount"] for a in dests)
    if abs(s_total - d_total) >= 0.5:
        return None, f"Its sources (${s_total:,.0f}) and destinations (${d_total:,.0f}) do not add up to the same amount."
    out = []
    for a, kind in sources:
        what, sign = effect("from", kind)
        out.append({"code": a["code"], "name": clean_name(a.get("name")), "kind": kind, "side": "from", "changes": what,
                    "delta": round(sign * a["amount"], 2), **({"source": source_of(a["code"])} if kind == "revenue" else {})})
    for a in dests:
        what, sign = effect("to", "appropriation")
        out.append({"code": a["code"], "name": clean_name(a.get("name")), "kind": "appropriation", "side": "to",
                    "changes": what, "delta": round(sign * a["amount"], 2)})
    return out, None


def compare(table: list[dict], g: list[dict] | None) -> str | None:
    """How section G differs from the table the Board voted, when it does."""
    if g is None:
        return None
    def by_code(lines):
        d: dict[str, float] = defaultdict(float)
        for l in lines:
            d[l["code"]] += l["delta"]
        return {k: round(v, 2) for k, v in d.items()}
    t, s = by_code(table), by_code(g)
    if t == s:
        return None
    diff = sorted(set(t) ^ set(s))
    if diff:
        return f"Section G and the resolution's table name different accounts ({', '.join(diff[:4])}{'…' if len(diff) > 4 else ''}); the table is applied."
    moved = [k for k in t if abs(t[k] - s[k]) >= 0.5]
    return f"Section G and the resolution's table give different amounts for {', '.join(moved[:4])}; the table is applied."


def impacts(lines: list[dict]) -> dict:
    """What the resolution does to its funds, in plain terms."""
    new_money: Counter = Counter()
    for l in lines:
        if l.get("source") and l["delta"] > 0:
            new_money[l["source"]] += l["delta"]
    added = sum(l["delta"] for l in lines if l["changes"] == "appropriation" and l["delta"] > 0)
    moved_out = -sum(l["delta"] for l in lines if l["changes"] == "appropriation" and l["delta"] < 0)
    returned = -sum(l["delta"] for l in lines if l["changes"] == "revenue" and l["delta"] < 0)
    return {
        "spendingAdded": round(added, 2),
        "movedFromOtherLines": round(moved_out, 2),
        "newMoney": {k: round(v, 2) for k, v in new_money.items()},
        "revenueReduced": round(returned, 2),
        "funds": sorted({l["code"].split("-")[0] for l in lines}),
    }


def build() -> dict:
    baseline_doc = json.loads(BASELINE.read_text())
    baseline = {l["account"]: l for l in baseline_doc["lines"]}
    by_zero_key = {zero_key(c): c for c in baseline}
    operating_funds = {c.split("-")[0] for c in baseline}
    index = json.loads((MEETINGS / "fiscal-index.json").read_text())["meetings"]

    entries: list[dict] = []
    elsewhere: list[dict] = []
    not_adopted: list[dict] = []
    review: list[dict] = []
    for slug in sorted(index):
        doc = json.loads((MEETINGS / f"{slug}-fiscal.json").read_text())
        date = doc["meetingDate"]
        meeting_year = int(date[:4])
        if meeting_year != YEAR:
            continue
        for res in doc["resolutions"]:
            if not is_budget_change(res):
                continue
            vote = res.get("vote") or {}
            head = {"number": res.get("number"), "date": date, "title": res.get("title"), "category": res.get("category")}
            if vote.get("adopted") is not True:
                not_adopted.append({**head, "vote": vote.get("tag") or ("not recorded" if vote.get("adopted") is None else "not adopted")})
                continue
            kinds = {a["code"]: a["kind"] for a in (res.get("funding") or {}).get("accounts") or []}
            lines, why = lines_from_tables(res, kinds)
            g_lines, g_why = lines_from_section_g(res)
            notes: list[str] = []
            for ls in (lines, g_lines):
                for l in ls or []:
                    if l["code"] not in baseline and zero_key(l["code"]) in by_zero_key:
                        fixed = by_zero_key[zero_key(l["code"])]
                        note = f"It prints {l['code']}; read as the budget line {fixed}."
                        if note not in notes:
                            notes.append(note)
                        l["code"] = fixed
            if lines is not None:
                method = "resolution table"
                diff = compare(lines, g_lines)
                if diff:
                    notes.append(diff)
            elif g_lines is not None:
                method, lines = "section G", g_lines
                notes += [w for w in why if not w.startswith("The resolution prints no")]
            else:
                review.append({**head, "reasons": why + ([g_why] if g_why else [])})
                continue
            funds_touched = {l["code"].split("-")[0] for l in lines}
            if len(funds_touched) > 1:
                notes.append(f"It moves money between funds ({', '.join(sorted(funds_touched))}), so each fund's own change need not balance.")
            amends = AMENDS.search(res.get("title") or "")
            replaced = replaces(res)
            if amends and amends.group(1) != replaced:
                notes.append(f"It amends resolution {amends.group(1)}: check that the two are not counted twice.")
            if replaced:
                notes.append(f"It replaces the budget adjustments of resolution {replaced}.")
            year, stage = target_year(res, meeting_year)
            entry = {**head, "method": method, "lines": lines, "impact": impacts(lines),
                     **({"replaces": replaced} if replaced else {}),
                     **({"notes": notes} if notes else {})}
            if (year, stage) != (YEAR, "adopted"):
                elsewhere.append({**entry, "changesBudget": f"{year} {stage}"})
            else:
                entries.append(entry)

    # A resolution whose table replaces an earlier one's: drop the earlier one.
    replaced_by = {e["replaces"]: e["number"] for e in entries if e.get("replaces")}
    superseded = [{**e, "replacedBy": replaced_by[e["number"]]} for e in entries if e["number"] in replaced_by]
    entries = [e for e in entries if e["number"] not in replaced_by]
    dropped = {e["number"] for e in superseded}
    for e in entries:
        if e.get("replaces") in dropped:
            e["notes"] = [n + (" Its adjustments are not counted here." if n.startswith("It replaces") else "") for n in e["notes"]]

    # Apply to the baseline.
    accounts: dict[str, dict] = {}
    for e in entries:
        for l in e["lines"]:
            a = accounts.setdefault(l["code"], {
                "code": l["code"], "fund": l["code"].split("-")[0], "kind": l["kind"],
                "name": (baseline.get(l["code"]) or {}).get("name") or l.get("name"),
                "adopted": (baseline.get(l["code"]) or {}).get("adopted"),
                "inAdoptedBudget": l["code"] in baseline,
                "operatingFund": l["code"].split("-")[0] in operating_funds,
                "changes": [],
            })
            a["changes"].append({"number": e["number"], "date": e["date"], "delta": l["delta"]})
    issues: list[dict] = []
    for a in accounts.values():
        a["netChange"] = round(sum(c["delta"] for c in a["changes"]), 2)
        start = a["adopted"] if a["adopted"] is not None else 0.0
        a["amended"] = round(start + a["netChange"], 2)
        if not a["operatingFund"]:
            a["note"] = "Outside the operating budget (a capital project or other fund), so only what 2026 resolutions changed is shown, not the whole budget."
        elif a["kind"] == "appropriation" and a["amended"] < -0.5:
            issues.append({"code": a["code"], "issue": f"Its amended figure is below zero (${a['amended']:,.0f}): more was moved out than the adopted budget held."})
        elif not a["inAdoptedBudget"]:
            a["note"] = "Not a line in the 2026 adopted budget; starts at $0."

    funds: dict[str, dict] = {}
    for code, l in baseline.items():
        f = funds.setdefault(code.split("-")[0], {"fund": code.split("-")[0], "operating": True,
                                                   "adoptedAppropriations": 0.0, "adoptedRevenues": 0.0,
                                                   "appropriationChange": 0.0, "revenueChange": 0.0})
        if l["kind"] == "expenditure":
            f["adoptedAppropriations"] += l.get("adopted") or 0.0
        else:
            f["adoptedRevenues"] += l.get("adopted") or 0.0
    for a in accounts.values():
        f = funds.setdefault(a["fund"], {"fund": a["fund"], "operating": a["operatingFund"],
                                         "adoptedAppropriations": 0.0, "adoptedRevenues": 0.0,
                                         "appropriationChange": 0.0, "revenueChange": 0.0})
        f["appropriationChange" if a["kind"] == "appropriation" else "revenueChange"] += a["netChange"]
    for f in funds.values():
        for k in ("adoptedAppropriations", "adoptedRevenues", "appropriationChange", "revenueChange"):
            f[k] = round(f[k], 2)
        f["amendedAppropriations"] = round(f["adoptedAppropriations"] + f["appropriationChange"], 2)
        f["amendedRevenues"] = round(f["adoptedRevenues"] + f["revenueChange"], 2)

    by_method = Counter(e["method"] for e in entries)
    return {
        "year": YEAR,
        "note": "The 2026 adopted budget with every budget resolution the Town Board adopted in 2026 applied, line by line. "
                "Built by etl/build_budget_ledger.py from the meetings' fiscal companions. Unofficial: check a figure against the resolution before relying on it.",
        "baseline": {"title": baseline_doc["source"]["title"], "url": baseline_doc["source"]["url"],
                     "column": "adopted", "year": baseline_doc["columns"]["adopted"], "lines": len(baseline)},
        "through": sorted(index)[-1] if index else None,
        "counts": {
            "applied": len(entries), "byMethod": dict(by_method), "superseded": len(superseded), "otherBudgets": len(elsewhere),
            "needsReview": len(review), "notAdopted": len(not_adopted), "accountsChanged": len(accounts),
            "issues": len(issues),
        },
        "funds": sorted(funds.values(), key=lambda f: (not f["operating"], f["fund"])),
        "accounts": sorted(accounts.values(), key=lambda a: a["code"]),
        "resolutions": entries,
        "superseded": superseded,
        "otherBudgets": elsewhere,
        "needsReview": review,
        "notAdopted": not_adopted,
        "issues": issues,
    }


def main() -> None:
    doc = build()
    OUT.write_text(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    c = doc["counts"]
    print(f"wrote {OUT.relative_to(ROOT)}: {c['applied']} resolutions applied ({c['byMethod']}), "
          f"{c['otherBudgets']} to other years' budgets, {c['needsReview']} to review, "
          f"{c['notAdopted']} not adopted; {c['accountsChanged']} accounts, {c['issues']} issues")


if __name__ == "__main__":
    main()
