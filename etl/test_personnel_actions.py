#!/usr/bin/env python3
"""Tests for build_personnel_actions.py: which resolutions count as personnel
actions, the sentence it quotes, and the roster match, which must come from
the file number alone."""

import csv
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_personnel_actions as pa  # noqa: E402

PACKET = """
TB Resolution 2026-962

POLICE DISCIPLINARY CHARGES

Councilman Rothwell offered the following resolution,
which was seconded by Councilman Kern

          WHEREAS, Chief of Police Edward J. Frost has filed disciplinary charges against
employee #GFZ000347.

THE VOTE

RESULT: Adopted
FISCAL IMPACT STATEMENT
B.     Title of Proposed Legislation: Police Disciplinary Charges
TB Resolution 2026-888

AUTHORIZES THE ATTENDANCE OF ONE POLICE DEPARTMENT EMPLOYEE TO ATTEND A
CONFERENCE

Councilwoman Merrifield offered the following resolution,

          RESOLVED, that the Town Board hereby authorizes employee #GFZ000152 to attend
TB Resolution 2026-827

RATIFIES THE AUTHORIZATION FOR THE SUPERVISOR TO EXECUTE AND AGREEMENT WITH A
TOWN EMPLOYEE

Councilman Kern offered the following resolution,

          WHEREAS, the Town Board has reviewed and considered the terms of an Agreement
concerning the retirement and separation of Town Employee GFZ000397 from Town
employment; and

THE VOTE

RESULT:

TB Resolution 2026-1077

RATIFIES THE REINSTATEMENT OF A POLICE DEPARTMENT EMPLOYEE

Councilwoman Merrifield offered the following resolution,

           WHEREAS, The Chief of Police, Edward J. Frost, has filed disciplinary charges against
employee #GFZ000347.

          NOW THEREFORE BE IT RESOLVED, that the Town Board hereby amends Town
Board Resolution #2026-962 and authorizes the return to work of employee #GFZ000347
against whom disciplinary charges have been filed. The date of return to work will be at the sole
discretion of the Chief of Police.

THE VOTE

RESULT:

MOVER: Councilwoman Denise Merrifield
SECONDER: Councilwoman Joann Waski
"""


class ParseTest(unittest.TestCase):
    def setUp(self):
        self.found = {r["number"]: r for r in pa.resolutions(PACKET)}

    def test_titles_stop_at_the_mover(self):
        self.assertEqual(self.found["2026-962"]["title"], "POLICE DISCIPLINARY CHARGES")
        self.assertEqual(self.found["2026-888"]["title"], "AUTHORIZES THE ATTENDANCE OF ONE POLICE DEPARTMENT EMPLOYEE TO ATTEND A CONFERENCE")

    def test_kinds(self):
        self.assertEqual(pa.kind_of(self.found["2026-962"]["title"]), "discipline")
        self.assertIsNone(pa.kind_of(self.found["2026-888"]["title"]))
        # The agreement's title does not say what it is; its clauses do.
        self.assertIsNone(pa.kind_of(self.found["2026-827"]["title"]))
        self.assertEqual(pa.kind_of(self.found["2026-827"]["body"].split("THE VOTE")[0]), "separation")

    def test_results(self):
        self.assertEqual(self.found["2026-962"]["result"], "Adopted")
        self.assertIsNone(self.found["2026-827"]["result"])
        # The packet left this one blank, and the line after it names the mover.
        self.assertIsNone(self.found["2026-1077"]["result"])

    def test_a_reinstatement_is_not_listed_as_charges(self):
        r = self.found["2026-1077"]
        self.assertEqual(pa.kind_of(r["title"]), "reinstatement")
        self.assertEqual(
            pa.quote(r["body"], "000347", act=True),
            "RESOLVED, that the Town Board hereby amends Town Board Resolution #2026-962 and authorizes the return to work of "
            "employee #GFZ000347 against whom disciplinary charges have been filed",
        )
        # Where nothing the Board did names the number, the recital does.
        self.assertTrue(pa.quote(self.found["2026-962"]["body"], "000347", act=True).startswith("WHEREAS, Chief of Police"))

    def test_quote_is_the_resolutions_own_sentence(self):
        self.assertEqual(
            pa.quote(self.found["2026-962"]["body"], "000347"),
            "WHEREAS, Chief of Police Edward J. Frost has filed disciplinary charges against employee #GFZ000347",
        )


UNION_RESOLUTION = """
TB Resolution 2025-353

AUTHORIZES SUPERVISOR TO EXECUTE A STIPULATION WITH LOCAL 1000, AFSCME, AFL-CIO

Councilman Rothwell offered the following resolution,
which was seconded by Councilman Kern

          WHEREAS, Doris Strange has been an employee of the Town of Riverhead since
September 13, 1993 serving in the title of Account Clerk in the Recreation department; and
          NOW, THEREFORE, BE IT
          RESOLVED, that the Town Board approves the attached Stipulation; and be it further,
          RESOLVED, that all Town Hall Departments may review and obtain a copy of this resolution.

THE VOTE
AYES: Hubbard, Kenneth Rothwell, Kern
"""


