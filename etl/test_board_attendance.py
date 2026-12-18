"""Tests for build_board_attendance.py."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_board_attendance as att  # noqa: E402

BOARD = ["Sup", "Ann", "Bob", "Cal", "Dee"]
ROSTER = [{"last": "Sup", "name": "Sam Sup", "title": "Supervisor"}] + [{"last": x, "name": f"A {x}", "title": "Councilman"} for x in BOARD[1:]]


def res(votes, adopted=True, tag="unanimous", number="2025-1"):
    return {"number": number, "title": "T", "result": "R", "adopted": adopted, "tag": tag, "votes": votes}


def everyone(v="aye", **changes):
    votes = {x: v for x in BOARD}
    for k, val in changes.items():
        if val is None:
            votes.pop(k)
        else:
            votes[k] = val
    return votes


def meeting(slug, *resolutions, roster=ROSTER):
    return {"slug": slug, "type": "Regular Meeting", "roster": roster, "resolutions": list(resolutions)}


class Attendance(unittest.TestCase):
    def test_left_off_every_vote_is_a_missed_meeting(self):
        # The newer minutes list only yes and no votes, so the member is simply absent from the record.
        d = att.build([meeting("2025-01-07", res(everyone()), res(everyone())), meeting("2025-07-15", res(everyone(Bob=None)), res(everyone(Bob=None)))])
        bob = next(m for m in d["members"] if m["last"] == "Bob")
        self.assertEqual((bob["meetings"], bob["missed"], bob["partly"], bob["votes"], bob["votesMissed"]), (2, 1, 0, 4, 2))
        self.assertEqual(d["absences"], [{"date": "2025-07-15", "type": "Regular Meeting", "resolutions": 2, "missedAll": ["Bob"], "missedSome": []}])

    def test_recorded_absent_on_some_votes_is_a_partial_meeting(self):
        d = att.build([meeting("2025-01-07", res(everyone(Cal="absent")), res(everyone()), res(everyone()))])
        cal = next(m for m in d["members"] if m["last"] == "Cal")
        self.assertEqual((cal["missed"], cal["partly"], cal["votesMissed"]), (0, 1, 1))
        self.assertEqual(d["absences"][0]["missedSome"], [{"last": "Cal", "missed": 1, "numbers": ["2025-1"]}])

    def test_an_abstention_is_not_a_missed_vote(self):
        d = att.build([meeting("2025-01-07", res(everyone(Dee="abstain")))])
        self.assertEqual(d["absences"], [])
        self.assertEqual(d["implications"]["withEmptySeat"], 0)

    def test_a_failed_vote_an_absence_could_have_decided(self):
        close = res(everyone(Ann="nay", Bob="absent", Cal=None), adopted=False, tag="failed", number="2025-9")
        rejected = res(everyone("nay"), adopted=False, tag="failed", number="2025-10")
        d = att.build([meeting("2025-01-07", close, rejected)])
        self.assertEqual([x["number"] for x in d["implications"]["couldHaveChanged"]], ["2025-9"])
        self.assertEqual(d["implications"]["couldHaveChanged"][0]["missing"], ["Bob", "Cal"])
        self.assertEqual([x["number"] for x in d["implications"]["failed"]], ["2025-9", "2025-10"])

    def test_a_tabled_item_is_not_a_failed_vote(self):
        d = att.build([meeting("2025-01-07", res(everyone(Bob="absent", Cal="absent", Dee="absent"), adopted=False, tag="tabled"))])
        self.assertEqual(d["implications"]["couldHaveChanged"], [])

    def test_passing_with_three_votes_and_a_seat_empty(self):
        # Bob votes at the first meeting, so he is on the year's Board when he is left off later.
        first = meeting("2025-01-07", res(everyone()))
        d = att.build([first, meeting("2025-02-04", res(everyone(Ann="nay", Bob=None), tag="split"), res(everyone(Bob=None)))])
        self.assertEqual(len(d["implications"]["bareMinimum"]), 1)
        self.assertEqual(d["implications"]["threeVoting"], 0)
        d = att.build([first, meeting("2025-02-04", res(everyone(Bob=None, Cal="absent")))])
        self.assertEqual(d["implications"]["threeVoting"], 1)

    def test_the_supervisor_comes_first_and_their_absences_are_listed(self):
        d = att.build([meeting("2026-12-15", res(everyone(Sup="absent")), res(everyone(Sup="absent")))])
        self.assertEqual(d["years"]["2026"]["members"][0], "Sup")
        self.assertEqual(d["supervisorAbsent"], ["2026-12-15"])

    def test_a_meeting_without_votes_is_kept_apart(self):
        d = att.build([meeting("2025-07-24", res({}, tag="tabled")), meeting("2025-08-05", res(everyone()))])
        self.assertEqual([w["date"] for w in d["withoutVotes"]], ["2025-07-24"])
        self.assertEqual(d["meetings"], 1)

    def test_a_board_that_is_not_five_people_is_noted(self):
        d = att.build([meeting("2025-01-07", res({"Ann": "aye", "Bob": "aye", "Cal": "aye", "Dee": "aye", "Sup": "aye", "New": "aye"}))])
        self.assertTrue(any("not five" in n for n in d["notes"]))

    def test_a_roll_call_that_disagrees_with_the_votes_is_noted(self):
        d = att.build([meeting("2025-03-04", res(everyone(Sup="absent")))], {"2025-03-04": {"Sup": "Absent", "Ann": "Absent"}})
        self.assertEqual(d["notes"], ["2025-03-04: Ann is listed absent but voted on 1 of 1"])

    def test_reads_the_attendance_table_in_the_minutes(self):
        self.assertEqual(att.roll_call("2025-03-04"), {"Hubbard": "Absent", "Rothwell": "Present", "Kern": "Present", "Merrifield": "Present", "Waski": "Present"})
        self.assertEqual(att.roll_call("2026-12-15"), {})


if __name__ == "__main__":
    unittest.main()
