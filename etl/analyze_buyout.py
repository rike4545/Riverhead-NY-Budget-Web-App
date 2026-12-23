#!/usr/bin/env python3
"""Estimate the cost and potential savings of the Town's 2026 Voluntary
Retirement Incentive Program, grounded in the actual 2025 payroll.

Eligibility (from the executed agreements) is approximated from payroll fields:
  CSEA  — must retire into ERS as a fully vested Tier IV member. The ERS Tier IV
          membership window closed 12/31/2009, so we use CSEA employees hired on
          or before 2009 as the outer-bound eligible pool.
  PBA/SOA — must retire into PFRS with 20 years of NY law-enforcement service, so
          we use police-union employees hired on or before 2006.
These are UPPER bounds: actual eligibility also depends on age / retirement
eligibility, which payroll does not reveal, so the true pool is likely smaller.

Benefit amounts (as ratified — Town Board, July 2026; RiverheadLOCAL 7/9/2026):
  CSEA  — flat $12,500.
  PBA/SOA — $1,000 per year of service, plus a lump sum for up to 30 accrued
          sick days beyond the contract maximum, at the average of the
          employee's 2024, 2025, and 2026 base salary. We model the 30-day
          amount as an upper bound (a daily rate of avg-base/260); many
          members will have no excess accrual. 2026 base is projected from
          each employee's actual 2025 base using their union's confirmed
          2026 contract raise (PBA +2.5%, SOA +6%); 2024 base comes from the
          actual 2024 payroll where the employee is matched by name, and
          falls back to their 2025 base if no 2024 record is found.

Actual 2026 program (ratified 7/8/2026, RiverheadLOCAL 7/9/2026): 53
eligible — 29 CSEA, 18 PBA, 6 SOA — vs. the payroll-derived upper bound
below. Town estimate: $500K-$800K in savings, depending on uptake; all
vacated positions are expected to be refilled. Resignation letters due
9/1/2026, retirement by 10/1/2026.

Reads the committed slim payroll CSVs (etl/data/payroll/gross-earnings-*.csv),
so it runs in CI with no external files. Output committed as
web/public/data/buyout-analysis.json.

Usage: python etl/analyze_buyout.py
"""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SLIM_DIR = ROOT / "etl/data/payroll"
OUT = ROOT / "web/public/data/buyout-analysis.json"
SALARY_2025 = ROOT / "web/public/data/salary/authorized-2025.json"
RETIREES_2019 = ROOT / "etl/data/retirees-2019.json"
YEAR = 2026

# Confirmed 2026 across-the-board contract raise, used only to project each
# police employee's 2026 base for the sick-payout 3-year average below.
POLICE_2026_RATE = {"PBA": 0.025, "SOA": 0.060}

# The actual, ratified 2026 program (Town Board, 7/8/2026; RiverheadLOCAL 7/9/2026),
# for comparison against the payroll-derived upper-bound eligibility model below.
ACTUAL_PROGRAM = {
    "ratifiedDate": "2026-07-08",
    "eligible": {"csea": 29, "pba": 18, "soa": 6, "total": 53},
    "estimatedSavings": {"low": 500000, "high": 800000},
    "resignationLetterDeadline": "2026-09-01",
    "retirementDeadline": "2026-10-01",
    "allPositionsExpectedRefilled": True,
    "source": "RiverheadLOCAL, \"Riverhead approves voluntary retirement incentives for 53 eligible "
              "Town employees\" (7/9/2026), quoting Financial Administrator Jeannette DiPaola.",
    "note": "The Town declined to give a gross cost estimate pending actual uptake, and the fiscal "
            "impact statements attached to the resolutions were filed as \"no fiscal impact\" (not "
            "updated before the agenda packet went out) — so this savings range is the only official "
            "figure available. Our payroll-derived model below is an upper-bound estimate (78 eligible: "
            "54 CSEA + 24 police) built from hire-date proxies, since payroll doesn't reveal true "
            "retirement eligibility (age, etc.) — the real number came in well under that ceiling, as "
            "expected.",
}