class UnionTest(unittest.TestCase):
    def test_both_police_unions(self):
        title = "Ratifies Authorization For Supervisor To Execute An Agreement Between The Town Of Riverhead And The Riverhead Police Benevolent Association And Superior Officers Association"
        self.assertEqual(pa.union_of(title), "Police Benevolent Association and Superior Officers Association")
        self.assertEqual(pa.union_of("Stipulation with Local 1000, AFSCME"), "CSEA")

    def test_clauses_drop_fragments_and_filing_boilerplate(self):
        body = next(pa.resolutions(UNION_RESOLUTION))["body"]
        got = pa.clauses(body)
        self.assertEqual(len(got), 2)
        self.assertTrue(got[0].startswith("WHEREAS, Doris Strange has been an employee"))
        self.assertEqual(got[1], "RESOLVED, that the Town Board approves the attached Stipulation")

    def test_named_people_come_from_the_clauses_not_the_vote(self):
        body = next(pa.resolutions(UNION_RESOLUTION))["body"]
        jobs = {"Strange, Doris L": {}, "Rothwell, Kenneth T": {}}
        self.assertEqual(pa.named_people(" ".join(pa.clauses(body, limit=50, length=10_000)), jobs), ["Strange, Doris L"])


class AttachmentTest(unittest.TestCase):
    def test_skips_the_boilerplate_clauses(self):
        ocr = ("AGREEMENT dated July __, 2026 by and between the Town and the PBA. WHEREAS, the Town and the PBA are "
               "parties to a collective bargaining agreement; and WHEREAS, the Town Board is desirous of offering a "
               "program incentive for voluntary retirement; and WHEREAS, the PBA has considered the terms")
        self.assertEqual(pa.attachment_summary(ocr), "WHEREAS, the Town Board is desirous of offering a program incentive for voluntary retirement")

    def test_numbered_terms_when_there_is_no_whereas(self):
        self.assertEqual(pa.attachment_summary("In the Matter of CSEA 1. The Improper Practice Charge will be withdrawn. 2. Other"), "1. The Improper Practice Charge will be withdrawn.")


class ReviewGateTest(unittest.TestCase):
    action = {"resolution": "2026-962", "fileNumber": "000347", "people": [{"name": "Bianco, William A"}]}
    approved = {("2026-962", "000347"): {"names": ["Bianco, William A"], "decision": "publish", "reviewed": "2026-10-22", "reviewAgainBy": "2027-01-22", "basis": "checked"}}

    def test_no_review_means_no_name(self):
        self.assertEqual(pa.review_state(self.action, {}, "2026-10-22")[0], "pending")

    def test_approval_is_for_the_names_it_lists(self):
        other = {k: {**v, "names": ["Someone, Else"]} for k, v in self.approved.items()}
        self.assertEqual(pa.review_state(self.action, other, "2026-10-22")[0], "pending")

    def test_approved_until_it_lapses(self):
        self.assertEqual(pa.review_state(self.action, self.approved, "2026-10-22")[0], "publish")
        self.assertEqual(pa.review_state(self.action, self.approved, "2027-02-01")[0], "pending")

    def test_withhold_is_kept(self):
        held = {k: {**v, "decision": "withhold"} for k, v in self.approved.items()}
        self.assertEqual(pa.review_state(self.action, held, "2026-10-22")[0], "withheld")

    def test_no_roster_match(self):
        self.assertEqual(pa.review_state({**self.action, "people": []}, self.approved, "2026-10-22")[0], "no-match")


class RedactTest(unittest.TestCase):
    def test_removes_what_section_89_2b_lists(self):
        text, found = pa.redact("employee #GFZ000347, SSN 123-45-6789, cell 631-555-0100, jdoe@example.com")
        self.assertNotIn("123-45-6789", text)
        self.assertNotIn("631-555-0100", text)
        self.assertNotIn("jdoe@example.com", text)
        self.assertEqual(found, ["social security number", "phone number", "e-mail address"])

    def test_leaves_file_numbers_dates_and_dollars(self):
        text = "terminates employee GFZ001716 effective October 5, 2026 at $1,603"
        self.assertEqual(pa.redact(text), (text, []))


class OutputTest(unittest.TestCase):
    """The committed output, against the roster it was matched to."""

    def test_every_name_is_the_rosters_for_that_number(self):
        with open(pa.PAYROLL / "gfz-code-lookup.csv", newline="") as f:
            roster = {}
            for r in csv.DictReader(f):
                if r["File Number"].strip().isdigit():
                    roster.setdefault(r["File Number"].strip(), []).append(r["Payroll Name"].strip())
        out = pa.build()
        self.assertTrue(out["actions"], "no personnel actions found")
        # The December 15, 2026 packet has no result; the minutes, and so this site's meeting record, do.
        back = next(a for a in out["actions"] if a["resolution"] == "2026-1077")
        self.assertEqual((back["kind"], back["result"]), ("reinstatement", "ADOPTED [4 - 0]"))
        for a in out["actions"]:
            self.assertIn(a["kind"], {k for k, _ in pa.KINDS})
            # A published name is the roster's; anything else shows no name.
            want = roster.get(a["fileNumber"], []) if a["review"]["state"] == "publish" else []
            self.assertEqual([p["name"] for p in a["people"]], want, a["resolution"])
            source = (pa.ROOT / a["source"]).read_text(errors="replace")
            self.assertIn(a["fileNumber"], source)


if __name__ == "__main__":
    unittest.main()
