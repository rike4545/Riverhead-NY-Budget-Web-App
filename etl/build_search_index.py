#!/usr/bin/env python3
"""Build a compact, sharded unified search index.

The browser gets a small structured-data index first. Document-page records live
in a separate shard and are loaded only when the user asks for document results
or AI retrieval needs them. Each shard carries a content fingerprint so the
browser can safely cache unchanged shards between deployments.
"""

import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "web/public/data"
OUT = DATA / "search"
BASE = ""
CORE_TYPES = ("line-item", "payroll", "salary", "resolution", "fund", "document")


def clean(s, limit=None):
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return s[:limit] if limit else s


def load(path):
    p = DATA / path
    return json.loads(p.read_text()) if p.exists() else None


def payroll_link(**view):
    """A link that opens one view of the Payroll page: a tab, a search, a year,
    a department, a sort or a row to open. web/lib/payroll-link.ts reads it.

    Every payroll and salary result used to link to the top of /payroll/, which
    opens on the latest year with an empty search box: a resident who clicked
    a name had to find the person again. The link now carries the view."""
    return f"{BASE}/payroll/?{urlencode({k: v for k, v in view.items() if v not in (None, '')})}"


# Document pages. Each record used to be searchable only by the first 180
# characters of its snippet, which for a budget book is the same running
# header on every page ("TOWN OF RIVERHEAD NEW YORK 2026 PRELIMINARY BUDGET
# EXPENDITURES Account Number..."). A search for "reserves" found none of the
# 12,500 pages. Two changes fix that:
#   - the snippet skips lines a document repeats on many of its pages, and
#     letter-spaced headings, so what is shown is what the page says;
#   - every page carries "k", the distinct words from its full text that are
#     neither common function words nor on nearly every page. It is matched
#     but never shown. Budget books repeat their vocabulary, so this costs
#     about 26 words a page.
WORD = re.compile(r"[a-z][a-z'’-]{2,29}")
STOPWORDS = set(
    "the and for with from that this are was were has have had not but its into per any all can may our their "
    "they them there these those which what when where who whom will would shall should been being also than "
    "then such other each more most some only own same very".split()
)
BOILERPLATE_SHARE = 0.3
SNIPPET_CHARS = 180


def page_lines(text):
    return [line.strip() for line in (text or "").splitlines() if line.strip()]


def line_key(line):
    # Page numbers and dates change on every page of a running header.
    return re.sub(r"\d+", "#", re.sub(r"\s+", " ", line.lower()))


def letter_spaced(line):
    parts = line.split()
    return len(parts) >= 5 and sum(len(p) == 1 for p in parts) / len(parts) > 0.7


def shorten(text, limit):
    text = clean(text)
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0]
    return f"{cut}…"


def page_records(records):
    """Document pages as (record, snippet, keywords), with boilerplate removed."""
    by_doc = defaultdict(list)
    for r in records:
        by_doc[r.get("slug") or r.get("document")].append(r)
    document_frequency = Counter()
    for r in records:
        document_frequency.update(set(WORD.findall((r.get("text") or "").lower())))
    common = {w for w, n in document_frequency.items() if n > BOILERPLATE_SHARE * len(records)}
    out = []
    for pages in by_doc.values():
        repeated = Counter()
        for r in pages:
            repeated.update({line_key(line) for line in page_lines(r.get("text"))})
        threshold = max(3, 0.3 * len(pages))
        for r in pages:
            kept = [line for line in page_lines(r.get("text")) if repeated[line_key(line)] < threshold and not letter_spaced(line)]
            snippet = shorten(" ".join(kept), SNIPPET_CHARS) or clean(r.get("snippet") or r.get("text"), SNIPPET_CHARS)
            shown = set(WORD.findall(snippet.lower()))
            words = set(WORD.findall((r.get("text") or "").lower())) - common - STOPWORDS - shown
            out.append((r, snippet, " ".join(sorted(words))))
    order = {id(r): i for i, r in enumerate(records)}
    out.sort(key=lambda item: order[id(item[0])])
    return out


def loose_key(name):
    """'last, first' with middle initials and punctuation dropped."""
    last, _, rest = name.lower().replace(".", "").partition(",")
    first = rest.split()
    return f"{last.strip()}, {first[0] if first else ''}"