# Retirements and backfill hires under the 2026 program happen in 2026, so a
# rookie replacing a retiree is hired at the 2026 step, not 2025's. authorized-2025.json
# (last actual payroll) is one year stale, and authorized-2026.json can't fill the gap
# either — as of its Jan 2026 snapshot no rookie has yet been hired into the entry step,
# so its "minimum" for a title is really a 1-2-year officer, not the true entry rate.
# These are the actual 2026 step values from the signed contracts (PBA Article XXXVI;
# SOA Article XXXII), used to override the stale entry/top figures for police ranks only.
POLICE_OFFICER_ENTRY_2026 = 53349.88  # PBA Academy rate, 2026
CONTRACT_TOP_2026 = {
    "Police Officer": 150350.66,       # PBA, 6th Year Officer, 2026
    "Detective Grade I": 172530.43,    # PBA, 2026
    "Detective Grade II": 168204.31,   # PBA, 2026
    "Detective Grade III": 161310.84,  # PBA, 2026
    "Sergeant": 185027.21,             # SOA, 2026
    "Detective Sergeant": 189691.78,   # SOA, 2026
    "Lieutenant": 198911.81,           # SOA, 2026
}


def step_backfill(eligible_list):
    """A more realistic replacement cost: refill each vacated job at the entry
    step for that title, using the actual authorized salary schedule (which
    carries every title's full range of steps). Where a title has only one
    holder we can't derive an entry step, so it's left out of this subtotal."""
    if not SALARY_2025.exists():
        return None
    recs = json.loads(SALARY_2025.read_text())["records"]
    entry = {}
    for r in recs:
        if r.get("isStipend") or r["annual"] < 1000:
            continue
        t = r["title"].lower()
        entry[t] = min(entry.get(t, r["annual"]), r["annual"])
    entry["police officer"] = POLICE_OFFICER_ENTRY_2026  # actual 2026 Academy rate, not stale 2025
    cur = repl = 0.0
    matched = 0
    for e in eligible_list:
        ent = entry.get(e["title"].lower())
        if ent and ent < e["base"]:
            cur += e["base"]
            repl += ent
            matched += 1
    police_entry = entry.get("police officer")
    return {
        "matched": matched,
        "currentBase": round(cur),
        "replacementAtEntryStep": round(repl),
        "annualSavings": round(cur - repl),
        "savedShare": round((cur - repl) / cur * 100) if cur else None,
        "policeOfficerEntryStep": round(police_entry) if police_entry else None,
    }


RANK_WORDS = ("sergeant", "lieutenant", "captain", "chief", "detective")


def is_ranked_police(title):
    """A ranked (supervisory / appointed) police title, as opposed to a rank-
    and-file Police Officer. Ranked vacancies are filled by promoting/appointing
    from below, not by hiring a rookie into that rank."""
    return any(w in (title or "").lower() for w in RANK_WORDS)


def police_ladder():
    """The police rank ladder with authorized top-of-rank salary and headcount,
    top to bottom, for illustrating the promotion chain."""
    if not SALARY_2025.exists():
        return None, None, None
    recs = json.loads(SALARY_2025.read_text())["records"]
    pol = [r for r in recs if r.get("group") == "Police" and not r.get("isStipend") and r["annual"] >= 1000]
    officer = [r["annual"] for r in pol if r["title"].strip().lower() == "police officer"]
    if not officer:
        return None, None, None
    # Contract-confirmed 2026 figures override the stale 2025 payroll snapshot for
    # PBA/SOA-covered ranks; Chief and Captain aren't in either CBA, so they keep
    # the payroll-derived (2025) top, the best figure available for them.
    officer_entry = round(POLICE_OFFICER_ENTRY_2026)
    officer_top = round(CONTRACT_TOP_2026["Police Officer"])
    order = ["Chief", "Captain", "Lieutenant", "Detective Sergeant", "Sergeant",
             "Detective Grade I", "Detective Grade II", "Detective Grade III", "Police Officer"]
    ladder = []
    for name in order:
        sal = [r["annual"] for r in pol if r["title"].strip() == name]
        if sal:
            top = CONTRACT_TOP_2026.get(name, max(sal))
            ladder.append({"rank": name, "top": round(top), "count": len(sal),
                           "isOfficer": name == "Police Officer"})
    return ladder, officer_entry, officer_top


