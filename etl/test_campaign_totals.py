"""Tests for etl/build_campaign_totals.py: the stored card totals use the same
schedules as the page's live refresh, and the balance owed is the latest
report's, not a sum or the largest single row."""

import sys
import unittest
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_campaign_totals as ct  # noqa: E402


def row(year, report, schedule, amount, n=1, last="2026-01-01", still_owed=None, kind=None):
    r = {"election_year": str(year), "filing_desc": report, "filing_sched_abbrev": schedule,
         "amount": str(amount), "row_count": str(n), "last_date": f"{last}T00:00:00.000"}
    if kind:
        r["cntrbr_type_desc"] = kind
    if schedule == "N":
        r["still_owed"] = str(amount if still_owed is None else still_owed)
    return r


class TotalsTest(unittest.TestCase):
    ROWS = [
        row(2025, "July Periodic", "A", 1000, 10, "2025-07-01"),
        row(2025, "July Periodic", "N", 5000, 2),
        row(2026, "July Periodic", "B", 2500, 3, "2026-06-30"),
        row(2026, "July Periodic", "G", 150, 1, "2026-05-01"),
        row(2026, "July Periodic", "I", 600, 1),
        row(2026, "July Periodic", "N", 5000, 2),
        row(2026, "32-Day Pre-General", "C", 400, 2, "2026-09-28"),
        row(2026, "11-Day Pre-General", "F", 900, 4, "2026-10-19"),
        row(2026, "11-Day Pre-General", "N", 5600, 3),
    ]

    def test_contributions_and_transfers(self):
        t = ct.totals(self.ROWS, 2026)
        self.assertEqual(t["directContributions"], 3900)
        self.assertEqual(t["transfersIn"], 150)
        self.assertEqual(t["raised"], 4050)

    def test_last_reported_is_the_latest_contribution_or_transfer(self):
        # Spending and loan rows do not move it.
        self.assertEqual(ct.totals(self.ROWS, 2026)["lastContribution"], "2026-09-28")

    def test_owed_is_the_latest_reports_balance_not_a_sum(self):
        t = ct.totals(self.ROWS, 2026)
        self.assertEqual(t["owed"], 5600)
        self.assertEqual(t["owedReport"], "2026 11-Day Pre-General")

    def test_owed_is_zero_when_the_latest_report_lists_nothing_owed(self):
        rows = [r for r in self.ROWS if not (r["filing_desc"] == "11-Day Pre-General" and r["filing_sched_abbrev"] == "N")]
        self.assertEqual(ct.totals(rows, 2026)["owed"], 0)

    def test_owed_is_what_is_still_owed_not_what_was_first_borrowed(self):
        # Friends of Laura Jens-Smith, 2021: two $5,000 lines, one of them forgiven.
        rows = [row(2021, "Off Cycle", "N", 10000, 2, still_owed=5000)]
        self.assertEqual(ct.totals(rows, 2026)["owed"], 5000)

    def test_loans_received_and_this_cycle(self):
        t = ct.totals(self.ROWS, 2026)
        self.assertEqual(t["loansReceived"], 600)
        self.assertEqual(t["cycleRaised"], 2900)
        self.assertEqual(t["cycleItems"], 5)

    def test_reports_sort_in_filing_order(self):
        keys = [ct.report_key(row(2026, d, "A", 0)) for d in ("January Periodic", "July Periodic", "32-Day Pre-General", "27-Day Post-General")]
        self.assertEqual(keys, sorted(keys))
        self.assertLess(ct.report_key(row(2025, "27-Day Post-General", "A", 0)), ct.report_key(row(2026, "January Periodic", "A", 0)))

    def test_who_gave_adds_up_to_the_contributions(self):
        rows = [
            row(2025, "July Periodic", "A", 1000, 10, kind="Individual"),
            row(2025, "July Periodic", "A", 60, 2, kind="Unitemized"),
            row(2025, "July Periodic", "A", 40),  # no type and no name: small gifts, reported together
            row(2025, "July Periodic", "A", 300, kind="Candidate/Candidate Spouse"),
            row(2025, "July Periodic", "A", 200, kind="Candidate Family Member"),
            row(2025, "July Periodic", "A", 500, kind="Partnership including LLPs"),
            row(2025, "July Periodic", "A", 50, kind="Sole Proprietorship"),
            row(2026, "July Periodic", "B", 2500, 3),  # corporations never have a type
            row(2026, "July Periodic", "C", 700, kind="Political Action Committee (PAC)"),
            row(2026, "July Periodic", "C", 90),
            row(2026, "July Periodic", "G", 150),  # a transfer, counted on its own
            row(2026, "July Periodic", "F", 999),  # money spent
        ]
        t = ct.totals(rows, 2026)
        self.assertEqual(t["givers"], {"people": 1100, "family": 500, "corporations": 2500, "groups": 1340})
        self.assertEqual(sum(t["givers"].values()), t["directContributions"])

    def test_the_candidates_own_money_is_theirs_however_it_is_filed(self):
        for official, first, last in (("Sean Walter", "Sean", "Walter"), ("Sean Walter", "SEAN M", "WALTER"), ('Robert "Bob" Kern', "Bob", "Kern"),
                                      ('Robert "Bob" Kern', "Robert", "Kern"), ("Tim Hubbard", "Timothy", "Hubbard"), ("Honorable Jerome Halpin", "Jerome", "Halpin"),
                                      ("Laura Jens-Smith", "Laura", "Jens Smith"), ("Frank Beyrodt Jr.", "Frank", "Beyrodt Jr")):
            self.assertTrue(ct.is_own_name(official, first, last), (official, first, last))
        for official, first, last in (("Sean Walter", "Pat", "Walter"), ("Sean Walter", "Sean", "Walters"), ("Frank Beyrodt Jr.", "Frank", "Beyrodt Sr"),
                                      ("Frank Beyrodt Jr.", "Frank", "Beyrodt"), ("Tim Hubbard", "T", "Hubbard"), ("Tim Hubbard", None, None),
                                      ("Riverhead Republican Committee", "Riverhead", "Committee")):
            self.assertFalse(ct.is_own_name(official, first, last), (official, first, last))
        gifts = [{"flng_ent_first_name": "Sean", "flng_ent_last_name": "Walter", "amount": "1300"},
                 {"flng_ent_first_name": "Pat", "flng_ent_last_name": "Walter", "amount": "2025"}]
        self.assertEqual(ct.own_gifts(gifts, "Sean Walter"), 1300)
        rows = [row(2010, "July Periodic", "A", 5000, 20, kind="Individual"), row(2010, "July Periodic", "A", 525, 5, kind="Candidate Family Member")]
        t = ct.totals(rows, 2026, own=1300)
        self.assertEqual((t["givers"]["people"], t["givers"]["family"], t["raised"]), (3700, 1825, 5525))

    def test_the_search_for_own_gifts_covers_every_spelling_of_a_last_name(self):
        where = urllib.parse.parse_qs(urllib.parse.urlsplit(ct.own_gifts_url(["154927"], ["Jens-Smith", "Kern"], 2005, 2026)).query)["$where"][0]
        self.assertIn("like 'JENS%' or upper(flng_ent_last_name) like 'KERN%'", where)
        self.assertIn("cntrbr_type_desc='Individual'", where)

    def test_the_query_asks_who_gave(self):
        query = urllib.parse.parse_qs(urllib.parse.urlsplit(ct.query_url(["154927"], 2005, 2026)).query)
        self.assertIn("cntrbr_type_desc", query["$select"][0])
        self.assertIn("cntrbr_type_desc", query["$group"][0])

    def test_no_rows(self):
        t = ct.totals([], 2026)
        self.assertEqual((t["raised"], t["lastContribution"], t["owed"], t["owedReport"]), (0, None, 0, None))


