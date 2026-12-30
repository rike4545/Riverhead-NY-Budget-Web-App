#!/usr/bin/env python3
"""Build a transparent, assumption-driven 2027 budget PREDICTION, line by line.

This is a MODEL, not the Town's budget. It starts from the 2026 Adopted Budget
line items (etl-parsed into web/public/data/subaccounts/) and grows each line by
a per-category rate. The rates are calibrated to the actual 2024->2026 trend in
each category and to the Town's own stated cost drivers (contractual raises and,
above all, rising health-insurance and pension costs), then rounded to round,
legible assumptions a resident can second-guess.

Every line's predicted change is therefore explainable: predicted 2027 =
2026 adopted x (1 + the rate for that line's category). We publish the rates,
the recent trend that motivates each one, and the full line-by-line result.

Outputs (committed):
  web/public/data/budget-2027-prediction.json   summary: assumptions, totals,
                                                by category, by fund, top movers
  web/public/data/budget-2027-lines.json        every line item, fetched at runtime
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SUB = ROOT / "web/public/data/subaccounts"
PAYROLL_SUMMARY = ROOT / "web/public/data/payroll/summary.json"
PAYROLL_RECORDS = ROOT / "web/public/data/payroll/records.json"
OUT_SUMMARY = ROOT / "web/public/data/budget-2027-prediction.json"
OUT_LINES = ROOT / "web/public/data/budget-2027-lines.json"
TAX_CAP = ROOT / "web/public/data/tax-cap.json"

# The unassigned General Fund balance at the end of 2025, as the independent audit
# reports it: the spendable cushion. web/lib/audits.ts carries the same figure, and
# web/scripts/verify-audits.mjs checks it against the page of the audit it is on.
UNASSIGNED_2025_AUDITED = 28_829_513


def override_budgets():
    """Budget years the Town Board adopted a tax-cap override law for, from the cap record."""
    status = json.loads(TAX_CAP.read_text())["capStatus"]
    years = [int(c["year"]) for c in status if c["status"] == "over-with-law"]
    return ", ".join(map(str, years[:-1])) + " and " + str(years[-1]) if len(years) > 1 else "".join(map(str, years))

# CSEA Article 15(2) (Wages), fully executed 2026-2029 CBA: each year is a % step increase
# PLUS a flat, non-recurring dollar amount added to every step — and that dollar amount
# carries forward into the base every later year's % is computed from. A flat $1,000 is a much
# bigger raise for a $45k CSEA base salary than for a $90k one, so the headline "%" alone
# understates the true rate; we convert it to an effective % using the union's actual average
# base pay (compounding the dollar adjustments forward year over year).
CSEA_WAGE_TERMS = {
    2026: {"pctStep": 0.020, "flatAdj": 1500},
    2027: {"pctStep": 0.025, "flatAdj": 1000},
    2028: {"pctStep": 0.030, "flatAdj": 500},
    2029: {"pctStep": 0.035, "flatAdj": 0},
}


def csea_effective_rates():
    """Simulate CSEA's Article 15(2) formula forward from actual average CSEA base pay to
    get each year's true effective raise (step % + flat $ as a % of that year's base)."""
    records = json.loads(PAYROLL_RECORDS.read_text())["records"]
    latest_year = max(r["y"] for r in records if r["u"] == "CSE")
    base_pool = [r["r"] for r in records if r["y"] == latest_year and r["u"] == "CSE" and r["r"] > 0]
    starting_base = sum(base_pool) / len(base_pool)
    effective = {}
    base = starting_base
    for year, terms in sorted(CSEA_WAGE_TERMS.items()):
        new_base = base * (1 + terms["pctStep"]) + terms["flatAdj"]
        effective[year] = new_base / base - 1
        base = new_base
    return effective, latest_year, starting_base


CSEA_EFFECTIVE_RATES, CSEA_PAYROLL_YEAR, CSEA_STARTING_BASE = csea_effective_rates()

# The PBA and SOA 2027-2030 stipulations, adopted November 17, 2026 (Resolutions
# 2026-1020 and 2026-1021): every salary step rises 3.75% a year, and 2027
# salaries also gain $500 under the body-camera agreement (the schedules in
# that meeting's agenda packet, pages 205 and 209; web/lib/police-stipulations-2027.ts).
POLICE_2027_RAISE = 0.0375
POLICE_2027_BODYCAM = 500


def police_effective_2027(union: str) -> tuple[float, float]:
    """3.75% plus $500, as a share of the unit's average base pay in the latest payroll year."""
    records = json.loads(PAYROLL_RECORDS.read_text())["records"]
    latest_year = max(r["y"] for r in records if r["u"] == union)
    pool = [r["r"] for r in records if r["y"] == latest_year and r["u"] == union and r["r"] > 0]
    base = sum(pool) / len(pool)
    return POLICE_2027_RAISE + POLICE_2027_BODYCAM / base, base