def rank_top_for(title, ladder):
    """Map a retiree's police title to the authorized top-of-rank salary."""
    t = (title or "").lower()
    tops = {r["rank"]: r["top"] for r in ladder}
    if "lieutenant" in t:
        return tops.get("Lieutenant")
    if "captain" in t:
        return tops.get("Captain")
    if "chief" in t:
        return tops.get("Chief")
    if "detective sergeant" in t:
        return tops.get("Detective Sergeant")
    if "sergeant" in t:
        return tops.get("Sergeant")
    if "detective" in t:  # unspecified grade — use the top detective grade
        return tops.get("Detective Grade I")
    return None


def police_chain(police_eligible):
    """Model what a police retirement actually costs to backfill, respecting the
    rank structure. A rank-and-file Police Officer who retires is replaced by a
    rookie at the entry step. A RANKED retiree (sergeant, lieutenant, detective,
    …) is NOT replaced by a rookie of that rank — a senior officer is promoted up
    to fill it, that officer's seat is backfilled from below, and the chain ends
    with a rookie hired at the bottom. Every rank in between stays filled at its
    rank cost, so the net saving of the whole chain lands at the bottom: it is a
    top-step senior officer swapped for a rookie, NOT the retiree's rank salary
    swapped for a rookie. This deliberately UNDER-counts: if a newly promoted
    person starts at a lower step of the higher rank, the Town saves a bit more."""
    ladder, entry, top = police_ladder()
    if not ladder:
        return None
    officers = [e for e in police_eligible if not is_ranked_police(e["title"])]
    ranked = [e for e in police_eligible if is_ranked_police(e["title"])]

    # Rank-and-file: replaced by a rookie (never below zero — a few show partial-
    # year earnings under the entry rate).
    officer_saving = sum(max(0, e["base"] - entry) for e in officers)

    # Ranked: the chain terminates with a top-step officer replaced by a rookie,
    # so the real recurring saving is the same for every ranked retiree.
    per_ranked = top - entry
    ranked_saving = per_ranked * len(ranked)

    # The "naive" view, on the SAME authorized salary scale: assume a ranked
    # retirement simply sheds that rank's salary and drops in a rookie. This is
    # what the chain model corrects downward — the rank stays filled, so you
    # cannot actually pocket a lieutenant's or sergeant's whole salary.
    naive_ranked = sum(max(0, (rank_top_for(e["title"], ladder) or top) - entry) for e in ranked)
    rank_breakdown = {}
    for e in ranked:
        rt = rank_top_for(e["title"], ladder) or top
        key = e["title"]
        b = rank_breakdown.setdefault(key, {"count": 0, "rankTop": round(rt),
                                            "naivePer": round(max(0, rt - entry)),
                                            "chainPer": round(per_ranked)})
        b["count"] += 1

    return {
        "officerEntryStep": entry,
        "officerTopStep": top,
        "ladder": ladder,
        "officers": {"count": len(officers), "netSavings": round(officer_saving)},
        "ranked": {"count": len(ranked), "perRetiree": round(per_ranked),
                   "chainSavings": round(ranked_saving),
                   "naiveSavings": round(naive_ranked),
                   "correction": round(naive_ranked - ranked_saving),
                   "byRank": [dict(title=k, **v) for k, v in
                              sorted(rank_breakdown.items(), key=lambda x: -x[1]["rankTop"])]},
        "totalNetSavings": round(officer_saving + ranked_saving),
        "example": {
            "title": "A retiring sergeant",
            "steps": [
                f"A sergeant retires (top-step sergeant costs the Town about ${CONTRACT_TOP_2026['Sergeant']:,.0f}).",
                f"A top-step police officer (about ${top:,.0f}) is promoted into the sergeant seat — that seat stays filled, at a sergeant's cost.",
                f"The officer's now-empty seat is filled by a rookie at the ${entry:,.0f} entry step.",
            ],
            "beforeCost": round(CONTRACT_TOP_2026["Sergeant"] + top),
            "afterCost": round(CONTRACT_TOP_2026["Sergeant"] + entry),
            "netSaving": round(top - entry),
            "naiveClaim": round(CONTRACT_TOP_2026["Sergeant"] - entry),
        },
        "why": (
            "For ranked police jobs the Town must keep the rank filled, so a retirement doesn't remove that "
            "salary — it triggers a promotion chain. The only seat that actually gets cheaper is the one at the "
            "bottom, where a senior officer's departure (via promotion) is backfilled by a rookie. So the real "
            "recurring saving from a ranked retirement is a top-step officer (~$%s) minus a rookie ($%s) = about "
            "$%s per retirement — not the retiree's own rank salary minus a rookie. Rank-and-file officer "
            "retirements are the simple case: a rookie directly replaces them. (This is conservative: if the "
            "newly promoted people start at lower steps of their higher ranks, the Town saves somewhat more.)"
        ) % (f"{top:,}", f"{entry:,}", f"{top - entry:,}"),
    }


