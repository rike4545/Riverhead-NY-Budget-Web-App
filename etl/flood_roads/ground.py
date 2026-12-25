#!/usr/bin/env python3
"""Turn the downloads into one grid: how high the ground is, how much rain runs off it, how rough it is, and what is on it.

How much rain runs off each cell is the Natural Resources Conservation Service's curve number (Technical Release 55, tables
2-2a to 2-2c), looked up from the crop map and the soil's hydrologic group. A field is a parcel the assessor classes as
agricultural that has no trees or buildings. It counts as a row crop in good order, or as bare soil in the second set.

  FLOOD_WORK=/some/folder python3 etl/flood_roads/ground.py      # after fetch.py; about a minute
"""
from __future__ import annotations

import io
import json
import zipfile

import numpy as np
import pyproj
import rasterio
import shapefile
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy import ndimage as ndi
from shapely import wkt
from shapely.geometry import MultiLineString, Polygon, shape
from shapely.ops import transform

from common import ACRES, CELL, COLS, ROWS, WORK, X0, Y1

GRID, SHAPE, FEET = from_origin(X0, Y1, CELL, CELL), (ROWS, COLS), 3.28083333
# curve numbers for hydrologic soil groups A, B, C, D
CURVE = {
    "field": (67, 78, 85, 89), "bare": (77, 86, 91, 94), "orchard": (43, 65, 76, 82), "grass": (49, 69, 79, 84), "open": (49, 69, 79, 84),
    "low": (61, 75, 83, 87), "medium": (77, 85, 90, 92), "high": (89, 92, 94, 95), "wood": (30, 55, 70, 77), "brush": (35, 56, 70, 77),
    "barren": (77, 86, 91, 94), "wet": (80, 80, 80, 80), "water": (100, 100, 100, 100),
}
ROUGH = {"field": .06, "orchard": .08, "grass": .07, "open": .05, "low": .05, "medium": .04, "high": .03, "wood": .15, "brush": .10, "barren": .03, "wet": .10, "water": .03}
COVER = {111: "water", 121: "open", 122: "low", 123: "medium", 124: "high", 131: "barren", 141: "wood", 142: "wood", 143: "wood", 152: "brush", 176: "grass", 190: "wet", 195: "wet", 66: "orchard", 67: "orchard", 68: "orchard", 69: "orchard", 70: "orchard", 0: "water", 36: "grass", 37: "grass", 59: "grass"}
PAVED = {121: .10, 122: .35, 123: .60}  # the middle of the paved share the map's own classes stand for: under 20%, 20 to 49%, 50 to 79%
WIDTH = {"1": 60, "2": 44, "3": 40, "4": 28}  # feet of pavement by the State's class of road; 26 for the rest


def rings(geometry: dict):
    out = None
    for ring in geometry["rings"]:
        p = Polygon(ring).buffer(0)
        out = p if out is None else out.symmetric_difference(p)
    return out


def burn(shapes, fill=0):
    return rasterize(shapes, out_shape=SHAPE, transform=GRID, fill=fill, dtype="u1")