PBA_2027, PBA_BASE = police_effective_2027("PBA")
SOA_2027, SOA_BASE = police_effective_2027("SOA")

# Each Riverhead bargaining unit's actual negotiated raises, by contract. Where the
# contract doesn't cover 2027, "rate2027" is left None and computed as that union's own
# trailing geometric-average annual raise (a placeholder until a successor CBA is public).
UNION_CONTRACTS = {
    "CSE": {
        "label": "CSEA",
        "term": "2026–2029 CBA",
        "rates": CSEA_EFFECTIVE_RATES,
        "known2027": True,
        "source": f"Fully executed 2026–2029 CSEA Agreement, Article 15(2) (Wages), signed 12/6/2025. "
                  f"Each year is a step % PLUS a flat, non-recurring dollar add-on that compounds into "
                  f"later years' base (2%+$1,500 in 2026, 2.5%+$1,000 in 2027, 3%+$500 in 2028, 3.5% in "
                  f"2029) — converted here to an effective % using {CSEA_PAYROLL_YEAR} actual average CSEA "
                  f"base pay (${CSEA_STARTING_BASE:,.0f}), so the flat dollars are properly weighted "
                  f"rather than ignored.",
    },
    "PBA": {
        "label": "PBA",
        "term": "2027–2030 stipulation (Resolution 2026-1020, adopted 11/17/2026)",
        "rates": {2023: 0.060, 2024: 0.025, 2025: 0.025, 2026: 0.025, 2027: PBA_2027},
        "known2027": True,
        "source": f"PBA stipulation adopted by the Town Board on 11/17/2026 (Resolution 2026-1020): its "
                  f"salary schedule raises every step 3.75% a year from 2027 to 2030, with $500 added to "
                  f"2027 salaries for the body-camera agreement. Converted here to an effective 2027 rate "
                  f"using average PBA base pay (${PBA_BASE:,.0f}). Earlier terms: signed PBA MOA, "
                  f"Article XXXVII (Salaries), 7/25/2023.",
    },
    "SOA": {
        "label": "SOA",
        "term": "2027–2030 stipulation (Resolution 2026-1021, adopted 11/17/2026)",
        "rates": {2023: 0.060, 2024: 0.020, 2025: 0.040, 2026: 0.060, 2027: SOA_2027},
        "known2027": True,
        "source": f"SOA stipulation adopted by the Town Board on 11/17/2026 (Resolution 2026-1021): the "
                  f"same terms as the PBA's, 3.75% a year from 2027 to 2030 plus $500 on 2027 salaries. "
                  f"Converted here to an effective 2027 rate using average SOA base pay (${SOA_BASE:,.0f}). "
                  f"Earlier terms: signed SOA MOA, Article XXXII (Salaries), 12/12/2023.",
    },
}
NON_UNION_RATE = 0.03  # no CBA governs these (management/confidential, elected, temp); general trend