def retirements_2019():
    if not RETIREES_2019.exists():
        return None
    d = json.loads(RETIREES_2019.read_text())
    return {"count": d["count"], "byUnion": d["byUnion"],
            "cseaCount": d["byUnion"].get("CSE", 0),
            "retirees": d["retirees"]}


def load(year):
    """Active employees for a payroll year, from the committed slim CSV.

    This used to read the original .xls with xlrd, defaulting to a path under a
    developer's Downloads folder, which kept the script out of CI. The slim CSV
    now carries the workbook's Position Status, so the Active-only filter that
    the eligibility model depends on survives the conversion — without it the
    424 active employees would be joined by 364 retired, terminated, on-leave
    and deceased ones.
    """
    path = SLIM_DIR / f"gross-earnings-{year}.csv"
    rows = []
    with path.open(encoding="utf-8", newline="") as fh:
        for r in csv.DictReader(fh):
            name = (r.get("name") or "").strip()
            if not name or name.lower() == "payroll name":
                continue
            if (r.get("status") or "").strip() != "Active":
                continue
            hy = (r.get("hire_year") or "").strip()
            if not hy:
                continue
            try:
                hire = int(float(hy))
            except ValueError:
                continue
            rows.append({
                "name": name,
                "title": (r.get("title") or "").strip(),
                "union": (r.get("union") or "").strip(),
                "hire": hire,
                "base": float(r.get("regular") or 0),
            })
    return rows


