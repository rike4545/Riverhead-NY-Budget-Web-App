#!/usr/bin/env python3
"""The published meeting records must be what the whole meeting pipeline makes
of the official sources stored in etl/data/meetings.

1. No meeting is published as a preliminary docket when its official Agenda
   Packet carries complete roll-call votes. apply_vote_packet_fallback.py
   upgrades exactly those meetings, with the same parser and the same test; a
   meeting left as a docket means a job ran parse_meetings.py without the rest
   of refresh_meeting_records.py. That is how 143 resolutions and their votes
   disappeared from four meetings in September 2026.
2. No workflow runs a meeting build step on its own: every workflow goes
   through etl/refresh_meeting_records.py.
3. Each resolution's votes add up to the tally the minutes print with its
   result, "[4 - 1]". The yes votes must match the first number. The second
   counts the no votes and, in some minutes, the abstentions too (2026-1047 is
   "[4 - 1]" with one abstention, 2026-553 "[3 - 1]" with one no and one
   abstention), so it must fall between the two. Four of the six misreadings
   of the minutes found in December 2026 broke this, so it would have caught
   them.
4. A resolution whose Minutes and Agenda Packet print different outcomes says
   so (``recordConflict``). On September 15, 2026 the Board tabled Resolution
   2026-856: the packet says "Tabled", the Minutes "ADOPTED [UNANIMOUS]".
"""

import json
import re
import unittest
from pathlib import Path

from parse_meetings import MEMBER_PARTY
from reconcile_meeting_sources import mark_record_conflicts, packet_results
from refresh_meeting_records import BUILD_STEPS
from vote_packet_parser import parse_vote_packet

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ROOT / "etl/data/meetings"
PUBLISHED = ROOT / "web/public/data/meetings"
WORKFLOWS = ROOT / ".github/workflows"


class PublishedMeetingRecordTests(unittest.TestCase):
    def test_no_meeting_with_packet_votes_is_left_as_a_docket(self):
        index = json.loads((PUBLISHED / "index.json").read_text(encoding="utf-8"))
        left_as_dockets = []
        for entry in index.get("meetings") or []:
            slug = entry.get("slug")
            packet = SOURCES / f"{slug}-vote-packet.txt"
            if not entry.get("preliminary") or not packet.exists():
                continue
            meeting = json.loads((PUBLISHED / f"{slug}.json").read_text(encoding="utf-8"))
            docket = meeting.get("docket") or []
            if not docket:
                continue
            parsed = parse_vote_packet(packet.read_text(encoding="utf-8", errors="ignore"), docket, MEMBER_PARTY)
            if parsed.get("complete"):
                left_as_dockets.append(f"{slug} ({parsed.get('mappedCount', len(docket))} resolutions)")
        self.assertEqual(
            left_as_dockets,
            [],
            "published as preliminary dockets although their Agenda Packets carry complete votes: "
            + ", ".join(left_as_dockets)
            + ". Run etl/refresh_meeting_records.py, not parse_meetings.py alone.",
        )

    def test_workflows_run_the_whole_meeting_sequence(self):
        partial = []
        for workflow in sorted(WORKFLOWS.glob("*.y*ml")):
            text = workflow.read_text(encoding="utf-8")
            for step in BUILD_STEPS:
                if re.search(rf"etl/{re.escape(step)}\b", text):
                    partial.append(f"{workflow.name} runs {step}")
        self.assertEqual(partial, [], "run etl/refresh_meeting_records.py instead: " + "; ".join(partial))

    def test_votes_add_up_to_the_printed_tally(self):
        tally = re.compile(r"\[(\d+)\s*(?:-|TO)\s*(\d+)\]", re.I)
        wrong = []
        for path in sorted(PUBLISHED.glob("20??-??-??.json")):
            meeting = json.loads(path.read_text(encoding="utf-8"))
            for r in meeting.get("resolutions", []):
                votes = list((r.get("votes") or {}).values())
                m = tally.search(r.get("result") or "")
                if not votes or not m:
                    continue
                yes, other = int(m.group(1)), int(m.group(2))
                ayes, nays, abstains = votes.count("aye"), votes.count("nay"), votes.count("abstain")
                if ayes != yes or not nays <= other <= nays + abstains:
                    wrong.append(f"{path.stem} {r.get('number')} {r.get('result')}: {ayes} yes, {nays} no, {abstains} abstained")
        self.assertEqual(wrong, [], "parsed votes differ from the printed tally:\n" + "\n".join(wrong))

    def test_a_result_the_town_records_two_ways_is_marked(self):
        packet = "\n".join([
            "TB Resolution 2026-1", "THE VOTE ", " ", "RESULT: Tabled ", "MOVER: A",
            "TB Resolution 2026-2", "THE VOTE", "RESULT: Adopted",
            "TB Resolution 2026-3", "THE VOTE", "RESULT:", "MOVER: B",
            "TB Resolution 2026-4", "THE VOTE", "RESULT: Withdrawn",
        ])
        self.assertEqual(packet_results(packet), {"2026-1": "Tabled", "2026-2": "Adopted", "2026-4": "Withdrawn"})
        items = [
            {"number": "2026-1", "result": "ADOPTED [UNANIMOUS]"},
            {"number": "2026-2", "result": "[UNANIMOUS]", "recordConflict": {"minutes": "old", "packet": "old"}},
            {"number": "2026-3", "result": "TABLED [UNANIMOUS]"},
            {"number": "2026-4", "result": "TABLED [5 - 0]"},
        ]
        self.assertEqual(mark_record_conflicts(items, packet), ["2026-1"])
        self.assertEqual(items[0]["recordConflict"], {"minutes": "ADOPTED [UNANIMOUS]", "packet": "Tabled"})
        self.assertNotIn("recordConflict", items[1])

    def test_published_conflicts_match_the_stored_packets(self):
        for path in sorted(PUBLISHED.glob("20??-??-??.json")):
            meeting = json.loads(path.read_text(encoding="utf-8"))
            packet = SOURCES / f"{path.stem}-vote-packet.txt"
            if (meeting.get("officialRecord") or {}).get("voteSourceKind") != "minutes" or not packet.exists():
                continue
            published = [r["number"] for r in meeting["resolutions"] if r.get("recordConflict")]
            rebuilt = mark_record_conflicts([dict(r) for r in meeting["resolutions"]], packet.read_text(encoding="utf-8", errors="ignore"))
            self.assertEqual(published, rebuilt, f"{path.stem}: run etl/refresh_meeting_records.py --offline")


if __name__ == "__main__":
    unittest.main()