# NY's tax cap law excludes the portion of pension-cost growth driven by the retirement
# systems' own average actuarial contribution rate rising more than 2 percentage points
# year over year (State Comptroller's Real Property Tax Cap guidance). NYSLRS announced
# the SFY 2026-27 employer rates in September 2025: ERS (covers CSEA) 16.5% -> 17.6%
# (+1.1 pts, under the 2-pt threshold, no exclusion); PFRS (covers PBA/SOA) 33.7% -> 36.5%
# (+2.8 pts, clears the threshold by 0.8 pts).
# Source: OSC, "NYSLRS Announces Employer Contribution Rates for SFY 2026-27" (9/2025).
ERS_RATE_INCREASE_PTS = 17.6 - 16.5
PFRS_RATE_INCREASE_PTS = 36.5 - 33.7
CAP_EXCLUSION_THRESHOLD_PTS = 2.0


def pension_exclusion_estimate():
    """Estimate the legally excludable pension-cost levy: (rate increase beyond the 2-point
    threshold) x the payroll base covered by that retirement system. Uses actual PBA+SOA
    (PFRS) and CSEA (ERS) payroll as a stand-in for the state's "estimated salary base" —
    the Town's actual ERS/PFRS billing detail would give a more precise figure."""
    payroll = json.loads(PAYROLL_SUMMARY.read_text())
    latest = max(payroll["yearSummaries"], key=lambda y: y["year"])
    shares = {row["union"]: row["gross"] for row in latest["byUnion"]}
    pfrs_base = shares.get("PBA", 0.0) + shares.get("SOA", 0.0)
    ers_base = shares.get("CSE", 0.0)

    pfrs_excess_pts = max(0.0, PFRS_RATE_INCREASE_PTS - CAP_EXCLUSION_THRESHOLD_PTS)
    ers_excess_pts = max(0.0, ERS_RATE_INCREASE_PTS - CAP_EXCLUSION_THRESHOLD_PTS)
    pfrs_exclusion = pfrs_excess_pts / 100 * pfrs_base
    ers_exclusion = ers_excess_pts / 100 * ers_base

    return {
        "totalEstimate": round(pfrs_exclusion + ers_exclusion),
        "pfrsRateIncreasePts": round(PFRS_RATE_INCREASE_PTS, 1),
        "ersRateIncreasePts": round(ERS_RATE_INCREASE_PTS, 1),
        "pfrsExcessPts": round(pfrs_excess_pts, 1),
        "pfrsExclusionEstimate": round(pfrs_exclusion),
        "ersExclusionEstimate": round(ers_exclusion),
        "payrollYear": latest["year"],
        "source": "OSC, “NYSLRS Announces Employer Contribution Rates for SFY 2026-27” (9/2025): "
                  "ERS 16.5%→17.6% (+1.1 pts, no exclusion — under the 2-pt threshold); PFRS "
                  "33.7%→36.5% (+2.8 pts, 0.8 pts over the threshold, so a real exclusion applies). "
                  "Estimate uses actual PBA+SOA payroll as a stand-in for the state's “estimated "
                  "salary base” — the Town's own ERS/PFRS billing detail would be more precise.",
    }


def _geometric_avg_rate(rates: dict) -> float:
    product = 1.0
    for r in rates.values():
        product *= 1 + r
    return product ** (1 / len(rates)) - 1


