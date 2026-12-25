#!/usr/bin/env python3
"""Read the storms off the roads: which stretches go under, which are beside farms, and how much land drains to each place on record.

Two lists come out. "check" is every stretch of public road the 1-in-100-year hour of rain puts six inches or more on. "places" are
the ones official records and news reports name (etl/data/flood-roads/places.json says where each is), with the land that drains onto
each, followed downhill by water.py, and the water it would send in a two-inch rain. Both are placed on the drawing of the Town
that the site's maps use, and "map" has the farm parcels and main roads to go behind them.

On flat ground an inch of height decides which way water runs, so the land is worked out fifteen times with a small random error
in every height. The middle answer is the figure, and "between" is where most of the fifteen fall (the 10th and 90th percentiles).

  FLOOD_WORK=/some/folder python3 etl/flood_roads/roads.py     # after storm.py has made hundred, ten and ten-bare; about a minute
"""
from __future__ import annotations

import json
import sys
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context
from pathlib import Path

import numpy as np
import pyproj
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, nearest_points, unary_union

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(1, str(ROOT / "etl"))
from build_town_shape import DISTRICTS, boundary, drawing  # noqa: E402
from common import ACRES, CELL, OWNER, WORK, cell  # noqa: E402
from ground import rings  # noqa: E402
from water import downhill, drains_to, keepers  # noqa: E402

PLACES = ROOT / "etl/data/flood-roads/places.json"
OUT = ROOT / "web/public/data/flash-flood-check.json"
NOT_ROADS = {"Driveway", "Unnamed Street", "Ramp", "Parking Lot", "Connecting Road", "Traffic Circle"}
BESIDE = 60  # feet from the middle of the road to a farm parcel
RAIN, STATE_RAIN = 2 / 12, 3.88 / 12  # feet: the Town's design rain, and NOAA's 10-year, 6-hour rain here, which the State's grant uses
PERVIOUS = .30  # the share of rain that runs off open ground, from the drainage criteria on the same plans; pavement and roofs are 1
RUNS, ERROR = 15, .1  # how many times the land is worked out, and the size of the random error in each height, in feet
FLAT: dict = {}  # what every run shares, set in main() before the runs start


def land(run: int) -> dict:
    """The acres, acres of field and cubic yards of water that reach each place, and the Town's list together, in one run."""
    z = FLAT["height"] + np.random.default_rng(run).normal(0, ERROR, FLAT["height"].shape).astype("f4")
    down, level, order = downhill(z, FLAT["active"])
    label, keep = keepers(z.ravel(), level, order, down, (FLAT["share"] * RAIN).astype("f4"), z.shape[1])

    def sizes(where):
        return [where.sum() * ACRES, (where & FLAT["field"]).sum() * ACRES, FLAT["share"][where].sum() * CELL ** 2 / 27]
    out, listed = {}, np.zeros(z.size, bool)
    for key, (cells, town_list) in FLAT["spots"].items():
        spot = np.zeros(z.size, bool)
        spot[cells] = True
        spot = drains_to(spot, order, down, label, keep)
        out[key] = sizes(spot)
        if town_list:
            listed |= spot
    return out | {"town_list": sizes(listed)}


def middle_of(runs: list[dict], key: str) -> dict:
    acres, fields, full = np.array([r[key] for r in runs]).T  # full: cubic yards if every drop of a foot of rain ran off
    return {
        "acres": round(float(np.median(acres))), "between": [round(float(np.percentile(acres, p))) for p in (10, 90)], "fields": round(float(np.median(fields))),
        "cubic_yards": round(float(np.median(full)) * RAIN), "cubic_yards_state": round(float(np.median(full)) * STATE_RAIN),
    }