class InternalTransfersTest(unittest.TestCase):
    def test_transfers_from_the_officials_own_committees_are_internal(self):
        rows = [
            {"flng_ent_name": "Friends Of Tim Hubbard", "amount": "7686.52"},
            {"flng_ent_name": "Riverhead Republican Committee", "amount": "1500"},
            {"flng_ent_first_name": "Tim", "flng_ent_last_name": "Hubbard", "amount": "50"},
        ]
        self.assertEqual(ct.internal_transfers(rows, ["Tim Hubbard for Supervisor", "Friends of Tim Hubbard"]), 7686.52)

    def test_money_from_an_earlier_committee_of_the_same_name_is_not_new(self):
        rows = [{"flng_ent_name": "Friends Of Laverne Tennenberg", "amount": "5986.11"}]
        self.assertEqual(ct.internal_transfers(rows, ["Friends of Laverne Tennenberg"]), 5986.11)

    def test_internal_transfers_are_not_counted_as_raised(self):
        rows = [row(2025, "July Periodic", "A", 1000), row(2025, "July Periodic", "G", 900),
                row(2025, "July Periodic", "D", 75), row(2025, "July Periodic", "M", 40)]
        t = ct.totals(rows, 2026, internal=600)
        self.assertEqual((t["transfersIn"], t["internalTransfers"], t["raised"]), (300, 600, 1300))
        self.assertEqual((t["inKind"], t["refunds"]), (75, 40))


class QueryTest(unittest.TestCase):
    def test_asks_for_the_pages_window(self):
        where = urllib.parse.parse_qs(urllib.parse.urlsplit(ct.query_url(["506796"], 2024, 2026)).query)["$where"][0]
        self.assertIn("filer_id in('506796')", where)
        self.assertIn("election_year in('2024','2025','2026')", where)


if __name__ == "__main__":
    unittest.main()
