#!/usr/bin/env python3
"""Export the site's structured datasets as CSV files for download.

Journalists, researchers, and residents shouldn't have to scrape our JSON —
every major dataset gets a flat CSV under web/public/downloads/.
"""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "web/public/data"
OUT = ROOT / "web/public/downloads"


def load(path):
    p = DATA / path
    return json.loads(p.read_text()) if p.exists() else None


def write(name, header, rows):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    with path.open("w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(header)
        w.writerows(rows)
    print(f"  {name:<44} {len(rows):>6,} rows  {path.stat().st_size/1024:,.0f} KB")


def build():
    print("Exporting CSVs:")

    # Payroll (actual pay). Filename spans the years actually present. Columns
    # break each gross into its additive parts so a resident can audit it.
    p = load("payroll/records.json")
    if p:
        years = sorted({r["y"] for r in p["records"]})
        span = f"{years[0]}_{years[-1]}" if years else "actual"

        def title_source(r):
            flags = r.get("i", "")
            if not r["t"]:
                return ""
            if "t" in flags:
                return "carried from another year"
            if "L" in flags:
                return f"January salary list and Resolution {r['q']}"
            if "T" in flags:
                return f"Resolution {r['q']}" if r.get("q") else "January salary list"
            return "payroll export"

        def payroll_row(r):
            k = r.get("k") or [0, 0, 0, 0, 0]
            other = round(r["g"] - r["r"] - r["o"], 2)
            misc = round(other - sum(k), 2)
            return [r["y"], r["n"], r["d"], r["t"], r["c"], r["u"], r["r"], r["o"],
                    k[0], k[1], k[2], k[3], k[4], misc, r["g"], title_source(r), r.get("j") or r["t"], r.get("x", "")]

        write(f"payroll_actual_{span}.csv",
              ["year", "name", "department", "title", "pay_class", "union", "regular", "overtime",
               "longevity", "holiday_differential", "stipends", "buyouts", "retro", "other_adjustments", "gross", "title_source", "title_held_longest", "export_title_if_different"],
              [payroll_row(r) for r in p["records"]])

    # Authorized salaries
    for year in (2025, 2026):
        s = load(f"salary/authorized-{year}.json")
        if s:
            write(f"authorized_salary_{year}.csv",
                  ["name", "grade", "title", "department", "group", "annual_salary", "is_stipend"],
                  [[r["name"], r["grade"], r["title"], r["department"], r["group"], r["annual"], r["isStipend"]] for r in s["records"]])

    # Raises
    c = load("salary/comparison-2025-2026.json")
    if c:
        write("salary_raises_2025_to_2026.csv",
              ["name", "title_2025", "title_2026", "group", "annual_2025", "annual_2026", "raise", "raise_pct", "promoted",
               "job_change", "job_change_date", "job_change_resolution", "printed_on_2025_list", "printed_on_2026_list"],
              [[r["name"], r.get("title2025") or "", r["title2026"], r["group"], r.get("annual2025"),
                r["annual2026"], r.get("raise"), r.get("raisePct"), r.get("promoted"),
                r.get("how"), r.get("changed"), r.get("resolution"), r.get("listed2025"), r.get("listed2026")] for r in c["records"]])

    # Titles and promotions: every job each person has held, one row a job, in order.
    h = load("payroll/job-history.json")
    if h:
        said = {"here": "already in this job on the first list", "first": "first job on record", "listed": "first seen on a list, no vote found",
                "again": "came back", "promoted": "promoted", "appointed": "appointed to another job", "elected": "elected",
                "transferred": "transferred", "retitled": "job given a new title", "back": "returned to an earlier job",
                "list": "another job on a list, no vote found"}
        titles, rows = h["titles"], []
        for p in h["people"]:
            for i, j in enumerate(p["j"]):
                event, meeting, document = h["docs"][j["d"]] if "d" in j else ("", "", "")
                dated = "day of the vote" if j.get("about") else "effective date" if "r" in j or j["k"] == "elected" else "January list"
                rows.append([p["n"], i + 1, titles[j["t"]], j["s"], dated, said[j["k"]],
                             titles[p["j"][i - 1]["t"]] if i else "", j.get("p"), {"h": "hour"}.get(j.get("u"), "year") if "p" in j else "",
                             j.get("w"), "yes" if j.get("down") else "", j.get("r", ""), meeting, document, j.get("g"),
                             h["link"].format(event=event) if event else ""])
        write(f"titles_and_promotions_{h['first']}_{h['last']}.csv",
              ["name", "job_number", "title", "began", "date_is", "change", "job_before", "pay", "pay_per", "pay_before", "to_lower_pay",
               "resolution", "meeting_date", "document", "page", "link"], rows)

    # Town Board votes. Member columns are the UNION across meetings — the
    # board roster changes between years (e.g. Hubbard 2025 -> Halpin 2026),
    # so a per-meeting column list would misalign rows.
    idx = load("meetings/index.json")
    if idx:
        meetings = [m2 for m in idx["meetings"] if (m2 := load(f"meetings/{m['slug']}.json"))]
        # Preliminary meetings (minutes not posted yet) have a docket but no
        # roll-call votes, so they carry no memberTallies — skip them here.
        members = sorted({last for m in meetings for last in (m.get("memberTallies") or {})})
        rows = []
        for meeting in meetings:
            for r in meeting.get("resolutions", []):
                votes = r.get("votes") or {}
                rows.append([meeting["date"], r["seq"], r.get("number") or "", r["title"], r.get("result"),
                             r.get("adopted"), r.get("mover"), r.get("seconder")] + [votes.get(mm, "") for mm in members])
        if rows:
            write("town_board_votes.csv",
                  ["meeting_date", "item", "resolution", "title", "result", "adopted", "mover", "seconder"] + members,
                  rows)

    # Board member career voting records
    mem = load("meetings/members.json")
    if mem:
        rows = []
        for m in mem["members"]:
            for year, c in sorted(m["byYear"].items()):
                rows.append([m["name"], m["titles"][0] if m["titles"] else "", m.get("party") or "", year,
                             c.get("aye", 0), c.get("nay", 0), c.get("abstain", 0), c.get("absent", 0)])
        write("board_member_voting_records.csv",
              ["member", "title", "party", "year", "aye", "nay", "abstain", "absent"], rows)

    # Budget line items (2026 adopted, with history)
    si = load("subaccounts/index.json")
    if si:
        rows = []
        for f in si["funds"]:
            fund = load(f"subaccounts/{f['code']}.json")
            if not fund:
                continue
            for dept in fund["departments"]:
                for it in dept["lineItems"]:
                    hist = {str(h["year"]): h["value"] for h in it.get("history", [])}
                    rows.append([fund["code"], fund["name"], dept["code"], dept["name"], it["account"],
                                 it["name"], it["category"]] +
                                [hist.get(str(y), "") for y in range(2020, 2027)])
        write("budget_line_items_2020_2026.csv",
              ["fund_code", "fund", "dept_code", "department", "account", "description", "category",
               "adopted_2020", "adopted_2021", "adopted_2022", "adopted_2023", "adopted_2024", "adopted_2025", "adopted_2026"],
              rows)

    # Fund appropriations history
    h = load("history/fund-appropriations.json")
    if h:
        years = h["years"]
        write("fund_appropriations_2020_2026.csv",
              ["fund_code", "fund"] + [str(y) for y in years],
              [[f["code"], f["name"]] + [f["years"].get(str(y), {}).get("appropriations", "") for y in years]
               for f in h["funds"]])

    # General Fund long-run history
    g = load("history/general-fund.json")
    if g:
        write("general_fund_2005_2025.csv",
              ["year", "appropriations", "estimated_revenues", "appropriated_fund_balance", "tax_levy", "source"],
              [[r["year"], r["appropriations"], r["estimatedRevenues"], r["appropriatedFundBalance"], r["taxLevy"], r["source"]]
               for r in g["rows"]])

    # AFR 2025 actuals per fund
    a = load("afr/2025.json")
    if a:
        rows = []
        for f in a["funds"]:
            for y in ("2025", "2024", "2023"):
                rows.append([f["code"], f["name"], y,
                             (f["revenues"] or {}).get(y, ""), (f["expenditures"] or {}).get(y, ""),
                             (f["surplus"] or {}).get(y, ""), (f["fundBalance"] or {}).get(y, "")])
        write("afr_actual_results_2023_2025.csv",
              ["fund_code", "fund", "year", "revenues_and_sources", "expenditures_and_uses", "surplus", "ending_fund_balance"],
              rows)


if __name__ == "__main__":
    build()
