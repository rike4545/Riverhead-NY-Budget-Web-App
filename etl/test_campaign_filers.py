"""Tests for etl/build_campaign_filers.py: it never asks for an address or a
treasurer, a new open Riverhead filer is dated once and reported once, and an
answer that has lost its Riverhead rows leaves the published file alone."""

import json
import os
import sys
import tempfile
import unittest
import urllib.parse
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_campaign_filers as cf  # noqa: E402


def row(fid, name, status="ACTIVE", kind="Authorized Single Candidate Committee", office=None, town="Riverhead,Town"):
    r = {"filer_id": fid, "filer_name": name, "filer_status": status}
    if kind:
        r["committee_type_desc"] = kind
    if office:
        r["office_desc"] = office
    if town:
        r["municipality_desc_subdivision"] = town
    return r


class RequestTest(unittest.TestCase):
    def test_never_asks_for_an_address_or_a_treasurer(self):
        select = urllib.parse.parse_qs(urllib.parse.urlsplit(cf.list_url(["448"])).query)["$select"][0].split(",")
        self.assertEqual(select, list(cf.FIELDS))
        for column in select:
            self.assertNotRegex(column, r"address|city|state|zip|treasurer")

    def test_asks_for_riverhead_and_for_the_committees_with_cards(self):
        where = urllib.parse.parse_qs(urllib.parse.urlsplit(cf.list_url(["448", "2200"])).query)["$where"][0]
        self.assertIn("like 'RIVERHEAD,%'", where)
        self.assertIn("filer_id in('448','2200')", where)

    def test_the_latest_entry_leaves_out_repeated_loans_and_future_dates(self):
        where = urllib.parse.parse_qs(urllib.parse.urlsplit(cf.latest_url(["448"], "2026-12-23")).query)["$where"][0]
        self.assertIn("filing_sched_abbrev!='N'", where)
        self.assertIn("sched_date<='2026-12-23T23:59:59'", where)


class FilersTest(unittest.TestCase):
    ROWS = [
        row("9", "Friends  of  A"),
        row("8", "Friends of B", status="TERMINATED"),
        row("7", "Friends of C", status="TERMINATED"),
        row("6", "Friends of D", town="Suffolk,County"),
        row("5", "Kevin  Example", kind=None, office="Council Member"),
    ]

    def test_keeps_open_riverhead_filers_and_every_tracked_committee(self):
        got = {f["id"]: f for f in cf.filers(self.ROWS, [{"filer_id": "9", "latest": "2026-05-01T00:00:00.000"}], ["8", "6"])}
        self.assertEqual(set(got), {"9", "8", "6", "5"})  # 7 is closed and has no card
        self.assertEqual((got["9"]["name"], got["9"]["latest"], got["9"]["open"]), ("Friends of A", "2026-05-01", True))
        self.assertEqual((got["8"]["open"], got["8"]["latest"]), (False, None))
        self.assertFalse(got["6"]["riverhead"])
        self.assertEqual((got["5"]["kind"], got["5"]["office"]), ("candidate", "Council Member"))

    def test_a_new_open_filer_is_dated_once(self):
        first = cf.filers(self.ROWS[:1], [], [])
        self.assertEqual(cf.date_new(first, None, "2026-12-23"), [])  # the first run is the baseline
        second = cf.filers(self.ROWS[:1] + [row("10", "Friends of E")], [], [])
        self.assertEqual([f["id"] for f in cf.date_new(second, {"filers": first}, "2027-01-04")], ["10"])
        third = cf.filers(self.ROWS[:1] + [row("10", "Friends of E")], [], [])
        self.assertEqual(cf.date_new(third, {"filers": second}, "2027-01-11"), [])
        self.assertEqual({f["id"]: f.get("added") for f in third}, {"9": None, "10": "2027-01-04"})

    def test_a_closed_or_out_of_town_filer_is_not_news(self):
        current = cf.filers(self.ROWS, [], ["8", "6"])
        self.assertEqual({f["id"] for f in cf.date_new(current, {"filers": []}, "2027-01-04")}, {"9", "5"})


class IssueTest(unittest.TestCase):
    NEW = [{"id": "11", "name": "Friends of @someone [x](http://y)`", "kind": "committee", "type": "Authorized Single Candidate Committee", "office": None}]

    def test_nothing_in_a_name_can_be_a_mention_a_link_or_markup(self):
        line = next(l for l in cf.issue_body(self.NEW).split("\n") if l.startswith("- "))
        self.assertEqual(line, "- `Friends of someone x(http//y)`, filer 11 (Authorized Single Candidate Committee)")

    def test_the_workflow_gets_the_text_only_when_there_is_something_new(self):
        with tempfile.TemporaryDirectory() as d, mock.patch.dict(os.environ, {"GITHUB_OUTPUT": f"{d}/out"}):
            cf.tell_workflow([])
            self.assertEqual(Path(d, "out").read_text(), "new=false\n")
            cf.tell_workflow(self.NEW)
            text = Path(d, "out").read_text()
        self.assertIn("new=true\nbody<<end-", text)
        self.assertEqual(text.split("body<<")[1].split("\n")[0], text.rstrip("\n").split("\n")[-1])


class RunTest(unittest.TestCase):
    """main() against a stand-in for data.ny.gov."""

    def run_with(self, rows, previous=None):
        with tempfile.TemporaryDirectory() as d:
            officials, out = Path(d, "finance.json"), Path(d, "filers.json")
            officials.write_text(json.dumps({"officials": [{"filerIDs": [{"filerID": "9"}]}]}))
            if previous is not None:
                out.write_text(json.dumps(previous))
            answers = [json.dumps(rows).encode(), json.dumps([]).encode()]
            with mock.patch.object(cf, "OFFICIALS", officials), mock.patch.object(cf, "OUT", out), \
                    mock.patch.object(cf, "ROOT", Path(d)), mock.patch.object(cf, "http_get", side_effect=answers), \
                    mock.patch.dict(os.environ, {"GITHUB_OUTPUT": ""}):
                cf.main()
            return json.loads(out.read_text())

    FULL = [row("9", "Friends of A")] + [row(str(1000 + i), f"Old {i}", status="TERMINATED") for i in range(120)]

    def test_an_answer_with_few_riverhead_filers_changes_nothing(self):
        before = {"watchBegan": "2026-12-23", "fetchedOn": "2026-12-23", "filers": [{"id": "9"}]}
        self.assertEqual(self.run_with(self.FULL[:5], before), before)

    def test_an_answer_without_a_tracked_committee_changes_nothing(self):
        before = {"watchBegan": "2026-12-23", "fetchedOn": "2026-12-23", "filers": [{"id": "9"}]}
        self.assertEqual(self.run_with(self.FULL[1:], before), before)

    def test_a_good_answer_is_written_and_keeps_the_day_the_watch_began(self):
        got = self.run_with(self.FULL, {"watchBegan": "2026-12-23", "fetchedOn": "2026-12-23", "filers": []})
        self.assertEqual((got["watchBegan"], [f["id"] for f in got["filers"]]), ("2026-12-23", ["9"]))
        self.assertIn("added", got["filers"][0])


if __name__ == "__main__":
    unittest.main()