def personal_services_rate():
    """Payroll-weighted blend of each union's actual 2027 contract rate (or, for unions
    between contracts, their own trailing average as a placeholder), weighted by each
    group's share of the latest year's actual Town payroll."""
    payroll = json.loads(PAYROLL_SUMMARY.read_text())
    latest = max(payroll["yearSummaries"], key=lambda y: y["year"])
    shares = {row["union"]: row["gross"] for row in latest["byUnion"]}
    total = sum(shares.values())

    breakdown = []
    blended = 0.0
    for code, c in UNION_CONTRACTS.items():
        rate = c["rates"][2027] if c["known2027"] else _geometric_avg_rate(c["rates"])
        weight = shares.get(code, 0.0) / total
        blended += weight * rate
        breakdown.append({
            "union": c["label"], "payrollSharePct": round(weight * 100, 1),
            "ratePct": round(rate * 100, 2), "known2027": c["known2027"],
            "term": c["term"], "source": c["source"],
        })
    other_weight = sum(g for u, g in shares.items() if u not in UNION_CONTRACTS) / total
    blended += other_weight * NON_UNION_RATE
    breakdown.append({
        "union": "Non-union / other (management-confidential, elected, temporary, unspecified)",
        "payrollSharePct": round(other_weight * 100, 1), "ratePct": round(NON_UNION_RATE * 100, 2),
        "known2027": False, "term": None, "source": "No CBA covers these positions.",
    })
    why = (
        "Payroll-weighted blend of each Riverhead bargaining unit's own 2027 terms: CSEA gets its "
        f"contractual {round(UNION_CONTRACTS['CSE']['rates'][2027] * 100, 1)}% (2026–2029 CBA). PBA and SOA "
        f"get their contractual {round(PBA_2027 * 100, 2)}% and {round(SOA_2027 * 100, 2)}% (3.75% plus $500, "
        "from the 2027–2030 stipulations the Board adopted on November 17, 2026). Non-union staff use "
        f"a general {round(NON_UNION_RATE * 100, 1)}% trend assumption. Weighted by each group's share of "
        f"{latest['year']} actual Town payroll. Full breakdown below."
    )
    return blended, why, breakdown, latest["year"]


PS_RATE, PS_WHY, UNION_BREAKDOWN, PAYROLL_YEAR = personal_services_rate()

# Per-category annual growth applied to every 2026 line. Each rate is a rounded,
# defensible read of the recent trend + known 2027 drivers; the recentTrend is
# the actual 2024->2026 change we measured, shown so readers can judge the rate.
ASSUMPTIONS = {
    "Personal Services": {
        "rate": PS_RATE,
        "recentTrend": "+11.3% over 2024–2026 (~5.5%/yr)",
        "why": PS_WHY,
    },
    "Employee Benefits": {
        "rate": 0.080,
        "recentTrend": "+15.5% over 2024–2026 (~7.5%/yr) — the fastest-growing category",
        "why": "Health-insurance premiums and NYS retirement (ERS/PFRS) contributions keep "
               "climbing; the Town itself named these as the main driver of recent increases. "
               "A wave of buyout retirements also adds lifetime retiree-health (OPEB) cost.",
    },
    "Contractual": {
        "rate": 0.035,
        "recentTrend": "+8.5% over 2024–2026 (~4.2%/yr)",
        "why": "General inflation on services, utilities, fuel, and insurance the Town buys.",
    },
    "Equipment & Capital Outlay": {
        "rate": 0.030,
        "recentTrend": "+7.1% over 2024–2026 (~3.5%/yr)",
        "why": "Vehicle and equipment costs rise with inflation; capital timing is lumpy year to year.",
    },
    "Interfund / Transfers": {
        "rate": 0.030,
        "recentTrend": "+11.5% over 2024–2026 (~5.6%/yr)",
        "why": "Transfers between funds are policy choices; we hold near inflation absent a stated plan.",
    },
    "Other": {
        "rate": 0.000,
        "recentTrend": "−6.6% over 2024–2026",
        "why": "Contingency and reserve contributions, held flat because they are policy choices "
               "rather than trends. The debt-service lines that used to sit in this bucket no "
               "longer take a trend rate at all — they follow the Town's own published repayment "
               "schedule. See below.",
    },
}
DEFAULT_RATE = 0.03

