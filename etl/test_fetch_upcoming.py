"""Tests for etl/fetch_upcoming.py: the Board's schedule for each year, and what
is kept when the Town's site does not answer.

On October 29, 2026 the Town's site reset the connection during a meeting
sync. The run published an empty official schedule, which failed the deploy's
schedule check, and erased the public hearings it reads from the Town's
calendar, among them the November 5 hearing on the proposed 2027 budget.

On December 25, 2026 the site and both apps said no meeting was ahead. The
Board had set its 2027 dates on December 1, but the Town's schedule page still
showed 2026.
"""

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import fetch_upcoming as fu  # noqa: E402

PUBLISHED = {
    "officialScheduleDates": ["2026-11-05", "2026-11-17"],
    "recent": [],
    "meetings": [
        {"date": "2026-11-05", "itemsSource": "official-calendar", "hearings": ["Consideration of Proposed 2027 Budget"]},
        {"date": "2026-11-17", "itemsSource": "published-agenda", "hearings": ["From the agenda, not the calendar"]},
        {"date": "2026-12-01", "itemsSource": None, "hearings": []},
    ],
}


class FallbackTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = Path(self.dir.name) / "upcoming.json"
        self.path.write_text(json.dumps(PUBLISHED))

    def tearDown(self):
        self.dir.cleanup()

    def test_only_calendar_hearings_are_kept(self):
        self.assertEqual(fu.last_calendar_hearings(self.path), {"2026-11-05": ["Consideration of Proposed 2027 Budget"]})

    def test_a_calendar_outage_keeps_the_last_hearings(self):
        fu.LAST_CALENDAR_HEARINGS.clear()
        fu.LAST_CALENDAR_HEARINGS.update(fu.last_calendar_hearings(self.path))
        fu.CALENDAR_MISSES.clear()
        event = {"startDateTime": "2026-11-05T14:00:00Z", "eventName": "Town Board Meeting", "publishedFiles": []}
        with mock.patch.object(fu, "official_calendar_hearings", return_value=None):
            item = fu.event_item(event)
        self.assertEqual(item["hearings"], ["Consideration of Proposed 2027 Budget"])
        self.assertEqual(item["itemsSource"], "official-calendar")
        self.assertEqual(fu.CALENDAR_MISSES, ["2026-11-05"])

    def test_a_calendar_with_no_hearings_is_believed(self):
        fu.LAST_CALENDAR_HEARINGS.clear()
        fu.LAST_CALENDAR_HEARINGS.update(fu.last_calendar_hearings(self.path))
        fu.CALENDAR_MISSES.clear()
        event = {"startDateTime": "2026-11-05T14:00:00Z", "eventName": "Town Board Meeting", "publishedFiles": []}
        with mock.patch.object(fu, "official_calendar_hearings", return_value=[]):
            item = fu.event_item(event)
        self.assertEqual(item["hearings"], [])
        self.assertEqual(fu.CALENDAR_MISSES, [])

    def test_only_published_agenda_dockets_are_kept(self):
        published = json.loads(self.path.read_text())
        published["meetings"][1]["docket"] = [{"number": "2026-1001", "title": "Authorizes a contract"}]
        published["meetings"][0]["docket"] = [{"number": "2026-0001", "title": "Not from an agenda"}]
        self.path.write_text(json.dumps(published))
        self.assertEqual(fu.last_dockets(self.path), {"2026-11-17": [{"number": "2026-1001", "title": "Authorizes a contract"}]})

    def _agenda_event(self):
        return {"startDateTime": "2026-11-17T14:00:00Z", "eventName": "Town Board Meeting",
                "publishedFiles": [{"type": "Agenda Packet", "fileId": 1}]}

    def test_an_agenda_that_cannot_be_read_keeps_the_last_resolutions(self):
        last = [{"number": "2026-1001", "title": "Authorizes a contract"}]
        fu.LAST_DOCKETS.clear()
        fu.LAST_DOCKETS.update({"2026-11-17": last})
        fu.AGENDA_MISSES.clear()
        with mock.patch.object(fu, "http_get", side_effect=OSError("reset")), \
                mock.patch.object(fu, "official_calendar_hearings", return_value=[]):
            item = fu.event_item(self._agenda_event())
        self.assertEqual(item["docket"], last)
        self.assertEqual(item["itemsSource"], "published-agenda")
        self.assertEqual(fu.AGENDA_MISSES, ["2026-11-17"])

    def test_an_unreadable_agenda_with_nothing_published_stays_empty(self):
        fu.LAST_DOCKETS.clear()
        fu.AGENDA_MISSES.clear()
        with mock.patch.object(fu, "http_get", side_effect=OSError("reset")), \
                mock.patch.object(fu, "official_calendar_hearings", return_value=[]):
            item = fu.event_item(self._agenda_event())
        self.assertEqual(item["docket"], [])
        self.assertEqual(fu.AGENDA_MISSES, [])


