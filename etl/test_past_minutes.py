"""Tests for import_past_minutes.py, and for the minutes it keeps (etl/data/past-minutes)."""

import json
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import import_past_minutes as past  # noqa: E402
from build_board_attendance import PAST, attendance_list, roll_call  # noqa: E402
from parse_meetings import parse_meeting  # noqa: E402

MEETINGS = json.loads((PAST / "manifest.json").read_text(encoding="utf-8"))["meetings"]

SPOKEN = """Town of Riverhead
Tuesday, June 4, 2019 – 2:00 PM
Attendee Name Title Status Arrived
Laura Jens-Smith Town Supervisor Present
James Wooten Councilman Absent
II. INVOCATION
A resident's letter
XI. RESOLUTIONS
1. 2019-444  Adopts a Local Law
Councilman Hubbard: “So moved.”
The Vote: “Kent.”
Councilwoman Kent: “I vote yes.”
RESULT: ADOPTED [UNANIMOUS]
AYES: Jens-Smith, Hubbard, Kent
ABSENT: James Wooten
XII. PROCLAMATION
Given to a resident
XIII. RESOLUTIONS
2. 2019-445  Pays Bills
RESULT: ADOPTED [UNANIMOUS]
AYES: Jens-Smith, Hubbard, Kent
XIV. OPENT COMMENTS FROM THE PUBLIC
Someone who lives here spoke.
"""


def entry(date, event=1, minutes=True, opened="2:00 PM", special=False, scanned=False):
    held = {"layout": "table", "fileId": event, **({"scanned": True} if scanned else {})}
    return {"date": date, "eventId": event, "special": special, "minutes": held if minutes else None, "opened": opened, "text": f"text {event}\n"}


class Keeping(unittest.TestCase):
    def test_only_the_heading_the_table_and_the_votes(self):
        kept = past.trim(SPOKEN)
        for gone in ("letter", "So moved", "I vote yes", "Given to a resident", "Someone who lives here"):
            self.assertNotIn(gone, kept)
        for held in ("James Wooten Councilman Absent", "2019-444", "ABSENT: James Wooten", "2019-445", past.CUT):
            self.assertIn(held, kept)

    def test_a_meeting_filed_twice_is_kept_once(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(past, "PAST", Path(tmp)):
            out = past.keep([entry("2018-09-13", 2, opened="10:17 AM", special=True, scanned=True), entry("2018-09-13", 1, opened="10:17 AM")])
            self.assertEqual(out, {"2018-09-13": {"eventId": 1, "special": True, "minutes": {"layout": "table", "fileId": 1}}})
            self.assertEqual((Path(tmp) / "2018-09-13.txt").read_text(), "text 1\n")

    def test_a_second_meeting_on_a_day_is_its_own(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(past, "PAST", Path(tmp)):
            self.assertEqual(list(past.keep([entry("2018-11-07", 1), entry("2018-11-07", 2, opened="7:35 PM")])), ["2018-11-07", "2018-11-07-2"])

    def test_a_list_that_disagrees_with_the_roll_calls_stops_it(self):
        calls = "The Vote: “Giglio, yes; Wooten, yes; Walter, yes. Resolution adopted.”\n" * 5
        lists = "PRESENT\nSean Walter Supervisor\nJames Wooten Councilman\nABSENT\n{}\nALSO PRESENT:\n"
        past.check_calls("2016-01-05", lists.format("John Dunleavy Councilman") + calls)
        with self.assertRaises(SystemExit):
            past.check_calls("2016-01-05", lists.format("Jodi Giglio Councilwoman") + calls)
        with self.assertRaises(SystemExit):
            past.check_calls("2016-01-05", "PRESENT\nSean Walter Supervisor\nTimothy Hubbard Councilman\nALSO PRESENT:\n" + calls)


class Kept(unittest.TestCase):
    def test_every_set_of_minutes_has_its_file(self):
        have = {p.stem for p in PAST.glob("*.txt")}
        self.assertEqual(have, {s for s, m in MEETINGS.items() if m["minutes"] and m["minutes"]["layout"] != "agenda"})
        self.assertEqual(sorted(s for s, m in MEETINGS.items() if not m["minutes"]), [
            "2015-02-26", "2016-12-20", "2019-02-20", "2020-03-17", "2020-04-21", "2020-05-20", "2021-02-02", "2022-05-03", "2023-09-19"])

    def test_every_file_says_who_came_or_how_they_voted(self):
        for slug, m in MEETINGS.items():
            if not m["minutes"] or m["minutes"]["layout"] == "agenda":
                continue
            text = (PAST / f"{slug}.txt").read_text(encoding="utf-8")
            if m["minutes"]["layout"] == "list":
                self.assertGreaterEqual(len(attendance_list(text)[0]), 3, slug)
            elif not roll_call(text):
                self.assertTrue(parse_meeting(PAST / f"{slug}.txt")["resolutions"] or slug == "2024-09-26", slug)

    def test_no_votes_are_missing(self):
        self.assertEqual(past.gaps(MEETINGS), [])

    def test_a_vote_that_was_not_read_is_noticed(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(past, "PAST", Path(tmp)):
            for slug in ("2024-06-04", "2024-06-18"):
                (Path(tmp) / f"{slug}.txt").write_text((PAST / f"{slug}.txt").read_text(encoding="utf-8"), encoding="utf-8")
            text = (Path(tmp) / "2024-06-04.txt").read_text(encoding="utf-8")
            number = re.findall(r"^\d+\. +(2024-\d+)", text, re.M)[3]
            (Path(tmp) / "2024-06-04.txt").write_text(text.replace(number, "Said by someone"), encoding="utf-8")
            found = past.gaps({s: MEETINGS[s] for s in ("2024-06-04", "2024-06-18")})
            self.assertTrue(any(number in f for f in found), found)

    def test_nothing_personal_was_kept(self):
        for path in PAST.glob("*.txt"):
            text = path.read_text(encoding="utf-8")
            self.assertNotRegex(text, r"[\w.+-]+@[\w-]+\.\w", path.name)
            # The Town Clerk's office is in every heading.
            self.assertEqual(set(re.findall(r"\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b", text)) - {"631-727-3200"}, set(), path.name)
            for line in text.split("\n"):
                self.assertNotRegex(line, r"^\s*(?:Supervisor|Councilman|Councilwoman) [A-Z][\w-]+: *“", path.name)


if __name__ == "__main__":
    unittest.main()