def file_words(number, code="GFZ"):
    """A payroll file number as residents type it: 000980, 980, GFZ000980."""
    bare = number.lstrip("0") or "0"
    return " ".join(dict.fromkeys([number, bare, f"{code.lower()}{number}"]))


def build():
    entries = {t: [] for t in (*CORE_TYPES, "page")}
    sub_index = load("subaccounts/index.json")
    if sub_index:
        for f in sub_index["funds"]:
            fund = load(f"subaccounts/{f['code']}.json")
            if not fund:
                continue
            for dept in fund["departments"]:
                for it in dept["lineItems"]:
                    entries["line-item"].append({"t":"line-item","n":clean(it["name"],90),"x":f"{it['account']} · {dept['name']} · {fund['name']}","v":it.get("adopted2026"),"u":f"{BASE}/funds/{fund['code']}/"})
    payroll = load("payroll/records.json")
    # Payroll file numbers by name, from the records and the roster lookup
    # (etl/data/payroll/gfz-code-lookup.csv), which also gives the company code.
    file_no, fn_code, loose = {}, {}, {}
    roster = ROOT / "etl/data/payroll/gfz-code-lookup.csv"
    if roster.exists():

        with roster.open(newline="", encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                name = (row.get("Payroll Name") or "").strip().lower()
                if name and row.get("File Number"):
                    file_no[name] = row["File Number"].strip()
                    fn_code[name] = (row.get("Payroll Company Code") or "GFZ").strip()
                    loose.setdefault(loose_key(name), []).append(name)
    if payroll:
        latest, first = {}, {}
        for r in payroll["records"]:
            k = r["n"].lower()
            if r.get("f"):
                file_no[k] = r["f"]
            if k not in latest or r["y"] > latest[k]["y"]:
                latest[k] = r
            first[k] = min(first.get(k, r["y"]), r["y"])
        for k, r in latest.items():
            bits = [b for b in (r.get("t"), r.get("d")) if b]
            # Overtime was absent from this index entirely -- zero of 16,921
            # entries contained the word -- while the Town paid $1.4M of it in
            # 2025 and the site's own example question asks about police
            # overtime. It is actual paid money, it is the single largest
            # discretionary swing in the payroll, and a resident could not find
            # any of it. Carried in the context so the figure is searchable and
            # visible, not just the gross.
            overtime = r.get("o") or 0
            ot_text = f" · ${overtime:,.0f} overtime" if overtime > 0 else ""
            # The link opens this person's pay for every year, newest first,
            # with the latest year's breakdown open. "y" is the years on record,
            # shown on the result and not searched.
            # The payroll file number (the GFZ roster's employee number, e.g.
            # "GFZ 000980"), so a resident holding one finds the person: a
            # keyword, searched as typed, unpadded and with the company code
            # attached. Not added to the context, whose length the ranker
            # weighs; the payroll page the result opens shows it.
            fn = file_no.get(k, "")
            entry = {"t":"payroll","n":clean(r["n"],60),"x":f"{' · '.join(bits) or r.get('u') or 'Town employee'} · {r['y']} gross pay{ot_text}","v":r["g"],"u":payroll_link(q=r["n"], year="all", sort="year", open=r["y"]),"y":[first[k], r["y"]]}
            if fn:
                entry["k"] = file_words(fn, fn_code.get(k, "GFZ"))
            entries["payroll"].append(entry)

        # Department overtime totals, as records in their own right.
        #
        # Per-person overtime alone does not answer "how much does the Town
        # spend on police overtime", because nothing in this index ranks or
        # sums. These aggregates do, and they are the reason the site's own
        # suggested question previously returned 24 police budget lines and not
        # one overtime figure. Latest year only, so the number is current.
        latest_year = max((r["y"] for r in payroll["records"]), default=None)
        if latest_year is not None:
            dept_ot, dept_n = {}, {}
            for r in payroll["records"]:
                if r["y"] != latest_year or not (r.get("o") or 0) > 0:
                    continue
                dept = (r.get("d") or "").strip() or "Unassigned department"
                dept_ot[dept] = dept_ot.get(dept, 0.0) + r["o"]
                dept_n[dept] = dept_n.get(dept, 0) + 1
            town_ot = sum(dept_ot.values())
            for dept, total in sorted(dept_ot.items(), key=lambda kv: -kv[1]):
                share = f"{100 * total / town_ot:.1f}% of Town overtime" if town_ot else "share unavailable"
                entries["payroll"].append({
                    "t": "payroll",
                    "n": clean(f"Overtime — {dept} ({latest_year})", 90),
                    "x": f"{dept_n[dept]} employees paid overtime · {share} · {latest_year} actual paid overtime",
                    "v": round(total, 2),
                    # Who in the department was paid it, most overtime first.
                    "u": payroll_link(year=latest_year, dept=dept if dept != "Unassigned department" else None, sort="overtime"),
                })
            if town_ot:
                entries["payroll"].append({
                    "t": "payroll",
                    "n": f"Overtime — all departments ({latest_year})",
                    "x": f"{sum(dept_n.values())} employees across {len(dept_ot)} departments · {latest_year} actual paid overtime, Town-wide",
                    "v": round(town_ot, 2),
                    "u": payroll_link(year=latest_year, sort="overtime"),
                })
    sal = load("salary/authorized-2026.json")
    # The 2025 to 2026 comparison, so a search for "raises" or "promoted"
    # finds the people it is about. It found only auditors' boilerplate.
    comparison = {r["name"]: r for r in (load("salary/comparison-2025-2026.json") or {}).get("records", [])}
    if sal:
        for r in sal["records"]:
            change = ""
            # The raise is on the main job, so a stipend or a second post under
            # the same name does not repeat it. A vote the same night can set
            # another figure than the list prints, which is then "listed2026".
            c = comparison.get(r["name"])
            if c and c.get("listed2026", c["annual2026"]) != r["annual"]:
                c = None
            compared = bool(c and c.get("comparable") and c.get("raise"))
            if compared:
                amount = c["raise"]
                change = f" · ${abs(amount):,.0f} {'raise' if amount > 0 else 'cut'} from 2025 ({c.get('raisePct', 0):+.1f}%)"
                if c.get("promoted") and c.get("title2025"):
                    change += f" · promoted from {c['title2025']}"
                elif c.get("how") == "reclassified" and c.get("title2025"):
                    change += f" · job reclassified from {c['title2025']}"
            # A result that reports a raise or cut opens the 2025-to-2026
            # comparison; the rest open the 2026 salary list. Either way the
            # search box holds the name.
            link = payroll_link(tab="raises", only="all", q=r["name"]) if compared else payroll_link(tab="authorized", year=2026, q=r["name"])
            sk = r["name"].lower()
            # The salary list drops the middle initial the roster carries
            # ("Ady, Stephen" against "Ady, Stephen A"), so a name not found
            # as written is matched on surname and first name, and only when
            # exactly one roster entry fits.
            if sk not in file_no and len(loose.get(loose_key(sk), [])) == 1:
                sk = loose[loose_key(sk)][0]
            fn = file_no.get(sk, "")
            entry = {"t":"salary","n":clean(r["name"],60),"x":f"{r['title']} · {r['group']} · 2026 authorized salary{change}","v":r["annual"],"u":link}
            if fn:
                entry["k"] = file_words(fn, fn_code.get(sk, "GFZ"))
            entries["salary"].append(entry)
    # A personnel resolution names the employee only by payroll file number.
    # build_personnel_actions.py pairs each with the roster's name, so a
    # resident who searches the name, or the number, finds the resolution.
    personnel = defaultdict(str)
    for a in (load("meetings/personnel-actions.json") or {}).get("actions", []):
        words = [file_words(a["fileNumber"])] + [p["name"].replace(",", "") for p in a["people"]]
        personnel[a["resolution"]] = " ".join(filter(None, [personnel[a["resolution"]], *words]))
    for a in (load("meetings/personnel-actions.json") or {}).get("unionAgreements", []):
        words = ["union stipulation", a["union"] or ""] + [n.replace(",", "") for n in a["named"]]
        personnel[a["resolution"]] = " ".join(filter(None, [personnel[a["resolution"]], *words]))
    meetings_index = load("meetings/index.json")
    if meetings_index:
        for m in meetings_index["meetings"]:
            meeting = load(f"meetings/{m['slug']}.json")
            if not meeting:
                continue
            names = {p["last"]: p["last"] for p in meeting.get("roster") or [] if p.get("last")}
            for r in meeting["resolutions"]:
                keyed = personnel.get(r.get("number") or "")
                number = r.get("number") or ""
                # Who dissented is the part of a vote a resident searches for
                # ("Kern voted no"), and on 25 resolutions it is the whole story.
                votes = r.get("votes") or {}
                noes = [names.get(k, k) for k, v in votes.items() if v == "nay"]
                abstained = [names.get(k, k) for k, v in votes.items() if v == "abstain"]
                dissent = "".join(
                    f" · {label}: {', '.join(people)}" for label, people in (("voted no", noes), ("abstained", abstained)) if people
                )
                entry = {"t":"resolution","n":clean(r["title"],120),"x":f"{number} · {r['result']} · {meeting['date']}{dissent}","u":f"{BASE}/meetings/?meeting={m['slug']}&q={number}"}
                if keyed:
                    entry["k"] = keyed
                entries["resolution"].append(entry)
            # A meeting whose votes are not parsed yet still has its agenda.
            # Leaving it out hid every decision from the latest meetings.
            if not meeting["resolutions"]:
                for r in meeting.get("docket") or []:
                    number = r.get("number") or ""
                    entry = {"t":"resolution","n":clean(r["title"],120),"x":f"{number} · outcome not yet on this site · {meeting['date']}","u":f"{BASE}/meetings/?meeting={m['slug']}&q={number}"}
                    if personnel.get(number):
                        entry["k"] = personnel[number]
                    entries["resolution"].append(entry)
    if sub_index:
        for f in sub_index["funds"]:
            entries["fund"].append({"t":"fund","n":f"{f['code']} — {f['name']}","x":f"{f['departmentCount']} departments · {f['lineItemCount']} line items · 2026 appropriations","v":f["expenditureTotal2026"],"u":f"{BASE}/funds/{f['code']}/"})
    # Every Town document the Financial Reports page lists, found by its own
    # Document Center file number as well as its title: a resident holding a
    # link such as .../DocumentCenter/View/3513/... can type 3513 or "file 3513"
    # and get the 2025 Annual Financial Report. The number goes in the context,
    # where the ranker matches an identifier typed exactly.
    reports = load("financial-reports/index.json")
    for d in (reports or {}).get("documents", []):
        m = re.search(r"/DocumentCenter/View/(\d+)", d.get("url") or "", re.I)
        if not m:
            continue
        pages = d.get("page_count")
        entries["document"].append({
            "t": "document",
            "n": clean(d.get("title"), 90),
            "x": " · ".join(x for x in (f"File {m.group(1)}", str(d.get("year") or ""), f"{pages} pages" if pages else "") if x),
            "k": f"document file {m.group(1)} {(d.get('category') or '').replace('_', ' ')}",
            "u": d["url"],
        })
    # Pages are stored compactly: each document's name and URL once in "docs",
    # and each page as {"d": document, "p": page, "x": snippet, "k": keywords}.
    # The browser expands them into ordinary entries. Repeating the URL and
    # name on all 12,500 pages cost more than the keywords that make them
    # findable.
    docs, doc_index = [], {}
    raw = load("financial-reports/search-index.json")
    if raw:
        records = raw["records"] if isinstance(raw, dict) else raw
        for r, snippet, words in page_records(records):
            if not snippet:
                continue
            key = (clean(r.get("document"), 70), r.get("url") or "")
            if key not in doc_index:
                doc_index[key] = len(docs)
                docs.append({"n": key[0], "u": key[1]})
            row = {"d": doc_index[key], "p": r.get("page"), "x": snippet}
            if words:
                row["k"] = words
            entries["page"].append(row)
    OUT.mkdir(parents=True, exist_ok=True)
    manifest = {"version":2,"shards":{},"total":sum(len(v) for v in entries.values())}
    for t, rows in entries.items():
        path = OUT / f"{t}.json"
        body = {"type":t,"docs":docs,"entries":rows} if t == "page" else {"type":t,"entries":rows}
        payload = json.dumps(body,separators=(",",":"))
        path.write_text(payload)
        raw_bytes = payload.encode()
        manifest["shards"][t] = {"url":path.name,"count":len(rows),"bytes":len(raw_bytes),"sha256":hashlib.sha256(raw_bytes).hexdigest()[:16]}
        print(f"{path.name}: {len(rows):,} entries, {len(raw_bytes)/1e6:.2f} MB")
    (OUT / "manifest.json").write_text(json.dumps(manifest,separators=(",",":")))
    legacy = OUT / "unified.json"
    if legacy.exists():
        legacy.unlink()
    print(f"manifest.json: {manifest['total']:,} total entries")

if __name__ == "__main__":
    build()
