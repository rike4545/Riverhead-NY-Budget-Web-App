"""Tests for build_board_attendance.py."""

import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_board_attendance as att  # noqa: E402

BOARD = ["Sup", "Ann", "Bob", "Cal", "Dee"]


def term(last, office="council", starts="2024-01-01", ends="2027-12-31"):
    return {"last": last, "name": f"A {last}", "office": office, "starts": starts, "ends": ends}


TERMS = [term("Sup", "supervisor")] + [term(x) for x in BOARD[1:]]


def res(votes, adopted=True, tag="unanimous", number="2025-1", result="R"):
    return {"number": number, "title": "T", "result": result, "adopted": adopted, "tag": tag, "votes": votes}


def everyone(v="aye", **changes):
    votes = {x: v for x in BOARD}
    for k, val in changes.items():
        if val is None:
            votes.pop(k)
        else:
            votes[k] = val
    return votes


def meeting(slug, *resolutions, kind="Regular Meeting", **more):
    return {"slug": slug, "type": kind, "resolutions": list(resolutions), **more}


def of(data, last):
    return [t for t in data["terms"] if t["last"] == last]


class Counting(unittest.TestCase):
    def test_left_off_every_vote_is_a_missed_meeting(self):
        # The newer minutes list only yes and no votes, so the member is simply absent from the record.
        d = att.build([meeting("2025-01-07", res(everyone()), res(everyone())), meeting("2025-07-15", res(everyone(Bob=None)), res(everyone(Bob=None)))], TERMS)
        (bob,) = of(d, "Bob")
        self.assertEqual((bob["meetings"], bob["missed"], bob["partly"], bob["votes"], bob["votesMissed"]), (2, 1, 0, 4, 2))
        self.assertEqual(d["absences"], [{"date": "2025-07-15", "type": "Regular Meeting", "votes": 2, "missedAll": ["Bob"], "missedSome": []}])

    def test_absent_for_some_votes_is_part_of_a_meeting(self):
        d = att.build([meeting("2025-01-07", res(everyone(Cal="absent")), res(everyone()), res(everyone()))], TERMS)
        (cal,) = of(d, "Cal")
        self.assertEqual((cal["missed"], cal["partly"], cal["votesMissed"], cal["byYear"]["2025"]["marks"]), (0, 1, 1, "m"))
        self.assertEqual(d["absences"][0]["missedSome"], [{"last": "Cal", "missed": 1, "numbers": ["2025-1"]}])

    def test_an_abstention_is_not_a_missed_vote(self):
        d = att.build([meeting("2025-01-07", res(everyone(Dee="abstain")))], TERMS)
        self.assertEqual(d["absences"], [])
        self.assertEqual(d["implications"]["withEmptySeat"], 0)

    def test_each_term_and_each_year_has_its_own_count(self):
        terms = [term("Sup", "supervisor"), term("Ann", ends="2025-12-31"), term("Ann", starts="2026-01-01", ends="2028-12-31"), *TERMS[2:]]
        meetings = [
            meeting("2024-02-06", res(everyone(Ann="absent"))),
            meeting("2025-02-04", res(everyone(Ann="absent"))),
            meeting("2025-03-04", res(everyone())),
            meeting("2026-02-03", res(everyone())),
        ]
        first, second = of(att.build(meetings, terms), "Ann")
        self.assertEqual((first["meetings"], first["missed"], first["covers"]), (3, 2, "whole"))
        self.assertEqual({y: (v["missed"], v["marks"]) for y, v in first["byYear"].items()}, {"2024": (1, "a"), "2025": (1, "ap")})
        self.assertEqual((second["meetings"], second["missed"], second["covers"]), (1, 0, "so far"))

    def test_a_term_that_began_before_the_record_is_only_partly_covered(self):
        d = att.build([meeting("2015-01-06", res(everyone()))], [term("Sup", "supervisor", "2014-01-01", "2015-12-31")] + [term(x, starts="2014-01-01", ends="2017-12-31") for x in BOARD[1:]])
        self.assertEqual({t["covers"] for t in d["terms"]}, {"partly"})

    def test_special_meetings_missed_are_counted_apart(self):
        d = att.build([meeting("2025-01-07", res(everyone(Bob="absent"))), meeting("2025-01-10", res(everyone(Bob="absent")), kind="Special Meeting")], TERMS)
        (bob,) = of(d, "Bob")
        self.assertEqual((bob["missed"], bob["missedSpecial"]), (2, 1))