def build(year=2025, prior_year=2024):
    active = load(year)
    csea = [e for e in active if e["union"] == "CSE" and e["hire"] <= 2009]
    police = [e for e in active if e["union"] in ("PBA", "SOA") and e["hire"] <= 2006]
    eligible = csea + police

    def avg(g, key="base"):
        return round(sum(e[key] for e in g) / len(g), 2) if g else 0

    # 3-year average base (2024, 2025, 2026) for the sick-day payout, per the ratified
    # agreements. 2025 is each employee's actual base from the primary xls; 2024 is their
    # actual base from the prior-year xls if available (falls back to 2025 if no match by
    # name); 2026 is projected from 2025 using their union's confirmed contract raise.
    base_2024_by_name = {r["name"]: r["base"] for r in load(prior_year)} if prior_year else {}

    def sick_base_3yr_avg(e):
        b2025 = e["base"]
        b2024 = base_2024_by_name.get(e["name"], b2025)
        b2026 = b2025 * (1 + POLICE_2026_RATE.get(e["union"], 0))
        return (b2024 + b2025 + b2026) / 3

    csea_inc_each = 12500
    police_service = sum(1000 * (YEAR - e["hire"]) for e in police)
    police_sick_max = sum(30 * (sick_base_3yr_avg(e) / 260) for e in police)
    police_inc_total_max = police_service + police_sick_max
    onetime_max = len(csea) * csea_inc_each + police_inc_total_max

    total_base = sum(e["base"] for e in eligible)
    avg_base = total_base / len(eligible) if eligible else 0

    # Participation x refill scenarios (proportional pool; sick payout at max)
    scenarios = []
    for up in (0.15, 0.30, 0.50, 1.00):
        nc, nppd = round(len(csea) * up), round(len(police) * up)
        cs, po = csea[:nc], police[:nppd]
        onetime = nc * csea_inc_each + sum(1000 * (YEAR - e["hire"]) for e in po) + sum(30 * sick_base_3yr_avg(e) / 260 for e in po)
        base_vac = sum(e["base"] for e in cs + po)
        scenarios.append({
            "uptakePct": int(up * 100),
            "retirees": nc + nppd,
            "oneTimeCost": round(onetime),
            "baseVacatedPerYear": round(base_vac),
            "annualSavings_refillSameCost": 0,
            "annualSavings_refill80": round(base_vac * 0.20),
            "annualSavings_holdVacant": round(base_vac),
        })

    police_inc_each_avg = police_inc_total_max / len(police) if police else 0

    # Labeled list of currently-eligible employees (2026 program). Anyone who
    # took the 2019 incentive retired in 2019-2020 and is therefore absent from
    # this 2025 active roster, so they cannot appear here — no double-counting.
    def emp(e, program):
        yos = YEAR - e["hire"]
        incentive = 12500 if program == "CSEA" else 1000 * yos
        return {"name": e["name"], "title": e.get("title") or "", "union": e["union"],
                "program": program, "hireYear": e["hire"], "yearsService": yos,
                "base": round(e["base"]), "estIncentive": round(incentive)}
    eligible_list = ([emp(e, "CSEA") for e in csea] + [emp(e, "Police") for e in police])
    eligible_list.sort(key=lambda x: (x["program"], -x["yearsService"], x["name"]))

    backfill = step_backfill(eligible_list)
    police_eligible_list = [e for e in eligible_list if e["program"] == "Police"]
    chain = police_chain(police_eligible_list)
    ret2019 = retirements_2019()

    # No one who retired in the 2019 program can be in the 2026 active pool.
    if ret2019:
        elig_names = {e["name"] for e in eligible_list}
        overlap = [r["name"] for r in ret2019["retirees"] if r["name"] in elig_names]
        # A real check, not an assert: python -O strips asserts.
        if overlap:
            raise ValueError(f"2019 retirees appear in 2026 eligible list: {overlap}")

    payload = {
        "program": "2026 Voluntary Retirement Incentive Program",
        "basedOn": "Town of Riverhead 2025 Gross Earnings report (active employees, hire dates)",
        "actualProgram": ACTUAL_PROGRAM,
        "eligibility": {
            "csea": {"count": len(csea), "avgYearsService": round(avg(csea, "hire") and (YEAR - avg(csea, "hire")), 1) if csea else 0,
                     "avgBase": avg(csea), "totalBase": round(sum(e["base"] for e in csea))},
            "police": {"count": len(police), "avgYearsService": round((YEAR - avg(police, "hire")), 1) if police else 0,
                       "avgBase": avg(police), "totalBase": round(sum(e["base"] for e in police))},
            "totalCount": len(eligible),
            "totalAnnualBase": round(total_base),
        },
        "oneTimeCostMax": round(onetime_max),
        "oneTimeBreakdown": {
            "cseaTotal": len(csea) * csea_inc_each,
            "policeServicePay": round(police_service),
            "policeSickDayMax": round(police_sick_max),
        },
        "perRetiree": {
            "cseaIncentive": csea_inc_each,
            "cseaAvgBase": avg(csea),
            "policeAvgIncentive": round(police_inc_each_avg),
            "policeAvgBase": avg(police),
            "avgBaseAllEligible": round(avg_base),
        },
        "breakEvenYears_refill80": {
            "csea": round(csea_inc_each / (avg(csea) * 0.20), 1) if avg(csea) else None,
            "police": round(police_inc_each_avg / (avg(police) * 0.20), 1) if avg(police) else None,
        },
        "scenarios": scenarios,
        "realisticBackfill": backfill,
        "policeChain": chain,
        "retireeHealthcare": {
            "opebLiability2023": 152597117,
            "annualBenefitPayments2023": 3552558,
            "retireesReceivingBenefits": 211,
            "activeEmployees": 306,
            "perRetireeAnnualEstimate": round(3552558 / 211),
            "source": "Town of Riverhead 2023 Audited Basic Financial Statements (OPEB note).",
            "why": (
                "Retirees keep Town-subsidized health coverage for life (an 'OPEB' cost). The Town already carries a "
                "$152.6M retiree-health liability and paid $3.6M in 2023 for 211 retirees' health — roughly $17,000 "
                "each. The cost/savings figures on this page count SALARY only and do not net out retiree health. "
                "Two effects reduce the salary savings: (1) the buyout pulls each retiree's ~$17k/yr health cost "
                "forward, and (2) if the job is refilled, the Town then pays health for BOTH the retiree AND the new "
                "active employee — so healthcare spending for that position can nearly double even as salary falls. "
                "The 2019 CSEA incentive was itself a retiree-health benefit (48 months of premiums), which shows how "
                "large this cost is. Net savings are therefore smaller than the salary-only numbers above; a full "
                "accounting would subtract roughly $17k per year for each additional retiree."
            ),
        },
        "retirements2019": ret2019,
        "eligibleEmployees": eligible_list,
        "compare2019": {
            "note": "The Town ran an earlier retirement incentive in 2019 (the '2019 Voluntary Retirement Incentive "
                    "Program,' ratified as resolution 2019-538). It was structured very differently, and anyone who "
                    "took it retired by December 31, 2019 — so they are not in the 2025 payroll and cannot take the "
                    "2026 program.",
            "rows": [
                {"item": "Who it covered",
                 "y2019": "CSEA bargaining unit only (Local 1000, Riverhead Unit #852).",
                 "y2026": "CSEA and the police unions (PBA and SOA)."},
                {"item": "The benefit",
                 "y2019": "Continued health insurance: the Town pays family-plan premiums in full for 48 months after retirement (or $600/month for 48 months for employees on individual plans).",
                 "y2026": "Cash: CSEA $12,500 flat; police $1,000 per year of service plus a payout for up to 30 accrued sick days."},
                {"item": "Cost pattern",
                 "y2019": "A recurring cost spread over four years of premiums after each retirement.",
                 "y2026": "A one-time lump sum at retirement."},
                {"item": "Who qualified",
                 "y2019": "Full-time CSEA members employed as of July 2, 2019 who could retire into NYS ERS with no age- or service-related pension reduction (an unreduced, full pension).",
                 "y2026": "CSEA members retiring into ERS as fully vested Tier IV; police retiring into PFRS with 20 years of service."},
                {"item": "Estimated eligible",
                 "y2019": "About 15-20 CSEA members (Town/union estimate); payroll records show 9 CSEA employees actually retired during 2019.",
                 "y2026": "About 54 CSEA + 24 police (upper bound from hire date and union)."},
                {"item": "Deadlines",
                 "y2019": "Notify by Sept 5, 2019; retire on or before Dec 31, 2019.",
                 "y2026": "Elect by Sept 1, 2026."},
                {"item": "Stated fiscal impact",
                 "y2019": "The Town's fiscal-impact statement said the cost could be absorbed within the existing annual budget (no separate multi-year cost was disclosed).",
                 "y2026": "See the cost model above."},
            ],
            "sources": [
                "Town of Riverhead Resolution 2019-538 — CSEA Retirement Incentive MOA (July 9, 2019 agenda packet)",
                "riverheadlocal.com/2019/07/10/town-union-reach-deal-on-retirement-incentives",
                "riverheadlocal.com/2019/07/02/town-settles-csea-labor-contract",
            ],
        },
        "reconciliation": (
            "Eligibility for 2026 is drawn only from employees still ACTIVE in the 2025 payroll (424 active "
            "employees). The 9 CSEA employees who retired during 2019 are no longer on the payroll, and a name-by-name "
            "check confirms none of them appear in the 2026 eligible list — so no one is counted in both programs."
        ),
        "assumptions": [
            "Eligible pool is an upper bound from hire date and union; actual eligibility also requires age / retirement eligibility, so fewer people likely qualify.",
            "The scenarios were set before the September 1, 2026 election deadline, when no one knew how many would take it, so they show 15%, 30%, 50%, and 100% uptake. The Town's own count is ten: three CSEA members and seven PBA members (Resolution 2026-996).",
            "These figures count SALARY only. They do not net out retiree healthcare (OPEB): each new retiree keeps Town-paid health for life (~$17k/yr), which the buyout pulls forward, and a refilled position then carries both retiree and new-active health coverage. See the retiree-healthcare section — net savings are smaller than the salary numbers shown.",
            "The step-based backfill assumes each vacated role is filled by a NEW HIRE at the entry step. In practice a retirement may instead trigger a promotion (an existing employee moves up and gets a raise, which reduces the net saving), a lateral transfer (the vacancy simply moves to another role), or elimination/restructuring of the position (which increases the saving). For ranked jobs like police, a retiring sergeant is not replaced by a rookie sergeant — a senior officer is promoted and the rookie is hired at the bottom of the chain, so the real saving lands there.",
            "The police sick-day payout is modeled at its 30-day maximum; many members have no excess accrual, so police cost is likely lower.",
            "Accrued leave payouts owed at any separation are not counted as incentive cost (they are owed regardless of the buyout).",
        ],
        "verdict": (
            "Now that the program is ratified, the Town says all vacated positions ARE expected to be refilled — "
            "so the refill scenarios below are the realistic case, not the hold-vacant one. The one-time incentive "
            "is small next to the salaries: about $12,500 per CSEA retiree and "
            f"~${round(police_inc_each_avg):,} per police retiree (our upper-bound model's average; the actual 53 "
            f"eligible employees' figure may differ), against average base salaries of "
            f"${avg(csea):,.0f} (CSEA) and ${avg(police):,.0f} (police). If positions are refilled at a lower "
            "starting step, the incentive is typically recovered within ~1-2 years and the Town saves every year "
            "after. The Town's own estimate — $500K-$800K, depending on uptake among the actual 53 eligible "
            "employees — sits within the range our participation scenarios below would predict. "
            "One large caveat: these are salary figures. They do not subtract retiree healthcare, which the Town pays "
            "for life (~$17k/yr per retiree) and the buyout pulls forward — so the true net savings are smaller than "
            "the salary numbers suggest."
        ),
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=1))
    print(f"buyout-analysis.json written.")
    print(f"  Eligible (upper bound): {len(csea)} CSEA + {len(police)} police = {len(eligible)}")
    print(f"  Annual base of eligible: ${total_base:,.0f}")
    print(f"  One-time cost if all participate (max): ${onetime_max:,.0f}")
    print(f"  Break-even @80% refill: CSEA {payload['breakEvenYears_refill80']['csea']}y, police {payload['breakEvenYears_refill80']['police']}y")


if __name__ == "__main__":
    build()
