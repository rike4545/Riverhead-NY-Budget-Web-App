#!/usr/bin/env python3
"""The road check behind /flash-flood-roads/ (etl/flood_roads/): that water runs downhill, that a deep hollow keeps what it can
hold, that the rain model makes and loses no water, and that the published file hangs together.

Needs only numpy and gcc: the maps themselves are too big to keep, so these run on grids of a few cells.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
HERE = ROOT / "etl/flood_roads"
sys.path.insert(0, str(HERE))
from common import ACRES, CELL, X0, Y1, cell  # noqa: E402
from water import downhill, drains_to, keepers  # noqa: E402


def slope(rows: int = 9, cols: int = 30) -> tuple[np.ndarray, np.ndarray]:
    """Ground that falls a foot a cell from right to left, and the cells that count: all but the rim."""
    z = np.tile(np.arange(cols, dtype="f4"), (rows, 1))
    active = np.zeros(z.shape, bool)
    active[1:-1, 1:-1] = True
    return z, active


def uphill_of(place: tuple[int, int], z: np.ndarray, active: np.ndarray, runoff: float) -> np.ndarray:
    down, level, order = downhill(z, active)
    label, keep = keepers(z.ravel(), level, order, down, np.where(active, runoff, 0).ravel().astype("f4"), z.shape[1])
    spot = np.zeros(z.size, bool)
    spot[place[0] * z.shape[1] + place[1]] = True
    return drains_to(spot, order, down, label, keep).reshape(z.shape)


class Water(unittest.TestCase):
    def test_runs_downhill(self):
        z, active = slope()
        land = uphill_of((4, 5), z, active, .1)
        self.assertTrue(land[4, 5:-1].any() and land[:, 6:-1].any(), "nothing uphill drains to the place")
        self.assertFalse(land[:, :5].any(), "water ran uphill")
        self.assertFalse(land[~active].any(), "land outside the area was counted")

    def pit(self, deep: float) -> tuple[np.ndarray, np.ndarray]:
        """The same slope between two walls, with a hollow of nine cells across the way. Its last cell is on the edge, where water leaves."""
        z, active = slope(5)
        z[1], z[3] = z[1] + 50, z[3] + 50
        z[2, 12:21] = z[2, 11] - deep
        return z, active

    def test_a_deep_hollow_keeps_what_it_can_hold(self):
        z, active = self.pit(6)
        self.assertFalse(uphill_of((2, 5), z, active, .1)[2, 21:].any(), "a hollow with room to spare let its water by")
        self.assertTrue(uphill_of((2, 5), z, active, 9)[2, 21:-2].all(), "a hollow that is too small should overflow")

    def test_a_shallow_hollow_spills(self):
        z, active = self.pit(1)
        self.assertTrue(uphill_of((2, 5), z, active, .1)[2, 21:-2].all(), "a hollow under two feet deep kept its water")


class Rain(unittest.TestCase):
    def test_makes_and_loses_no_water(self):
        rows, cols = 40, 60
        y, x = np.mgrid[0:rows, 0:cols]
        bowl = (np.hypot(y - 20, x - 30) / 10).astype("f4")  # metres: a bowl, lowest in the middle
        with tempfile.TemporaryDirectory() as folder:
            box = Path(folder)
            subprocess.run(["gcc", "-O2", "-fopenmp", "-o", str(box / "rain"), str(HERE / "rain.c"), "-lm"], check=True)
            layers = {"height": bowl, "store": np.full_like(bowl, .05), "rough": np.full_like(bowl, .05), "soak": np.full_like(bowl, 1e-7), "active": np.ones_like(bowl)}
            layers["active"][[0, 1, -2, -1]] = layers["active"][:, [0, 1, -2, -1]] = 0
            for name, layer in layers.items():
                np.ascontiguousarray(layer).astype("f4").tofile(box / f"{name}.f32")
            said = subprocess.run([str(box / "rain"), str(rows), str(cols), str(CELL * .3048), "0.0772", str(box)], check=True, capture_output=True, text=True).stdout
            deepest = np.fromfile(box / "deepest.f32", "f4").reshape(rows, cols)
        ran, soaked, left, still, lost = (float(n) for n in re.findall(r"(-?[\d.]+) (?:ran off|soaked in|left|still there|unexplained)", said))
        self.assertGreater(ran, .1, said)
        self.assertLessEqual(abs(lost), .002, said)
        self.assertAlmostEqual(ran, soaked + left + still, delta=.3, msg=said)
        self.assertEqual(np.unravel_index(deepest.argmax(), deepest.shape), (20, 30), "the water is not deepest at the bottom of the bowl")
        self.assertLess(deepest[5, 5], .05, "water stood on the rim")


class Published(unittest.TestCase):
    check = json.loads((ROOT / "web/public/data/flash-flood-check.json").read_text())

    def test_the_grid_starts_at_its_north_west_corner(self):
        self.assertEqual(cell(X0 + 1, Y1 - 1), (0, 0))
        self.assertEqual(cell(X0 + 5 * CELL + 1, Y1 - 3 * CELL - 1), (3, 5))
        self.assertAlmostEqual(ACRES * 43_560, CELL ** 2)

    def test_each_place_adds_up(self):
        places = [p for p in self.check["places"] if "acres" in p]
        self.assertGreater(len(places), 20)
        for p in [*places, self.check["town_list"]]:
            name, (low, high) = p.get("id", "the Town's list"), p["between"]
            self.assertTrue(low <= p["acres"] <= high, f"{name}: {p['acres']} acres is not between {low} and {high}")
            self.assertLessEqual(p["fields"], p["acres"] + 1, name)
            self.assertAlmostEqual(p["cubic_yards_state"] / p["cubic_yards"], 3.88 / 2, delta=.01, msg=name)
            # two inches of rain on that land, of which three-tenths to all of it runs off
            rain = p["acres"] * 43_560 * (2 / 12) / 27
            self.assertTrue(.25 * rain < p["cubic_yards"] < 1.02 * rain, f"{name}: {p['cubic_yards']} cubic yards from {p['acres']} acres")

    def test_the_nine_overlap_a_little(self):
        listed = {p["id"] for p in json.loads((ROOT / "etl/data/flood-roads/places.json").read_text())["places"] if p.get("town_list")}
        apart = sum(p["cubic_yards"] for p in self.check["places"] if p["id"] in listed and "acres" in p)
        together = self.check["town_list"]["cubic_yards"]
        self.assertTrue(.9 * apart < together <= apart, f"{apart} cubic yards apart, {together} together")

    def test_the_storms_get_worse_in_order(self):
        ten, bare, hundred = (self.check["storms"][k] for k in ("ten", "ten-bare", "hundred"))
        for key in ("stretches", "roads", "farm_stretches", "farm_feet"):
            self.assertTrue(ten[key] <= bare[key] <= hundred[key], key)
        for p in self.check["places"]:
            if "inches" in p:
                self.assertLessEqual(p["inches"]["ten"], p["inches"]["hundred"], p["id"])


if __name__ == "__main__":
    unittest.main()