class WhoWasThere(unittest.TestCase):
    def test_a_transcript_counts_the_list_and_not_the_votes(self):
        # Dee is on neither list: some transcripts leave an absent member off without saying so.
        d = att.build([meeting("2016-06-07", roll={x: ("Present", None) for x in BOARD[:4]}, counted=False)], [term("Sup", "supervisor", "2016-01-01", "2017-12-31")] + [term(x, starts="2016-01-01", ends="2019-12-31") for x in BOARD[1:]])
        (dee,) = of(d, "Dee")
        self.assertEqual((dee["meetings"], dee["missed"], dee["votes"], dee["votesFrom"]), (1, 1, 0, None))
        self.assertEqual(d["absences"], [{"date": "2016-06-07", "type": "Regular Meeting", "votes": None, "missedAll": ["Dee"], "missedSome": []}])
        self.assertEqual(d["years"]["2016"]["meetings"][0]["votes"], None)

    def test_a_meeting_with_a_table_and_no_votes_counts(self):
        roll = {**{x: ("Present", None) for x in BOARD}, "Bob": ("Absent", None)}
        d = att.build([meeting("2025-01-07", roll=roll)], TERMS)
        self.assertEqual((d["meetings"], d["implications"]["resolutions"], of(d, "Bob")[0]["missed"]), (1, 0, 1))

    def test_a_meeting_that_does_not_say_who_came_is_kept_apart(self):
        d = att.build([meeting("2025-07-24", res({}, tag="tabled")), meeting("2025-08-05", res(everyone()))], TERMS, [{"date": "2025-02-18", "type": "Regular Meeting", "why": "no minutes"}])
        self.assertEqual([(n["date"], n["why"]) for n in d["years"]["2025"]["notCounted"]], [("2025-02-18", "no minutes"), ("2025-07-24", "attendance not recorded")])
        self.assertEqual(d["meetings"], 1)

    def test_the_table_decides_when_it_disagrees_with_a_vote(self):
        roll = {**{x: ("Present", None) for x in BOARD}, "Ann": ("Absent", None)}
        d = att.build([meeting("2025-03-04", res(everyone(Ann="absent")), res(everyone(), number="2025-2"), roll=roll)], TERMS)
        (ann,) = of(d, "Ann")
        self.assertEqual((ann["missed"], ann["partly"], ann["votesMissed"]), (1, 0, 1))
        self.assertEqual(d["conflicts"], [{"date": "2025-03-04", "last": "Ann", "numbers": ["2025-2"], "votes": 2}])

    def test_late_and_remote_are_present(self):
        roll = {**{x: ("Present", None) for x in BOARD}, "Sup": ("Late", "2:35 PM"), "Ann": ("Remote", None)}
        d = att.build([meeting("2025-03-04", res(everyone()), roll=roll)], TERMS)
        self.assertEqual(d["absences"], [])
        self.assertEqual(d["elsewhere"], [{"date": "2025-03-04", "last": "Sup", "status": "Late", "arrived": "2:35 PM"}, {"date": "2025-03-04", "last": "Ann", "status": "Remote"}])


class TermsThatNeedAPerson(unittest.TestCase):
    def test_someone_with_no_term_is_listed_and_not_counted(self):
        d = att.build([meeting("2025-01-07", res({**everyone(), "New": "aye"}))], TERMS)
        self.assertEqual(d["unlisted"], [{"date": "2025-01-07", "last": "New"}])
        self.assertEqual(of(d, "New"), [])

    def test_a_board_that_is_not_five_people_is_noted(self):
        d = att.build([meeting("2025-01-07", res(everyone(Dee=None)))], TERMS[:4])
        self.assertTrue(any("not five" in n for n in d["notes"]))

    def test_a_known_vacancy_is_not_noted(self):
        d = att.build([meeting("2025-01-07", res(everyone(Dee=None)))], TERMS[:4], vacancies=[{"from": "2025-01-01", "to": "2025-01-07"}])
        self.assertEqual(d["notes"], [])

    def test_a_long_run_away_asks_whether_they_left(self):
        # Since mid-2025 a member who has resigned is simply missing from the votes, like one who is away.
        meetings = [meeting(f"2025-0{i}-07", res(everyone(Bob=None))) for i in range(1, 2 + att.RUNNING)]
        notes = att.build(meetings, TERMS)["notes"]
        self.assertEqual(len(notes), 1)
        self.assertIn("if they have left office", notes[0])