PAGE_2026 = {"year": 2026, "starts": ["2026-12-01T14:00", "2026-12-15T14:00"], "title": fu.SCHEDULE_TITLE, "url": fu.SCHEDULE_PAGE}
VOTED_2027 = {"year": 2027, "starts": ["2027-01-05T14:00", "2027-01-20T18:00"], "title": "Resolution 2026-1063", "url": "https://riverheadny.portal.civicclerk.com/event/6445/files/agenda/12648"}


class ScheduleTest(unittest.TestCase):
    """Which source gives each year its dates."""

    def test_the_resolution_covers_a_year_the_page_does_not_show(self):
        got = fu.meeting_schedules({"2026-12-01T14:00", "2026-12-15T14:00"}, {2027: VOTED_2027}, [], 2026)
        self.assertEqual(got, [PAGE_2026, VOTED_2027])

    def test_the_page_is_used_once_it_shows_the_year_and_last_year_is_kept(self):
        got = fu.meeting_schedules({"2027-01-05T14:00", "2027-01-21T18:00"}, {2027: VOTED_2027}, [PAGE_2026, VOTED_2027], 2026)
        self.assertEqual([(s["year"], s["starts"], s["url"]) for s in got], [
            (2026, ["2026-12-01T14:00", "2026-12-15T14:00"], fu.SCHEDULE_PAGE),
            (2027, ["2027-01-05T14:00", "2027-01-21T18:00"], fu.SCHEDULE_PAGE),
        ])

    def test_a_page_that_cannot_be_read_keeps_the_last_published_dates(self):
        moved = {**PAGE_2026, "year": 2027, "starts": ["2027-01-05T14:00", "2027-01-21T18:00"]}
        self.assertEqual(fu.meeting_schedules(set(), {2027: VOTED_2027}, [PAGE_2026, moved], 2026), [PAGE_2026, moved])
        self.assertEqual(fu.meeting_schedules(set(), {2027: VOTED_2027}, [PAGE_2026], 2026), [PAGE_2026, VOTED_2027])

    def test_years_before_last_year_are_dropped(self):
        self.assertEqual(fu.meeting_schedules(set(), {}, [PAGE_2026, VOTED_2027], 2028), [VOTED_2027])

    def test_nothing_known_stays_empty(self):
        self.assertEqual(fu.meeting_schedules(set(), {}, [], 2026), [])
        self.assertIsNone(fu.schedule_in_effect([], "2026-12-25"))

    def test_the_new_year_takes_over_after_the_last_meeting(self):
        both = [PAGE_2026, VOTED_2027]
        self.assertEqual(fu.schedule_in_effect(both, "2026-12-15"), PAGE_2026)
        self.assertEqual(fu.schedule_in_effect(both, "2026-12-16"), VOTED_2027)
        self.assertEqual(fu.schedule_in_effect(both, "2027-12-31"), VOTED_2027)

    def test_a_meeting_civicclerk_leaves_out_is_added_with_its_time(self):
        both = [{**PAGE_2026, "starts": ["2026-12-15", "2026-12-29"]}, VOTED_2027]
        self.assertEqual(fu.missing_meetings(both, {"2027-01-05"}, "2026-12-25"),
                         [{"startDateTime": "2027-01-20T18:00:00Z", "eventName": "Town Board Meeting"}])
        self.assertEqual(fu.missing_meetings(both, {"2027-01-05"}, "2027-01-21"), [])

    def test_the_towns_page_gives_each_date_its_time(self):
        page = ("<h2>2026 Meeting Dates</h2><table><tr><td>January 6</td><td>Tuesday</td><td>2 pm</td></tr><tr><td>January 21</td><td>Wednesday</td>"
                "<td>6:30 p.m.</td></tr><tr><td>February 3</td><td>Tuesday</td><td>noon</td></tr></table>Related Documents January 9 Friday 1 pm")
        with mock.patch.object(fu, "http_get", return_value=page.encode()):
            self.assertEqual(fu.published_regular_meeting_dates(), {"2026-01-06T14:00", "2026-01-21T18:30", "2026-02-03"})

    def test_a_file_from_before_the_yearly_lists_is_still_read(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "upcoming.json"
            path.write_text(json.dumps(PUBLISHED))
            self.assertEqual(fu.last_schedules(path), [{**PAGE_2026, "starts": ["2026-11-05", "2026-11-17"]}])
            path.write_text(json.dumps({**PUBLISHED, "officialSchedules": [PAGE_2026, VOTED_2027]}))
            self.assertEqual(fu.last_schedules(path), [PAGE_2026, VOTED_2027])
            self.assertEqual(fu.last_schedules(Path(d) / "missing.json"), [])


class PublishedFileTest(unittest.TestCase):
    """build() on December 25, 2026, with the sources as the Town had them."""

    def test_the_meetings_ahead(self):
        class Christmas(fu.datetime):
            @classmethod
            def now(cls, tz=None):
                return cls(2026, 12, 25, 12, tzinfo=tz)

        def event(day, hour, name="Town Board Meeting"):
            return {"startDateTime": f"{day}T{hour}:00:00Z", "eventName": name, "publishedFiles": []}

        voted = {**VOTED_2027, "starts": ["2027-01-05T14:00", "2027-01-20T18:00", "2027-02-02T14:00", "2027-02-17T18:00", "2027-03-02T14:00"]}
        listed = [event("2026-12-15", 14), event("2027-01-05", 14), event("2027-01-12", 10, "Special Town Board Meeting"), event("2027-01-20", 18),
                  event("2027-02-02", 14), event("2027-02-16", 18), event("2027-03-02", 14)]
        with tempfile.TemporaryDirectory() as d, mock.patch.multiple(
                fu, OUT=Path(d), datetime=Christmas, FULL_YEAR=2, list_schedule=lambda: listed, adopted_schedules=lambda: {2027: voted},
                published_regular_meeting_dates=lambda: set(PAGE_2026["starts"]), official_calendar_hearings=lambda day: []), mock.patch("builtins.print"):
            fu.build()
            got = json.loads((Path(d) / "upcoming.json").read_text())
            half = {"officialSchedules": [PAGE_2026, voted]}
            (Path(d) / "upcoming.json").write_text(json.dumps(half))
            with mock.patch.object(fu, "published_regular_meeting_dates", return_value={"2027-01-05T14:00"}):
                fu.build()  # one date is not a year's schedule, so the page counts as unread
            self.assertEqual(json.loads((Path(d) / "upcoming.json").read_text()), got)
        # February 16 is on no schedule, and February 17 is on the Board's but not in CivicClerk.
        self.assertEqual([m["startDateTime"][:16] for m in got["meetings"]], [
            "2027-01-05T14:00", "2027-01-12T10:00", "2027-01-20T18:00", "2027-02-02T14:00", "2027-02-17T18:00", "2027-03-02T14:00"])
        self.assertEqual([m["slug"] for m in got["recent"]], ["2026-12-15"])
        # The apps read one year's dates, and the page needs both years'.
        self.assertEqual(got["officialScheduleDates"], ["2027-01-05", "2027-01-20", "2027-02-02", "2027-02-17", "2027-03-02"])
        self.assertEqual(got["scheduleSource"], {"title": voted["title"], "url": voted["url"]})
        self.assertEqual(got["officialSchedules"], [PAGE_2026, voted])


class AdoptedScheduleTest(unittest.TestCase):
    """The table attached to the Board's resolution."""

    ROWS = [f"{month} {day} {weekday} {hour}:00 p.m." for month, day, weekday, hour in (
        ("January", 5, "Tuesday", 2), ("January", 20, "Wednesday", 6), ("February", 2, "Tuesday", 2), ("February", 17, "Wednesday", 6),
        ("March", 2, "Tuesday", 2), ("March", 16, "Tuesday", 6), ("April", 6, "Tuesday", 2), ("April", 20, "Tuesday", 6),
        ("May", 4, "Tuesday", 2), ("May", 19, "Wednesday", 6), ("June", 2, "Wednesday", 2), ("June", 15, "Tuesday", 6),
        ("July", 7, "Wednesday", 2), ("July", 20, "Tuesday", 2), ("August", 3, "Tuesday", 2), ("August", 17, "Tuesday", 6),
        ("September", 8, "Wednesday", 2), ("September", 21, "Tuesday", 6), ("October", 5, "Tuesday", 2), ("October", 19, "Tuesday", 6),
        ("November", 4, "Thursday", 2), ("November", 16, "Tuesday", 6), ("December", 7, "Tuesday", 2), ("December", 21, "Tuesday", 2),
    )]

    def adopted(self, rows=None, adopted=True, title="Establishes Time Of Regular Meetings Of The Town Board 2027",
                heading="2027 TOWN BOARD MEETING SCHEDULE", document=None):
        with tempfile.TemporaryDirectory() as d:
            packets, meetings = Path(d) / "packets", Path(d) / "meetings"
            packets.mkdir(), meetings.mkdir()
            table = "\n".join(rows or self.ROWS)
            (packets / "2026-12-01-vote-packet.txt").write_text(
                f"M. Date \nPage 147 of 162\n{heading} \n4 West Second Street, Riverhead, NY 11901 \n"
                f" 2027 MEETING DATES DAY MEETING TIME \n{table} \nPage 148 of 162\nJanuary 20 Wednesday 6:00 p.m. \nPage 151 of 162\n")
            (meetings / "2026-12-01.json").write_text(json.dumps({
                "date": "December 1, 2026", "resolutions": [{"number": "2026-1063", "title": title, "adopted": adopted}],
                "officialRecord": {"votePacket": {"portalUrl": VOTED_2027["url"]} if document is None else document},
            }))
            return fu.adopted_schedules(packets, meetings)

    def test_an_adopted_table_gives_every_date_and_its_source(self):
        got = self.adopted()
        self.assertEqual(list(got), [2027])
        self.assertEqual(len(got[2027]["starts"]), 24)
        self.assertEqual(got[2027]["starts"][:2] + got[2027]["starts"][-1:], ["2027-01-05T14:00", "2027-01-20T18:00", "2027-12-21T14:00"])
        self.assertEqual(got[2027]["title"], "Resolution 2026-1063, adopted December 1, 2026 (page 148 of the agenda packet)")
        self.assertEqual(got[2027]["url"], VOTED_2027["url"])

    def test_a_schedule_the_board_did_not_adopt_is_not_used(self):
        self.assertEqual(self.adopted(adopted=False), {})
        self.assertEqual(self.adopted(title="Establishes Time Of Regular Meetings Of The Community Development Agency 2027"), {})

    def test_a_row_that_does_not_read_rejects_the_table(self):
        for bad in ("January 5 Wednesday 2:00 p.m.", "January 32 Tuesday 2:00 p.m.", "January 5", "January 20 Wednesday 6:00 p.m."):
            with self.subTest(bad), mock.patch("builtins.print") as said:
                self.assertEqual(self.adopted(rows=[bad, *self.ROWS[1:]]), {})
                self.assertIn("::warning", said.call_args[0][0])

    def test_half_a_year_or_a_new_layout_is_reported_not_skipped(self):
        for change in ({"rows": self.ROWS[:12]}, {"heading": "2027 REGULAR MEETINGS"}):
            with self.subTest(change), mock.patch("builtins.print") as said:
                self.assertEqual(self.adopted(**change), {})
                self.assertIn("::warning", said.call_args[0][0])

    def test_a_missing_document_link_does_not_lose_the_dates(self):
        got = self.adopted(document={})[2027]
        self.assertEqual((len(got["starts"]), got["url"]), (24, fu.PORTAL))

    def test_the_schedule_on_file_for_2027(self):
        """The Board's own packet and vote, as kept in this repository."""
        got = fu.adopted_schedules()[2027]
        self.assertEqual(got["starts"], [f"2027-{fu.MONTHS[r.split()[0]]:02}-{int(r.split()[1]):02}T{int(r.split()[3][0]) + 12}:00" for r in self.ROWS])
        self.assertIn("Resolution 2026-1063, adopted December 1, 2026", got["title"])


if __name__ == "__main__":
    unittest.main()