def main() -> None:
    # ground heights: the mean of the one-metre cells inside each 20-foot one
    height = np.full(SHAPE, np.nan, "f4")
    for tile in sorted(WORK.glob("x[67]*y45*.tif")):
        with rasterio.open(tile) as r:
            part = np.full(SHAPE, np.nan, "f4")
            reproject(rasterio.band(r, 1), part, src_nodata=r.nodata, dst_transform=GRID, dst_crs="EPSG:2263", dst_nodata=np.nan, resampling=Resampling.average, num_threads=4)
        height = np.where(np.isnan(height), part, height)
    height *= FEET
    with rasterio.open(WORK / "crops.tif") as r:
        crop = np.zeros(SHAPE, "u1")
        reproject(rasterio.band(r, 1), crop, dst_transform=GRID, dst_crs="EPSG:2263", resampling=Resampling.nearest)

    z = zipfile.ZipFile(WORK / "towns.zip")
    base = next(n for n in z.namelist() if n.endswith(".shp"))[:-4]
    towns = shapefile.Reader(**{k: io.BytesIO(z.read(f"{base}.{k}")) for k in ("shp", "dbf", "shx")})
    outline = next(shape(s.shape.__geo_interface__) for s in towns.iterShapeRecords() if s.record["NAME"] == "Riverhead" and s.record["COUNTYFP"] == "103")
    town = burn([(transform(pyproj.Transformer.from_crs(4269, 2263, always_xy=True).transform, outline), 1)]).astype(bool)

    soils = json.loads((WORK / "soils.json").read_text())
    group = {unit: ("W" if symbol == "W" else "D" if symbol == "Tm" or (g and "D" in g) else g or "B") for unit, symbol, g in soils["groups"]}  # wet soils count as undrained; a soil with no group as B
    code = {"A": 1, "B": 2, "C": 3, "D": 4, "W": 5}
    move = pyproj.Transformer.from_crs(4326, 2263, always_xy=True).transform
    soil = burn([(transform(move, wkt.loads(s)), code[group[u]]) for u, s in soils["shapes"]], fill=2)
    farm = burn([(rings(f["geometry"]), 1) for f in json.loads((WORK / "farms.json").read_text())]).astype(bool)
    roads = json.loads((WORK / "roads.json").read_text())
    road = burn([(MultiLineString(f["geometry"]["paths"]).buffer(WIDTH.get(f["attributes"]["ACC"], 26) / 2), 1) for f in roads if f["attributes"]["JURISDICTION"] not in ("10", "15")]).astype(bool)

    cover = np.full(SHAPE, "field", "U8")
    for value in np.unique(crop):
        cover[crop == value] = COVER.get(int(value), "field")
    cover[farm & np.isin(cover, ("grass", "open", "barren", "low", "brush"))] = "field"
    letter = np.clip(soil, 1, 4) - 1
    water = soil == 5

    def curve(fields: str) -> np.ndarray:
        out = np.zeros(SHAPE, "f4")
        for kind in np.unique(cover):
            here = cover == kind
            out[here] = np.array(CURVE[fields if kind == "field" else kind], "f4")[letter[here]]
        out[road], out[water] = 98, 100
        return out

    rough = np.zeros(SHAPE, "f4")
    for kind, value in ROUGH.items():
        rough[cover == kind] = value
    rough[road] = .016
    soak = np.array([.30, .15, .05, 0], "f4")[letter]  # inches an hour: the least each group takes in once wet (TR-55, appendix A)
    soak[road | water | np.isin(cover, ("high", "water"))] = 0

    # the Sound and the bays: ground under a foot high, or none at all, joined into one large sheet
    low = np.isnan(height) | (height < 1)
    label, _ = ndi.label(low)
    size = np.bincount(label.ravel())
    sea = low & np.isin(label, np.flatnonzero(size > 20_000)) & (label > 0)
    height = np.where(np.isnan(height), 0, height)
    active = ndi.binary_dilation(town, iterations=150) & ~sea  # the Town and 3,000 feet around it
    active[:2] = active[-2:] = False
    active[:, :2] = active[:, -2:] = False

    paved = np.where(road | (cover == "high"), 1, 0).astype("f4")
    for value, share in PAVED.items():
        paved = np.where((paved == 0) & (crop == value) & ~farm, share, paved)
    field = farm & (cover == "field") & ~road
    np.savez(WORK / "ground.npz", height=height.astype("f4"), field_curve=curve("field"), bare_curve=curve("bare"), rough=rough, soak=soak, sea=sea, active=active, town=town, farm=farm, road=road, water=water, paved=paved.astype("f4"), field=field)
    land = town & ~sea & ~water
    print(f"land in the Town {land.sum() * ACRES:,.0f} acres; farm parcels {farm.sum() * ACRES:,.0f}, of which fields {field.sum() * ACRES:,.0f}; cells with no height on land {np.isnan(height[land]).sum()}")


if __name__ == "__main__":
    main()
