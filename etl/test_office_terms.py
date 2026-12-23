"""Tests for web/public/data/office-terms.json, who holds each elected Town office and until when.

The file is entered by hand, so these check that its dates can be right: every
term is the length its office has, starts after a general election, and every
Board seat is filled by one person on every day.
"""

import json
import unittest
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "web/public/data"
OFFICE = json.loads((DATA / "office-terms.json").read_text(encoding="utf-8"))
TERMS = OFFICE["terms"]


def day(iso):
    return date.fromisoformat(iso)


def election_day(year):
    """The Tuesday after the first Monday in November."""
    first = date(year, 11, 1)
    return first + timedelta(days=(7 - first.weekday()) % 7 + 1)


def holders(office, on):
    return [t["last"] for t in TERMS if t["office"] == office and t["starts"] <= on <= t["ends"]]


class Terms(unittest.TestCase):
    def test_every_term_follows_the_election_that_filled_it(self):
        for t in TERMS:
            if "appointed" in t:
                continue
            year = day(t["starts"]).year - 1
            self.assertEqual(day(t["elected"]), election_day(year), t)
            self.assertTrue(t["starts"].endswith("-01-01") and t["ends"].endswith("-12-31"), t)

    def test_every_term_is_the_length_its_office_has(self):
        for t in TERMS:
            if "appointed" in t:
                continue
            years = day(t.get("wouldEnd", t["ends"])).year - day(t["starts"]).year + 1
            self.assertEqual(years, OFFICE["offices"][t["office"]]["years"] - bool(t.get("shortened")), t)

    def test_only_november_2025_terms_are_shortened(self):
        # Chapter 741 of 2023: a term that would have ended in an odd year ends a year sooner. Justices are exempt.
        for t in TERMS:
            self.assertEqual(bool(t.get("shortened")), t.get("elected") == "2025-11-04", t)
            self.assertFalse(t.get("shortened") and t["office"] == "justice", t)

    def test_every_board_seat_is_filled_on_every_day(self):
        on, last = date(2015, 1, 1), date(2027, 12, 31)
        while on <= last:
            iso = on.isoformat()
            empty = sum(v["from"] <= iso <= v["to"] for v in OFFICE["vacancies"])
            seated = holders("council", iso)
            self.assertEqual((len(holders("supervisor", iso)), len(set(seated)) + empty), (1, 4), iso)
            on += timedelta(days=1)

    def test_every_other_office_is_filled_today_and_next_year(self):
        for on in ("2026-12-22", "2027-06-30"):
            for key, office in OFFICE["offices"].items():
                self.assertEqual(len(holders(key, on)), office["seats"], (key, on))

    def test_the_town_s_own_list_names_the_same_people(self):
        # Resolution 2026-1's schedule, as printed in the January 6, 2026 agenda packet.
        text = (ROOT / "etl/data/salary/agenda-packet-2026.txt").read_text(encoding="utf-8")
        rows = text[text.index("EMPLOYEE TITLE ANNUAL SALARY"):].split("* reduced from")[0]
        listed = {line.split(",")[0] for line in rows.split("\n")[1:] if "," in line and "Registrar" not in line}
        self.assertEqual(listed, {t["last"] for t in TERMS if t["starts"] <= "2026-01-06" <= t["ends"]})

    def test_sources_exist_and_are_used(self):
        used = {s for t in TERMS for s in t["sources"]} | {s for o in OFFICE["offices"].values() for s in o["sources"]}
        used |= {OFFICE["evenYear"]["source"], OFFICE["inOffice"]["source"]}
        self.assertEqual(used, set(OFFICE["sources"]))

    def test_the_campaign_finance_page_types_no_terms_and_misses_no_one(self):
        # The page once typed them and said Yvette Aguiar was Supervisor from 2012, not 2020.
        finance = json.loads((DATA / "campaign-finance.json").read_text(encoding="utf-8"))
        people = [o for o in finance["officials"] if not o.get("isPartyCommittee")]
        for o in finance["officials"]:
            self.assertFalse({k for k in o if k.lower().startswith(("term", "nextterm", "nextelection", "currentlyserving"))}, o["name"])
        known = {t["last"] for t in TERMS}
        self.assertLessEqual({o["last"] for o in people}, known)
        for on in ("2026-12-23", "2027-06-30"):
            self.assertLessEqual({t["last"] for t in TERMS if t["starts"] <= on <= t["ends"]}, {o["last"] for o in people}, on)

    def test_it_agrees_with_the_history_page(self):
        history = json.loads((DATA / "town-history.json").read_text(encoding="utf-8"))
        for office, key in (("supervisor", "supervisors"), ("council", "councilMembers")):
            for t in [t for t in TERMS if t["office"] == office]:
                rows = [p for p in history[key] if t["last"] in p["name"]]
                self.assertEqual(len(rows), 1, t)
                ended = rows[0]["termEnd"] or "9999"
                self.assertTrue(rows[0]["termStart"] <= t["starts"] and t["ends"] < ended, (t, rows[0]["termStart"], ended))


if __name__ == "__main__":
    unittest.main()
