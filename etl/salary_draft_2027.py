#!/usr/bin/env python3
"""The 2027 salaries in the Town Board's draft agenda for January 5, 2027.

Reads etl/data/salary/draft-packet-2027-01-05.txt, the salary pages of the "Pre-Final Draft Agenda Packet 1-5-2027" the Town
published on December 30, 2026. Nothing in it has been voted on. etl/build_pay_and_inflation.py puts the result beside each
2026 salary. Two parts:

- lists(): items X.8 to X.14, one salary list for each group of employees.
- raises(): items X.19 to X.31 and X.68 to X.71, raises for named employees "in addition to the salary set forth in resolution
  setting salaries for 2027". Four of them are for a department at a time.

Once the Board has voted, the minutes' own lists replace this: see the follow-ups for "salary-lists-2027" in
etl/data/watched-resolutions.json.

    python3 etl/salary_draft_2027.py    prints what it reads
"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXCERPT = "etl/data/salary/draft-packet-2027-01-05.txt"
SOURCE = {"year": 2027, "meeting": "2027-01-05", "event": 6446, "file": 12718, "packet": "Pre-Final Draft Agenda Packet 1-5-2027", "published": "2026-12-30"}

# Item: what it covers, the page the resolution is on, and the pages its list is on.
LISTS = {
    "X.8": ("Elected officials", 118, [120]),
    "X.9": ("General employees", 121, [123, 124, 125, 126, 127, 128, 129]),
    "X.10": ("Highway Department", 130, [132]),
    "X.11": ("Police", 133, [135, 136, 137]),
    "X.12": ("Sewer district", 138, [140, 141]),
    "X.13": ("Street lighting district", 142, [144]),
    "X.14": ("Water district", 145, [147]),
}
# Raises for one person at a time: item, the page, and the person's name as the lists have it.
SINGLE = {
    "X.19": (158, "Vankurin, Rachel"), "X.20": (160, "Ritter, Jaime"), "X.21": (162, "Clifford, Shannon"), "X.22": (164, "Sostre, Angelo"),
    "X.23": (166, "Pilo, Victoria"), "X.24": (168, "Pressgrove, Andrew"), "X.25": (170, "Peeker, Melissa"), "X.26": (172, "Hodun, Heather"),
    "X.27": (174, "Hubbard, Gina"), "X.28": (176, "Sawaya, Joanna"), "X.29": (178, "Waskowiak, Lauren"), "X.30": (180, "Baldinucci, Teresa"),
    "X.31": (182, "Testa, Kenneth"),
}
# A department at a time: item, who, the page the resolution is on, and the pages of names and of pay.
GROUPS = {
    "X.68": ("Buildings and grounds", 324, 326, 327),
    "X.69": ("Highway Department", 328, 330, 331),
    "X.70": ("Highway office", 332, 334, 335),
    "X.71": ("Senior center", 336, 338, 339),
}
WHY = {"page": 324, "words": "the Town of Riverhead recognizes the increased need to attract and retain employees"}

MIN_ANNUAL = 20_000
GRADE = re.compile(r"(?<![\d/])(\d{1,2}/(?:\d{1,2}A?|P))(?=\s|$)")
SPLIT = re.compile(r"(?<=\s)(?:\d{1,3}/\d{1,3}/\d{1,3}|50/50|0/100)(?=\s|$)")  # the share charged to each district or fund
PAY = re.compile(r"\$?\s*([\d,]+\.\d{2,4})\*?\s*$")
SUFFIX = re.compile(r"\s+(Jr|Sr|II|III|IV)\.?$")


def pages() -> dict[int, list[str]]:
    text = (ROOT / EXCERPT).read_text()
    found = re.split(r"(?m)^===== packet page (\d+)\n", text)
    return {int(n): body.split("\n") for n, body in zip(found[1::2], found[2::2])}


def amount(line: str) -> float | None:
    m = PAY.search(line)
    return float(m[1].replace(",", "")) if m and "Page" not in line else None


def last_first(name: str, item: str) -> str:
    """'David Arteaga' -> 'Arteaga, David', as the highway list prints names. The police list drops one comma: 'Tam Christopher'."""
    name = " ".join(name.split())
    if "," in name:
        return name
    parts = name.split()
    if item == "X.11":
        return f"{parts[0]}, {' '.join(parts[1:])}"
    first, last = parts[0], " ".join(parts[1:])
    return f"{last}, {first}"


def rows(item: str, book: dict[int, list[str]]) -> list[dict]:
    """The salaries in one list, $20,000 or more, without stipends."""
    out = []
    where, _, list_pages = LISTS[item]
    if item == "X.12":
        # Names, shares and steps on one page, titles and pay on the next, in the same order.
        names = [x for x in book[140] if re.match(r"\s*[A-Z][\w ]+, [A-Z]", x)]
        titles = [x for x in book[141] if amount(x) or x.strip() == "P/T Clerk"]
        if len(names) != len(titles):
            raise SystemExit(f"{item}: {len(names)} names for {len(titles)} titles")
        lines = [(141, f"{n.strip()}   {t.strip()}") for n, t in zip(names, titles)]
    else:
        lines = [(p, x) for p in list_pages for x in book[p]]
    for i, (page, line) in enumerate(lines):
        pay = amount(line)
        if pay is None or pay < MIN_ANNUAL:
            continue
        words = SPLIT.sub(" ", PAY.sub("", line)).rstrip(" $")
        g = GRADE.search(words)
        if g:
            name, grade, title = words[:g.start()], g[1], words[g.end():]
        else:
            parts = [x for x in re.split(r"\s{2,}", words.strip()) if x]
            grade = ""
            name, title = parts[0], " ".join(parts[1:])
            if not title:
                # One row's step and title sit on the line above it.
                above = GRADE.search(lines[i - 1][1])
                if not above or amount(lines[i - 1][1]):
                    raise SystemExit(f"{item}, page {page}: no title for {name}")
                grade, title = above[1], lines[i - 1][1][above.end():]
        title = " ".join(title.split())
        if "Stipend" in title:
            continue
        out.append({"name": last_first(name, item), "grade": grade, "title": title, "annual": pay, "item": item, "list": where, "page": page})
    return out


def lists() -> list[dict]:
    book = pages()
    return [r for item in LISTS for r in rows(item, book)]


def key(name: str) -> tuple[str, str]:
    """Surname and first given name, for finding a person on another list."""
    last, _, first = name.partition(",")
    return SUFFIX.sub("", last.strip()).lower(), (first.split() or [""])[0].lower()


def raises() -> list[dict]:
    """The raises outside the lists: who, the new step where there is one, and the new salary."""
    book = pages()
    out = []
    for item, (page, name) in SINGLE.items():
        text = " ".join(" ".join(book[page]).split())
        resolved = text[text.index("BE IT RESOLVED"):]
        step = re.search(r"group (\d+) step (\w+)", resolved)
        new = re.findall(r"\$([\d,]+\.\d{2})", resolved)
        if len(new) != 1:
            raise SystemExit(f"{item}: {len(new)} amounts in the resolution, expected one")
        percent = re.search(r"\((\d+)%\)", resolved)
        out.append({"item": item, "page": page, "group": None, "name": name, "grade": f"{step[1]}/{step[2]}" if step else "", "annual": float(new[0].replace(",", "")),
                    "percent": int(percent[1]) if percent else None})
    for item, (group, page, names_page, pay_page) in GROUPS.items():
        people = [re.split(r"\s{2,}", x.strip()) for x in book[names_page][1:] if x.strip() and "Page" not in x]
        pays = [x for x in book[pay_page] if amount(x)]
        if len(people) != len(pays):
            raise SystemExit(f"{item}: {len(people)} names for {len(pays)} salaries")
        for p, x in zip(people, pays):
            grade = GRADE.search(p[2] if len(p) > 2 else x)
            out.append({"item": item, "page": page, "group": group, "name": re.sub(r",\s*", ", ", p[0]), "grade": grade[1], "annual": amount(x), "percent": None})
    return out


if __name__ == "__main__":
    found, extra = lists(), raises()
    for item, (where, _, _) in LISTS.items():
        mine = [r for r in found if r["item"] == item]
        print(f"{item:<5} {where:<26} {len(mine):>4} salaries  ${sum(r['annual'] for r in mine):>13,.2f}")
    print(f"      {'all':<26} {len(found):>4} salaries  ${sum(r['annual'] for r in found):>13,.2f}")
    print(f"{len(extra)} raises outside the lists, for {len({key(r['name']) for r in extra})} people")