class WhatAnAbsenceChanges(unittest.TestCase):
    def test_a_failed_vote_an_absence_could_have_decided(self):
        close = res(everyone(Ann="nay", Bob="absent", Cal=None), adopted=False, tag="failed", number="2025-9")
        rejected = res(everyone("nay"), adopted=False, tag="failed", number="2025-10")
        imp = att.build([meeting("2025-01-07", close, rejected)], TERMS)["implications"]
        self.assertEqual([(x["number"], x["missing"]) for x in imp["couldHaveChanged"]], [("2025-9", ["Bob", "Cal"])])
        self.assertEqual([x["number"] for x in imp["failed"]], ["2025-9", "2025-10"])

    def test_turned_down_by_everyone_has_no_yes_votes(self):
        # "NOT ADOPTED [UNANIMOUS]" prints the five who agreed to turn it down as AYES (2019-525).
        imp = att.build([meeting("2025-01-07", res(everyone(), adopted=False, tag="failed", result="NOT ADOPTED [UNANIMOUS]"))], TERMS)["implications"]
        self.assertEqual(imp["failed"][0]["ayes"], 0)

    def test_a_tabled_item_is_not_a_failed_vote(self):
        d = att.build([meeting("2025-01-07", res(everyone(Bob="absent", Cal="absent", Dee="absent"), adopted=False, tag="tabled"))], TERMS)
        self.assertEqual(d["implications"]["couldHaveChanged"], [])

    def test_passing_with_three_votes_and_a_seat_empty(self):
        d = att.build([meeting("2025-02-04", res(everyone(Ann="nay", Bob=None), tag="split"), res(everyone(Bob=None)))], TERMS)
        self.assertEqual((len(d["implications"]["bareMinimum"]), d["implications"]["threeVoting"]), (1, 0))
        d = att.build([meeting("2025-02-04", res(everyone(Bob=None, Cal="absent")))], TERMS)
        self.assertEqual(d["implications"]["threeVoting"], 1)

    def test_the_supervisor_comes_first_and_their_absences_are_listed(self):
        d = att.build([meeting("2026-12-15", res(everyone(Sup="absent")), res(everyone(Sup="absent")))], TERMS)
        self.assertEqual(d["years"]["2026"]["board"][0], "Sup")
        self.assertEqual(d["supervisorAbsent"], [{"date": "2026-12-15", "last": "Sup"}])


TABLE = """The meeting was called to order at 2:05 PM by Town Supervisor Yvette Aguiar
Attendee Name Title Status Arrived
Devon Higgins Deputy Supervisor Present
Yvette Aguiar Town Supervisor Late 2:35 PM
Tim Hubbard Councilman Present
Frank Beyrodt Jr. Councilman Absent
Kenneth Rothwell Councilman Remote
II. NOTICE
"""

LISTS = """ 1   THE TOWN OF RIVERHEAD
12   MEMBERS PRESENT:
13         Laura Jens Smith, Town Supervisor
14         Jill Lewis          Deputy Supervisor
15         Jodi Giglio, Councilwoman
     ABSENT:
             James Wooten. Councilman
     ALSO PRESENT:
             Diane Wilhelm   Town Clerk
             John Dunleavy   Councilman
"""


class Reading(unittest.TestCase):
    def test_the_attendance_table(self):
        self.assertEqual(att.roll_call(TABLE), {"Aguiar": ("Late", "2:35 PM"), "Hubbard": ("Present", None), "Beyrodt": ("Absent", None), "Rothwell": ("Remote", None)})
        self.assertEqual(att.roll_call("no table here"), {})

    def test_the_lists_that_open_a_transcript(self):
        roll, kept = att.attendance_list(LISTS)
        self.assertEqual(roll, {"Jens-Smith": "Present", "Giglio": "Present", "Wooten": "Absent"})
        self.assertIn("Wooten", kept[-1])

    def test_the_minutes_the_page_quotes(self):
        text = (att.MINUTES / "2025-03-04-minutes.txt").read_text(encoding="utf-8")
        self.assertEqual(att.roll_call(text)["Hubbard"], ("Absent", None))


class TheRecord(unittest.TestCase):
    """The published file, against the minutes read by hand while it was built."""

    @classmethod
    def setUpClass(cls):
        cls.meetings = {m["slug"]: m for m in att.read_meetings()}
        office = json.loads(att.TERMS.read_text(encoding="utf-8"))
        cls.data = att.build(list(cls.meetings.values()), [t for t in office["terms"] if t["office"] in ("supervisor", "council")], att.past_without_minutes(), office["vacancies"])

    def away(self, date):
        return sorted(last for a in self.data["absences"] if a["date"] == date for last in a["missedAll"])

    def test_nobody_voted_without_a_term(self):
        self.assertEqual((self.data["unlisted"], [n for n in self.data["notes"] if "not five" in n]), ([], []))

    def test_absences_read_by_eye(self):
        for date, who in {
            "2015-04-07": ["Walter"], "2015-10-06": ["Dunleavy"], "2015-12-01": ["Giglio", "Wooten"],
            "2016-02-25": ["Dunleavy", "Wooten"],  # a scanned page
            "2016-06-07": ["Dunleavy"], "2017-04-18": ["Walter"],  # left off the list, with no ABSENT list
            "2018-09-13": ["Wooten"], "2019-11-06": ["Jens-Smith", "Wooten"], "2022-12-20": ["Aguiar", "Beyrodt"], "2025-03-04": ["Hubbard"],
        }.items():
            self.assertEqual(self.away(date), who, date)

    def test_two_meetings_on_one_day_both_count(self):
        self.assertEqual([m["type"] for m in self.data["years"]["2018"]["meetings"] if m["date"] == "2018-11-07"], ["Regular Meeting", "Special Meeting"])

    def test_the_housing_law_that_failed_with_two_members_away(self):
        self.assertEqual([(x["date"], x["number"], x["ayes"]) for x in self.data["implications"]["couldHaveChanged"]][:1], [("2019-11-06", "2019-799", 1)])


if __name__ == "__main__":
    unittest.main()