# Debt service is not a trend, it is a contract. The 2025 Annual Financial Report
# prints the exact bond repayment schedule year by year (p.144-146), so serial-bond
# lines take the schedule's own rate of change instead of an assumption.
#
# Using the *rate* rather than the schedule's dollars on purpose: the Town budgets
# principal almost exactly to schedule ($5,961,400 appropriated against $5,961,040
# scheduled for 2026, a $360 difference) but carries roughly 30% more interest than
# scheduled. Applying the rate preserves whatever cushion the Town builds in rather
# than quietly stripping it out.
BOND_SCHEDULE = {
    "source": "Town of Riverhead 2025 Annual Financial Report, Bond Repayment schedule, p.144-146",
    "principal2026": 5_961_040, "principal2027": 5_845_778,
    "interest2026": 1_287_124, "interest2027": 1_036_167,
}
BOND_PRINCIPAL_RATE = BOND_SCHEDULE["principal2027"] / BOND_SCHEDULE["principal2026"] - 1
BOND_INTEREST_RATE = BOND_SCHEDULE["interest2027"] / BOND_SCHEDULE["interest2026"] - 1


def rate_for(line):
    """Per-line growth rate: the published schedule for serial-bond debt service,
    the category assumption for everything else.

    Account codes carry the NY Uniform System of Accounts function in segment 3 and
    the object in segment 4: 9710-600 is serial-bond principal, 9710-700 is its
    interest. 9730 (bond anticipation notes) is deliberately left on the category
    rate — both of Riverhead's BANs matured during 2026 and what replaces them is
    a Board decision, not a schedule. That uncertainty is reported, not modeled.
    """
    parts = line["account"].split("-")
    if len(parts) > 3 and parts[2] == "9710":
        if parts[3] == "600":
            return BOND_PRINCIPAL_RATE
        if parts[3] == "700":
            return BOND_INTEREST_RATE
    return ASSUMPTIONS.get(line["category"], {}).get("rate", DEFAULT_RATE)

# Levy estimate assumption: non-property-tax revenue (state aid, fees, grants,
# reserves) grows modestly and the property-tax levy balances the rest.
NONLEVY_REVENUE_GROWTH = 0.02


def load_lines():
    idx = json.loads((SUB / "index.json").read_text())
    fund_names = {f["code"]: f["name"] for f in idx["funds"]}
    lines = []
    for f in idx["funds"]:
        p = SUB / f"{f['code']}.json"
        if not p.exists():
            continue
        fund = json.loads(p.read_text())
        for dept in fund["departments"]:
            for it in dept["lineItems"]:
                hist = {str(h["year"]): h["value"] for h in it.get("history", [])}
                v2026 = hist.get("2026")
                if v2026 is None:
                    continue
                lines.append({
                    "fundCode": fund["code"],
                    "fund": fund_names.get(fund["code"], fund["code"]),
                    "dept": dept["name"],
                    "account": it["account"],
                    "name": it["name"],
                    "category": it["category"],
                    "v2025": hist.get("2025"),
                    "v2026": v2026,
                })
    return lines