def main() -> None:
    g = np.load(WORK / "ground.npz")
    town, sea, water, farm, road, paved, field, active = (g[k] for k in ("town", "sea", "water", "farm", "road", "paved", "field", "active"))
    storm = {k: np.load(WORK / f"depth-{k}.npy") for k in ("hundred", "ten", "ten-bare")}
    rows, cols = town.shape
    to_farm = ndi.distance_transform_edt(~farm) * CELL

    pieces = []
    for f in json.loads((WORK / "roads.json").read_text()):
        a = f["attributes"]
        name = (a["CompleteStreetName"] or "").strip()
        if a["JURISDICTION"] in OWNER and a["ACC"] != "1" and name and name not in NOT_ROADS and " to " not in name and not name.startswith(("Exit ", "Interstate")):
            # the State names the place to the left of a road; along the river that is Riverside, in Southampton
            place = a["LeftPlaceName"] if a["LeftPlaceName"] not in (None, "Riverside") else a["LeftZipName"] or ""
            pieces += [(name, place, OWNER[a["JURISDICTION"]], LineString(p)) for p in f["geometry"]["paths"] if len(p) > 1]
    tree = STRtree([p[3] for p in pieces])

    outline = boundary(json.loads(DISTRICTS.read_text())["features"])
    at_degrees, _ = drawing(outline)
    degrees = pyproj.Transformer.from_crs(2263, 4326, always_xy=True).transform

    def drawn(x, y, places=1):
        return tuple(round(v, places) for v in at_degrees(*degrees(x, y)))

    def path(lines, places=1, close=False):
        """Lines or rings as an SVG path on that drawing."""
        out = []
        for line in lines:
            points = [drawn(*p[:2], places) for p in line.coords]
            points = [p for i, p in enumerate(points) if not i or p != points[i - 1]]
            if len(points) > (2 if close else 1):
                out.append("M" + "L".join(f"{x:g} {y:g}" for x, y in points) + ("Z" if close else ""))
        return "".join(out)

    def along(line, step=10):
        return [(p.x, p.y) for p in (line.interpolate(d) for d in np.arange(0, line.length, step))]

    # every public road, every ten feet
    walked, wet = 0, {k: defaultdict(list) for k in storm}
    for name, place, owner, line in pieces:
        if owner == "Private":
            continue
        for x, y in along(line):
            c = cell(x, y)
            if town[c] and not sea[c] and not water[c]:
                walked += 10
                for k, depth in storm.items():
                    if depth[c] >= .5:
                        wet[k][name].append((x, y, float(depth[c]), place, owner, to_farm[c] <= BESIDE))

    def near(name, x, y):
        """The closest road that meets this one."""
        here, best = Point(x, y), None
        for i in tree.query(here.buffer(4000)):
            other = pieces[i]
            if other[0] == name:
                continue
            for j in tree.query(other[3].buffer(30)):
                if pieces[j][0] == name and other[3].distance(pieces[j][3]) < 30:
                    d = nearest_points(pieces[j][3], other[3])[0].distance(here)
                    if best is None or d < best[0]:
                        best = (d, other[0])
        return best

    def stretches(points):
        """Wet points on one road within 200 feet of each other are one stretch; under 40 feet is left out."""
        out = []
        for name, v in points.items():
            group = list(range(len(v)))

            def find(a):
                while group[a] != a:
                    group[a] = a = group[group[a]]
                return a
            for a, b in cKDTree([(p[0], p[1]) for p in v]).query_pairs(200):
                group[find(a)] = find(b)
            runs = defaultdict(list)
            for a in range(len(v)):
                runs[find(a)].append(v[a])
            for run in runs.values():
                if len(run) >= 4:
                    x, y, deep, place, *_ = max(run, key=lambda p: p[2])
                    out.append(dict(road=name, place=place, owner=Counter(p[4] for p in run).most_common(1)[0][0], x=x, y=y, inches=round(deep * 12), feet=len(run) * 10, farm=any(p[5] for p in run)))
        return out

    found = {k: stretches(v) for k, v in wet.items()}
    for s in found["hundred"]:
        s["near"] = near(s["road"], s["x"], s["y"])

    # each place on record: the road there, how deep the storms leave it, and the cells its water is followed to
    share = np.where(farm & ~road, np.where(paved == 1, 1, PERVIOUS), PERVIOUS + (1 - PERVIOUS) * paved) * active
    ponds, _ = ndi.label(storm["hundred"] >= .25, np.ones((3, 3)))
    lines = defaultdict(list)
    for name, place, owner, line in pieces:
        lines[name].append((place, owner, line))
    zones = json.loads((WORK / "zones.json").read_text())
    high_risk = unary_union([rings(f["geometry"]) for f in zones if f["attributes"]["SFHA_TF"] == "T"])
    basins = [(rings(f["geometry"]), f["attributes"]["CALC_ACRES"]) for f in json.loads((WORK / "basins.json").read_text())]

    def road_line(name, places):
        return unary_union([line for place, _, line in lines[name] if not places or place in places])

    places, spots = [], {}
    for r in json.loads(PLACES.read_text())["places"]:
        entry = {"id": r["id"]}
        if "at" in r:
            at = r["at"]
            line = road_line(at["road"], at.get("in"))
            if "cross" in at:
                meets = [nearest_points(line, road_line(c, at.get("in")))[0] for c in at["cross"]]
                middle = Point(np.mean([p.x for p in meets]) + at.get("east", 0), np.mean([p.y for p in meets]) + at.get("north", 0))
                middle = nearest_points(line, middle)[0]
                reach = at.get("reach") or max(p.distance(middle) for p in meets)
            else:
                middle, reach = line.centroid, 20_000
            part = line.intersection(middle.buffer(reach))
            stretch = [l for l in getattr(part, "geoms", [part]) if l.geom_type == "LineString"]
            walk = [p for l in stretch for p in along(l)]
            cells = sorted({cell(*p) for p in walk})
            deep = {k: max(d[c] for c in cells) for k, d in storm.items()}
            x, y = max(walk, key=lambda p: storm["hundred"][cell(*p)])
            wide = {(i + a, j + b) for i, j in cells for a in (-1, 0, 1) for b in (-1, 0, 1) if road[i + a, j + b]} | set(cells)
            ii, jj = np.array(sorted(wide)).T
            spot = np.zeros((rows, cols), bool)
            touching = np.unique(ponds[ii, jj])
            window = np.s_[ii.min() - 15:ii.max() + 16, jj.min() - 15:jj.max() + 16]
            spot[window] = np.isin(ponds[window], touching[touching > 0])
            spot[ii, jj] = True
            spots[r["id"]] = np.flatnonzero(spot), r.get("town_list", False)
            on = Counter()
            for place, owner, l in lines[at["road"]]:
                on[place, owner] += l.intersection(unary_union(stretch).buffer(1)).length
            hamlet, owner = (Counter({k: sum(v for key, v in on.items() if key[i] == k) for k in {key[i] for key in on}}).most_common(1)[0][0] for i in (0, 1))
            entry |= dict(
                hamlet=hamlet, owner=owner, at=drawn(x, y), line=path([l.simplify(40) for l in stretch]), feet=len(walk) * 10,
                farm=round(float(np.mean([to_farm[c] <= BESIDE for c in cells])), 2), high_risk=round(float(np.mean([high_risk.contains(Point(p)) for p in walk[::5]])), 2),
                inches={k: round(float(v) * 12) for k, v in deep.items()}, basin=round(min(shape.distance(unary_union(stretch)) for shape, _ in basins), -1),
            )
        places.append(entry)

    # the land that drains to each, worked out again and again
    FLAT.update(height=g["height"].astype("f4"), active=active, share=share.ravel(), field=field.ravel(), spots=spots)
    with ProcessPoolExecutor(3, get_context("fork")) as pool:
        runs = list(pool.map(land, range(RUNS)))
    for entry in places:
        if entry["id"] in spots:
            entry |= middle_of(runs, entry["id"])

    # the farm parcels and the main roads, for the map: joined up, and simplified to about a unit of the drawing. A few lots the
    # assessor classes as farms are under the bay, and are left off
    farms = [rings(f["geometry"]) for f in json.loads((WORK / "farms.json").read_text())]
    joined = unary_union([a.buffer(30) for a in farms if (town & ~sea)[cell(*a.representative_point().coords[0])]]).buffer(-30).simplify(80)
    farms = [a for a in getattr(joined, "geoms", [joined]) if a.area > 5 * 43_560]
    big = linemerge(unary_union([LineString(p) for f in json.loads((WORK / "roads.json").read_text()) if f["attributes"]["ACC"] in ("1", "2", "3", "4") and f["attributes"]["JURISDICTION"] in OWNER and f["attributes"]["CompleteStreetName"] != "Ramp" for p in f["geometry"]["paths"] if len(p) > 1]))
    main_roads = [l.simplify(80) for l in getattr(big, "geoms", [big]) if l.length > 1_500]

    out = {
        "walked_miles": round(walked / 5280), "roads_walked": len({(p[0], p[1]) for p in pieces if p[2] != "Private"}),
        "land_acres": round(float((town & ~sea & ~water).sum() * ACRES)), "farm_acres": round(float((farm & town & ~sea & ~water).sum() * ACRES)),
        "storms": {k: {"stretches": len(v), "roads": len({(s["road"], s["place"]) for s in v}), "farm_stretches": sum(s["farm"] for s in v), "farm_roads": len({(s["road"], s["place"]) for s in v if s["farm"]}), "farm_feet": sum(s["feet"] for s in v if s["farm"]), "in_high_risk_zone": sum(high_risk.contains(Point(s["x"], s["y"])) for s in v)} for k, v in found.items()},
        "town_list": middle_of(runs, "town_list"),
        "basins": {"lots": len(basins), "acres": round(sum(acres for _, acres in basins))},
        "places": places,
        "check": [dict(road=s["road"], hamlet=s["place"], owner=s["owner"], near=s["near"][1] if s["near"] else None, away=round(s["near"][0], -1) if s["near"] else None, inches=s["inches"], feet=s["feet"], farm=s["farm"], at=drawn(s["x"], s["y"])) for s in sorted(found["hundred"], key=lambda s: (s["road"], s["place"], -s["inches"]))],
        "map": {"farms": path([r for a in farms for r in (a.exterior, *a.interiors) if Polygon(r).area > 3 * 43_560], 0, True), "roads": path(main_roads, 0)},
    }
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(json.dumps({k: v for k, v in out.items() if k not in ("places", "check", "map")}, indent=1))


if __name__ == "__main__":
    main()
