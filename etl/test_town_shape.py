"""The Town's drawn shape (etl/build_town_shape.py) still matches the County files it was made from."""

import json
import unittest

from build_town_shape import DISTRICTS, FARMLAND, FARMLAND_OUT, OUTLINE_OUT, area, boundary, build, rings_of


class TownShape(unittest.TestCase):
    def test_published_files_match_their_sources(self):
        for out, shape in zip((OUTLINE_OUT, FARMLAND_OUT), build()):
            self.assertEqual(json.loads(out.read_text()), shape, f"{out.name} is out of date: run python3 etl/build_town_shape.py")

    def test_outline_holds_every_district(self):
        districts = json.loads(DISTRICTS.read_text())["features"]
        parts = sum(area(ring) for d in districts for ring in rings_of(d["geometry"])[:1])
        self.assertAlmostEqual(area(boundary(districts)) / parts, 1, delta=0.005)

    def test_the_drawing_keeps_its_proportions(self):
        outline, farms = build()
        ring, *others = drawn(outline["path"])
        self.assertEqual(others, [])
        for axis, size in enumerate((outline["width"], outline["height"])):
            self.assertEqual((min(p[axis] for p in ring), max(p[axis] for p in ring)), (0, size))
        # Simplifying must not grow or shrink the farmland's share of the Town.
        town = area(boundary(json.loads(DISTRICTS.read_text())["features"]))
        parcels = sum(area(r) for f in json.loads(FARMLAND.read_text())["features"] for r in rings_of(f["geometry"]))
        self.assertAlmostEqual(sum(area(r) for r in drawn(farms["path"])) / area(ring), parcels / town, delta=0.004)


def drawn(path: str) -> list:
    return [[tuple(int(n) for n in p.split()) for p in ring[1:].split("L")] for ring in path.split("Z") if ring]


if __name__ == "__main__":
    unittest.main()