def build():
    lines = load_lines()
    total_2026 = total_2027 = 0.0
    by_cat = {}
    by_fund = {}
    out_lines = []
    for ln in lines:
        cat = ln["category"]
        rate = rate_for(ln)
        v26 = ln["v2026"]
        v27 = round(v26 * (1 + rate))
        delta = v27 - v26
        total_2026 += v26
        total_2027 += v27
        c = by_cat.setdefault(cat, {"v2026": 0.0, "v2027": 0.0, "count": 0})
        c["v2026"] += v26; c["v2027"] += v27; c["count"] += 1
        fk = ln["fundCode"]
        fu = by_fund.setdefault(fk, {"fund": ln["fund"], "v2026": 0.0, "v2027": 0.0})
        fu["v2026"] += v26; fu["v2027"] += v27
        out_lines.append({**ln, "rate": rate, "v2027": v27, "delta": delta,
                          "pct": round((v27 / v26 - 1) * 100, 1) if v26 else None})

    # Levy pressure estimate (2026 town-wide appropriations vs levy from all-funds).
    APPROP_2026 = 121110904
    LEVY_2026 = 65343939
    nonlevy_2026 = APPROP_2026 - LEVY_2026
    approp_2027 = round(total_2027)          # our modeled appropriations
    nonlevy_2027 = round(nonlevy_2026 * (1 + NONLEVY_REVENUE_GROWTH))
    levy_2027 = approp_2027 - nonlevy_2027
    levy_increase_pct = round((levy_2027 / LEVY_2026 - 1) * 100, 1)

    # Does 2027 pierce the tax cap, and what would it take not to?
    cap_base_pct = 0.02
    allowed_levy = round(LEVY_2026 * (1 + cap_base_pct))
    gap = levy_2027 - allowed_levy
    approp_cut_for_1pct = round(approp_2027 / 100)
    reserve_share = round(gap / UNASSIGNED_2025_AUDITED * 100, 1)
    pension_exclusion = pension_exclusion_estimate()
    cap_gap = {
        "piercesCap": gap > 0,
        "capBasePct": int(cap_base_pct * 100),
        "allowedLevy": allowed_levy,
        "predictedLevy": levy_2027,
        "gap": gap,
        "predictedLevyPct": levy_increase_pct,
        "pensionExclusion": pension_exclusion,
        "summary": f"On current trends the 2027 levy grows about {levy_increase_pct}% — well above the roughly "
                   f"{int(cap_base_pct*100)}% the cap allows — so the budget would pierce the cap by about "
                   f"${gap:,}. To stay under the cap the Town would have to close that ~${gap:,} gap. "
                   f"(The real ceiling is a bit higher than a flat 2% once the tax-base-growth factor and "
                   f"exclusions are added, which would shrink the gap somewhat.)",
        "levers": [
            {"lever": "Refill fewer / lower-cost positions (the retirement buyout)",
             "detail": "Realized salary savings from the 2026 buyout flow straight into Personal Services. Our buyout "
                       "model puts this at roughly $0.7M on the positions with a clear entry step, and up to ~$1.8M if "
                       "the eligible police fully turn over — a large share of the gap on its own."},
            {"lever": "Trim or slow spending",
             "detail": f"Every 1% cut to the ${approp_2027:,} spending plan is about ${approp_cut_for_1pct:,}. Closing the "
                       f"whole gap this way means roughly a {round(gap/approp_2027*100,1)}% cut — e.g. holding posts vacant, "
                       "deferring equipment and capital, or trimming contractual lines."},
            {"lever": "Grow non-property-tax revenue",
             "detail": "State aid, mortgage tax, fees, and interest earnings offset the levy dollar-for-dollar. Every "
                       "extra $1M of non-tax revenue is $1M less that has to come from the cap-busting levy."},
            {"lever": "Use reserves (one-time)",
             "detail": f"Appropriating about ${gap:,} more of the ${UNASSIGNED_2025_AUDITED:,} unassigned General Fund balance "
                       f"would erase the gap outright — but it's roughly {reserve_share}% of that cushion, spends one-time money on recurring "
                       "cost, and can't be repeated forever."},
            {"lever": "Claim the cap's legal exclusions",
             "detail": f"The cap formula excludes pension-cost growth above a 2-percentage-point rise in the "
                       f"retirement systems' own contribution rate, plus voter-approved capital. For 2027, PFRS's "
                       f"rate (covering PBA/SOA) rose {pension_exclusion['pfrsRateIncreasePts']} points — "
                       f"{pension_exclusion['pfrsExcessPts']} points over the threshold — worth an estimated "
                       f"${pension_exclusion['pfrsExclusionEstimate']:,} in legally excludable levy on its own "
                       f"(ERS/CSEA's {pension_exclusion['ersRateIncreasePts']}-point rise doesn't clear the "
                       f"threshold, so no exclusion there). Booking this correctly raises the legal ceiling — the "
                       f"opposite of the 2018–2022 error, when the ceiling was miscalculated the other way."},
            {"lever": "Or override it — but on purpose",
             "detail": "If the Board decides the services are worth it, it can pierce the cap the right way: adopt the "
                       "override local law first, in public, with the 60% vote on the record — as it did for the "
                       f"{override_budgets()} budgets. The cap can be exceeded legally; it just has to be a deliberate, "
                       "disclosed choice."},
        ],
    }

    movers = sorted(out_lines, key=lambda x: -x["delta"])[:30]

    summary = {
        "disclaimer": "This is an independent projection, not the Town's budget. It grows the "
                      "2026 Adopted Budget line by line using the per-category assumptions below. "
                      "Real 2027 figures will differ; treat this as a transparent baseline to test, "
                      "not a forecast to bank on.",
        "method": "Predicted 2027 = 2026 Adopted × (1 + the growth rate for that line). Most lines "
                  "take their category's rate, calibrated to the actual 2024–2026 trend and the "
                  "Town's stated cost drivers and rounded to assumptions you can second-guess. "
                  "Serial-bond debt service is the exception: it follows the Town's own published "
                  "repayment schedule rather than any assumption.",
        "assumptions": [
            {"category": k, "ratePct": round(v["rate"] * 100, 1), **{kk: v[kk] for kk in ("recentTrend", "why")}}
            for k, v in ASSUMPTIONS.items()
        ],
        "totals": {
            "appropriations2026": round(total_2026),
            "appropriations2027": round(total_2027),
            "delta": round(total_2027 - total_2026),
            "pct": round((total_2027 / total_2026 - 1) * 100, 2),
            "lineItems": len(out_lines),
        },
        "levyEstimate": {
            "note": "Illustrative only. Assumes non-property-tax revenue (state aid, fees, grants, "
                    f"reserves) grows {int(NONLEVY_REVENUE_GROWTH*100)}% and the property-tax levy balances the rest. "
                    "The real levy also depends on revenue and reserve choices the Board makes.",
            "levy2026": LEVY_2026,
            "levy2027": levy_2027,
            "levyIncreasePct": levy_increase_pct,
            "appropriations2027": approp_2027,
            "nonLevyRevenueGrowthPct": int(NONLEVY_REVENUE_GROWTH * 100),
            "recentLevyIncreases": "For context, the town-wide levy rose 4.86% (2024) and 7.74% (2026).",
        },
        "capGap": cap_gap,
        "unionBreakdown": {
            "note": f"How the Personal Services rate above ({round(PS_RATE * 100, 2)}%/yr) is built: each "
                    f"bargaining unit's own 2027 rate, weighted by its share of {PAYROLL_YEAR} actual Town payroll.",
            "groups": UNION_BREAKDOWN,
        },
        "byCategory": [
            {"category": k, "count": v["count"], "v2026": round(v["v2026"]), "v2027": round(v["v2027"]),
             "delta": round(v["v2027"] - v["v2026"]), "pct": round((v["v2027"] / v["v2026"] - 1) * 100, 1)}
            for k, v in sorted(by_cat.items(), key=lambda x: -(x[1]["v2027"] - x[1]["v2026"]))
        ],
        "byFund": [
            {"fundCode": k, "fund": v["fund"], "v2026": round(v["v2026"]), "v2027": round(v["v2027"]),
             "delta": round(v["v2027"] - v["v2026"]), "pct": round((v["v2027"] / v["v2026"] - 1) * 100, 1)}
            for k, v in sorted(by_fund.items(), key=lambda x: -(x[1]["v2027"] - x[1]["v2026"]))
        ],
        "topMovers": [
            {"fund": m["fund"], "dept": m["dept"], "name": m["name"], "category": m["category"],
             "v2026": m["v2026"], "v2027": m["v2027"], "delta": m["delta"], "pct": m["pct"]}
            for m in movers
        ],
        "debtSchedule": {
            "note": "Serial-bond debt service is scheduled, not forecast, so it takes the schedule's "
                    "own rate of change. Principal falls 1.9% and interest falls 19.5% in 2027 — a "
                    "move no trend rate would have found.",
            "principalRatePct": round(BOND_PRINCIPAL_RATE * 100, 2),
            "interestRatePct": round(BOND_INTEREST_RATE * 100, 2),
            **{k: BOND_SCHEDULE[k] for k in
               ("principal2026", "principal2027", "interest2026", "interest2027", "source")},
        },
        "watchList": [
            {"item": "The $19.25M Town Hall BAN has to become bonds by February 2028",
             "effect": "adds cost, not yet modeled",
             "detail": "State law gives a capital bond anticipation note five years from its original "
                       "issue date to convert to long-term debt. This one was issued February 21, 2023. "
                       "Converting it would add a new annual debt-service line — on a 15-to-20-year "
                       "term that is roughly $1.3M–$1.6M a year — which none of the figures above "
                       "include. It is the largest single thing that could move the 2027 or 2028 budget."},
            {"item": "Both bond anticipation notes matured during 2026",
             "effect": "reduces cost by an unpublished amount",
             "detail": "The Town Square note matured August 14, 2026, and the Town Hall note February 20, "
                       "2026. On July 7, 2026, the Board voted unanimously to pay down the Town Square note "
                       "with rent and the net proceeds of selling 127 East Main Street (res. 2026-641), and "
                       "to put $7,212,941 of Community Preservation Fund balance and $92,059 of property-sale "
                       "proceeds toward the 2018 Series B refunding (res. 2026-642). When the sale was "
                       "delayed, the Board paid the Town Square note in the interim with $1,874,218 of "
                       "General Fund balance and $122,500 of rent, to be reimbursed from the sale (res. "
                       "2026-762, August 4). No financial report covering 2026 has been filed, so how much "
                       "these paydowns take off 2027 debt service is real but not yet quantifiable from "
                       "public documents."},
            {"item": "PBA and SOA 2027–2030 stipulations adopted November 17, 2026",
             "effect": "now in the rate below",
             "detail": "Resolutions 2026-1020 (PBA) and 2026-1021 (SOA) set 3.75% a year from 2027 to 2030, "
                       "plus $500 on 2027 salaries. The Personal Services rate below uses those terms in place "
                       "of the trailing-average placeholder. The July 7 stipulations (2026-679, 2026-680) were "
                       "the retirement incentive, not wage terms."},
            # The id lets the page replace this item with the Tentative itself
            # once it is parsed, since this file is not rebuilt by that deploy.
            {"id": "tentative",
             "item": "The Town's own 2027 tentative budget is due September 30, 2026",
             "effect": "supersedes this entirely",
             "detail": "New York Town Law requires the Supervisor to file a tentative budget with the Town "
                       "Clerk by September 30. Once it is filed, this projection becomes a yardstick to "
                       "measure it against rather than an estimate of it."},
        ],
        "source": "Built from the Town of Riverhead 2026 Adopted Budget line items (etl/parse_subaccounts.py), "
                  "with serial-bond debt service from the 2025 Annual Financial Report's repayment schedule.",
    }

    OUT_SUMMARY.write_text(json.dumps(summary, indent=1))
    OUT_LINES.write_text(json.dumps({"lines": out_lines}, separators=(",", ":")))
    print("2027 prediction written.")
    print(f"  line items: {len(out_lines)}")
    print(f"  appropriations 2026 ${total_2026:,.0f} -> 2027 ${total_2027:,.0f} "
          f"({summary['totals']['pct']:+.2f}%)")
    print(f"  implied levy 2026 ${LEVY_2026:,} -> 2027 ${levy_2027:,} ({levy_increase_pct:+.1f}%)")
    print(f"  summary {OUT_SUMMARY.stat().st_size/1024:.0f}KB, lines {OUT_LINES.stat().st_size/1024:.0f}KB")


if __name__ == "__main__":
    build()
