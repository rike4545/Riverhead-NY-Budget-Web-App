"""Tests for the vote parsing in parse_meetings.py.

Both cases are the layout of real minutes that the parser got wrong:
- December 30, 2025: the last vote line ("NAYS: Robert Kern") ran into the next
  heading ("VI."), so Kern counted once instead of twice and was left out of the
  roster, and out of both votes, including the one he cast against.
- September 29, 2025: one resolution, so no member could reach the roster's
  minimum of two mentions, and the 4-1 vote was published with no votes at all.
"""

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from parse_meetings import parse_meeting  # noqa: E402

HEAD = """Town of Riverhead
Town Board Special Meeting Minutes
Tuesday, {date} – 10:00 AM

I.  Call to Order
The special meeting was called to order by Supervisor Hubbard at 10:09 am.
II.  Notice
IV.  Comments on Resolutions
V.  Resolutions
"""

TWO_VOTES = HEAD.format(date="December 30, 2025") + """ 1. 2025-1035 Ratifies Budget Adjustment for the Purchase of a New Dump Truck for
the Highway Department
RESULT: ADOPTED [UNANIMOUS]
MOVER: Councilwoman Denise Merrifield
SECONDER: Councilwoman Joann Waski
AYES: Tim Hubbard, Robert Kern, Denise Merrifield, Joann Waski
 2. 2025-1036 Approves Transfer of Funds for the Suffolk County Fiscal Year 2024 &
2025 Community Development Block Grant Funds
RESULT: ADOPTED [3 - 1]
MOVER: Councilwoman Joann Waski
SECONDER: Councilwoman Denise Merrifield
AYES: Tim Hubbard, Denise Merrifield, Joann Waski
NAYS: Robert Kern
VI.  Open Comments from the Public
John McAuliff spoke.
"""

ONE_VOTE = HEAD.format(date="September 29, 2025") + """ 1. 2025-806 Schedules a Public Hearing to Consider the Designation of The Jazz Loft, Inc.
RESULT: ADOPTED [4 - 1]
MOVER: Councilman Kenneth Rothwell
SECONDER: Councilman Robert Kern
AYES: Tim Hubbard, Kenneth Rothwell, Denise Merrifield, Joann Waski
NAYS: Robert Kern
VI.  Open Comments from the Public
VII.  Adjournment
"""


MISSPELT = HEAD.format(date="December 15, 2026") + """ 1. 2026-1084 Reappoints Ken Zilnicki to the Farmland Preservation Committee
RESULT: ADOPTED [4 - 0]
MOVER: Council Member Robert Kern
SECONDER: Council Member Denise Merrifield
AYES: Kenneth Rothwell, Robert Kern, Denise Merrifield, Joann Waski
ABSENT: Jerry Halpin
 2. 2026-1085 Reappoints Pastor Elias Salcedo to the Hispanic Development
Advisory Committee
RESULT: ADOPTED [4 - 0]
MOVER: Council Member Robert Kern
SECONDER: Council Member Denise Merrifield
AYES: Kenneth Rothwell, Robert Kern, Denise Merrifield, Joann Waski
ABSENTS: Jerry Halpin
VI.  Open Comments from the Public
"""


NO_COLON = HEAD.format(date="March 17, 2026") + """ 35. 2026-257 Zenith Building Addition Site Plan Preliminary Approval 301 E. Main Street
RESULT: ADOPTED [4 - 0]
MOVER: Councilwoman Joann Waski
SECONDER: Councilman Robert Kern
AYES: Kenneth Rothwell, Robert Kern, Denise Merrifield, Joann Waski
ABSTAIN Jerry Halpin
 36. 2026-258 Authorizes Something Else
RESULT: ADOPTED [UNANIMOUS]
MOVER: Councilman Robert Kern
SECONDER: Councilwoman Joann Waski
AYES: Jerry Halpin, Kenneth Rothwell, Robert Kern, Denise Merrifield, Joann Waski
VI.  Open Comments from the Public
"""

SUFFIX = HEAD.format(date="January 4, 2022") + """ 1. 2022-19 Appoints a Deputy Supervisor
RESULT: ADOPTED [4 TO 0]
MOVER: Tim Hubbard, Councilman
SECONDER: Frank Beyrodt Jr., Councilman
AYES: Aguiar, Beyrodt Jr., Rothwell, Kern
ABSTAIN: Hubbard
 2. 2022-20 Appoints Something Else
RESULT: ADOPTED [UNANIMOUS]
MOVER: Tim Hubbard, Councilman
SECONDER: Frank Beyrodt Jr., Councilman
AYES: Aguiar, Hubbard, Beyrodt Jr., Rothwell, Kern
VI.  Open Comments from the Public
"""


