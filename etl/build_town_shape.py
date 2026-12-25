"""The Town of Riverhead's shape, for the site's page headers and the home page.

Draws two SVG paths from files the site already publishes, so nothing is
downloaded:

- the Town's outline, from the Suffolk County GIS election districts
  (elections/riverhead-districts.json). The districts fill the Town, so an edge
  two districts share runs in both directions and cancels, and what is left is
  the boundary;
- its preserved farmland, from the County's farmland layer
  (geo/riverhead-preserved-farmland.json).

Both are simplified and rounded to whole units of a drawing 1,000 wide (one unit
is about 26 metres). They are pictures: distances and acres come from the source
files, never from these.

Writes web/public/data/geo/riverhead-outline.json and
riverhead-farmland-shape.json. Run it again when either source file changes;
etl/test_town_shape.py fails until you do.
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from typing import Callable

sys.path.insert(0, str(Path(__file__).resolve().parent))
from import_zip_areas import simplify  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "web/public/data"
DISTRICTS = DATA / "elections/riverhead-districts.json"
FARMLAND = DATA / "geo/riverhead-preserved-farmland.json"
OUTLINE_OUT = DATA / "geo/riverhead-outline.json"
FARMLAND_OUT = DATA / "geo/riverhead-farmland-shape.json"

WIDTH = 1000
TOLERANCE = 0.0005  # degrees, about 45 metres: under two units of the drawing
SMALLEST = 12  # square units; a parcel smaller than this can't be seen

Point = tuple[float, float]


def rings_of(geometry: dict) -> list[list[Point]]:
    """Every ring of a GeoJSON polygon, or of the County's own "Rings" form."""
    coordinates = geometry["coordinates"]
    polygons = coordinates if geometry["type"] == "MultiPolygon" else [coordinates]
    return [[(x, y) for x, y in ring] for polygon in polygons for ring in polygon]


def boundary(districts: list[dict]) -> list[Point]:
    """The longest ring left once every edge two districts share has cancelled."""
    edges: set[tuple[Point, Point]] = set()
    for feature in districts:
        for ring in rings_of(feature["geometry"]):
            edges.update((a, b) for a, b in zip(ring, ring[1:]) if a != b)
    after: dict[Point, list[Point]] = {}
    for a, b in sorted(edges):
        if (b, a) not in edges:
            after.setdefault(a, []).append(b)
    best: list[Point] = []
    while after:
        start = min(after)
        ring, at = [start], start
        while at in after:
            onward = after[at]
            at_next = onward.pop()
            if not onward:
                del after[at]
            ring.append(at_next)
            at = at_next
            if at == start:
                break
        if ring[0] == ring[-1] and len(ring) > len(best):
            best = ring
    if len(best) < 100:
        raise SystemExit("The election districts no longer join into one outline; check riverhead-districts.json")
    return best


def area(ring: list[Point]) -> float:
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:] + ring[:1]))) / 2


def drawing(outline: list[Point]) -> tuple[Callable[[float, float], Point], int]:
    """Where a longitude and latitude fall on the drawing, and how tall it is. etl/flood_roads/roads.py puts its roads on it too."""
    west, east = min(p[0] for p in outline), max(p[0] for p in outline)
    south, north = min(p[1] for p in outline), max(p[1] for p in outline)
    narrow = math.cos(math.radians((south + north) / 2))  # a degree of longitude against one of latitude
    scale = WIDTH / ((east - west) * narrow)
    return lambda x, y: ((x - west) * narrow * scale, (north - y) * scale), round((north - south) * scale)


def build() -> tuple[dict, dict]:
    districts = json.loads(DISTRICTS.read_text())
    farmland = json.loads(FARMLAND.read_text())
    outline = boundary(districts["features"])
    at, height = drawing(outline)

    def draw(ring: list[Point]) -> list[tuple[int, int]]:
        points = [(round(x), round(y)) for x, y in (at(*p) for p in simplify(ring, TOLERANCE))]
        return [p for i, p in enumerate(points) if p != points[i - 1]]

    def path(rings: list[list[tuple[int, int]]]) -> str:
        return "".join("M" + "L".join(f"{x} {y}" for x, y in ring) + "Z" for ring in rings if len(ring) > 2)

    size = {"width": WIDTH, "height": height}
    farms = [draw(ring) for feature in farmland["features"] for ring in rings_of(feature["geometry"]) if len(ring) > 3]
    return (
        {"source": {"title": "Suffolk County GIS, Voting Precincts (Suffolk County Board of Elections)", "url": districts["source"]}, **size, "path": path([draw(outline)])},
        {"source": farmland["source"], **size, "path": path([ring for ring in farms if area(ring) >= SMALLEST])},
    )


if __name__ == "__main__":
    for out, shape in zip((OUTLINE_OUT, FARMLAND_OUT), build()):
        out.write_text(json.dumps(shape, ensure_ascii=False, indent=1) + "\n")
        print(f"{out.relative_to(ROOT)}: {len(shape['path']):,} characters, {shape['width']} by {shape['height']}")