# June 2, 2026, as the stored text has it: both labels, then both names. The
# minutes PDF prints "NAYS: Jerry Halpin" and "ABSTAIN: Robert Kern" side by side.
SPLIT_COLUMNS = HEAD.format(date="June 2, 2026") + """ 27. 2026-553 Resolution Adopting Findings and Determination Pursuant to Article 2 of
the Eminent Domain Procedure Law
RESULT:  [3 - 1]
MOVER: Councilwoman Denise Merrifield
SECONDER: Councilwoman Joann Waski
AYES: Kenneth Rothwell, Denise Merrifield, Joann Waski
NAYS:

ABSTAIN:
Jerry Halpin

Robert Kern
 28. 2026-554 Authorizes the Supervisor to Execute an Agreement with SUSA Soccer
RESULT: ADOPTED [UNANIMOUS]
MOVER: Councilman Robert Kern
SECONDER: Councilwoman Joann Waski
AYES: Jerry Halpin, Kenneth Rothwell, Robert Kern, Denise Merrifield, Joann Waski
VI.  Open Comments from the Public
"""


def parse(text):
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / "2025-12-30-minutes.txt"
        p.write_text(text, encoding="utf-8")
        return parse_meeting(p)


class VoteParsing(unittest.TestCase):
    def test_a_heading_after_the_last_vote_line_does_not_join_it(self):
        m = parse(TWO_VOTES)
        self.assertEqual([r["last"] for r in m["roster"]], ["Hubbard", "Kern", "Merrifield", "Waski"])
        first, second = m["resolutions"]
        self.assertEqual(first["votes"], {"Hubbard": "aye", "Kern": "aye", "Merrifield": "aye", "Waski": "aye"})
        self.assertEqual(second["votes"], {"Hubbard": "aye", "Kern": "nay", "Merrifield": "aye", "Waski": "aye"})
        self.assertEqual(second["tag"], "split")

    def test_absents_is_read_as_absent(self):
        # December 15, 2026 wrote "ABSENTS:" three times; read as part of AYES it made Halpin a yes vote.
        m = parse(MISSPELT)
        self.assertEqual([r["votes"]["Halpin"] for r in m["resolutions"]], ["absent", "absent"])

    def test_a_label_without_its_colon(self):
        # March 17, 2026: "ABSTAIN Jerry Halpin" joined the AYES line and made his abstention a yes.
        first, _ = parse(NO_COLON)["resolutions"]
        self.assertEqual(first["votes"]["Halpin"], "abstain")
        self.assertEqual(sum(v == "aye" for v in first["votes"].values()), 4)

    def test_a_name_suffix_is_not_a_surname(self):
        # The 2022 and 2023 minutes write "Beyrodt Jr."; "Jr." as a surname never matched, so he read as absent.
        m = parse(SUFFIX)
        self.assertIn("Beyrodt", [r["last"] for r in m["roster"]])
        self.assertNotIn("Jr.", [r["last"] for r in m["roster"]])
        first, second = m["resolutions"]
        self.assertEqual((first["votes"]["Beyrodt"], first["votes"]["Hubbard"]), ("aye", "abstain"))
        self.assertEqual(second["votes"]["Beyrodt"], "aye")

    def test_names_after_two_empty_labels_go_to_them_in_order(self):
        first, second = parse(SPLIT_COLUMNS)["resolutions"]
        self.assertEqual((first["votes"]["Halpin"], first["votes"]["Kern"]), ("nay", "abstain"))
        self.assertEqual(sum(v == "aye" for v in first["votes"].values()), 3)
        self.assertEqual(second["votes"]["Halpin"], "aye")

    def test_a_meeting_with_one_resolution_keeps_its_vote(self):
        m = parse(ONE_VOTE)
        self.assertEqual(len(m["roster"]), 5)
        (only,) = m["resolutions"]
        self.assertEqual(only["votes"]["Kern"], "nay")
        self.assertEqual(sum(v == "aye" for v in only["votes"].values()), 4)


if __name__ == "__main__":
    unittest.main()
