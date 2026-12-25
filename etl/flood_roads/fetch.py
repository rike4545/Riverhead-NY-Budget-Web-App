#!/usr/bin/env python3
"""Download what the road check needs, all of it public and official.

  ground     USGS 3D Elevation Program, one-metre ground heights flown over Long Island in 2024
  roads      New York State's street map, with who each road belongs to
  farms      the State's copy of the 2025 assessment roll: only parcels the assessor classes as agricultural (100 to
             199), and only their outlines, class and acres. No names or addresses are asked for.
  basins     from the same roll, the outlines of the lots the Town owns that are classed as flood control (821)
  crops      USDA Cropland Data Layer, 2025
  soils      USDA soil survey (SSURGO), with each soil's hydrologic group
  zones      FEMA's flood zones
  town       the Census Bureau's outline of the Town

  FLOOD_WORK=/some/folder python3 etl/flood_roads/fetch.py     # about 2.2 GB; files already there are kept
"""
from __future__ import annotations

import concurrent.futures as cf
import json
import shutil
import time
import urllib.parse
import urllib.request

from common import WORK

STATE = "https://nysgeohub.ny.gov/arcgis/rest/services/"
FEMA = "https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query"
SOILS = "https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest"
CROPS = "https://nassgeodata.gmu.edu/webservice/nass_data_cache/byfips/CDL_2025_36103.tif"
TOWNS = "https://www2.census.gov/geo/tiger/TIGER2025/COUSUB/tl_2025_36_cousub.zip"
GROUND = "https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/NY_LongIsland_A24/TIFF/USGS_1M_18_{}_NY_LongIsland_A24.tif"
TILES = ("x68y453", "x68y454", "x69y453", "x69y454", "x69y455", "x70y453", "x70y454", "x70y455")
BOX = (-72.88, 40.87, -72.53, 41.01)  # the Town and the land that drains to it, in degrees


def ask(url: str, data: bytes | None = None, headers: dict | None = None, tries: int = 4) -> bytes:
    for n in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data, {"User-Agent": "road-check/1.0", **(headers or {})}), timeout=90) as r:
                return r.read()
        except OSError as error:
            last = error
            time.sleep(1 + 2 * n)
    raise SystemExit(f"{url}: {last}")


def save(url: str, name: str) -> None:
    path = WORK / name
    if path.exists():
        return
    part = path.with_suffix(".part")
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "road-check/1.0"}), timeout=120) as r, part.open("wb") as f:
        shutil.copyfileobj(r, f, 1 << 20)
    part.rename(path)


def layer(url: str, where: str, fields: str, name: str, **more: str) -> None:
    """Every feature of a map layer that matches, a few hundred at a time. Fewer than the service counted is an error."""
    if (WORK / name).exists():
        return
    post = lambda **k: json.loads(ask(url, urllib.parse.urlencode({"f": "json", **k}).encode()))
    found = post(where=where, returnIdsOnly="true", **more)
    if "error" in found:
        raise SystemExit(f"{name}: {found['error']}")
    ids = found["objectIds"]
    size = 25 if "NFHL" in url else 400
    with cf.ThreadPoolExecutor(3) as pool:
        got = pool.map(lambda i: post(objectIds=",".join(map(str, ids[i:i + size])), outFields=fields, outSR="2263", returnGeometry="true"), range(0, len(ids), size))
        rows = [f for page in got for f in page.get("features", [])]
    if len(rows) != len(ids):
        raise SystemExit(f"{name}: {len(rows)} of {len(ids)} came back")
    (WORK / name).write_text(json.dumps(rows))


def soils() -> None:
    if (WORK / "soils.json").exists():
        return
    sql = lambda q: json.loads(ask(SOILS, json.dumps({"query": q, "format": "JSON"}).encode(), {"Content-Type": "application/json"})).get("Table", [])
    shapes = {}
    for i in range(7):
        for k in range(4):
            x, y = round(BOX[0] + .05 * i, 3), round(BOX[1] + .035 * k, 3)
            box = f"POLYGON(({x} {y},{x + .05} {y},{x + .05} {y + .035},{x} {y + .035},{x} {y}))"
            for key, unit, shape in sql(f"SELECT p.mupolygonkey, p.mukey, p.mupolygongeo.STAsText() FROM mupolygon p WHERE p.mupolygonkey IN (SELECT mupolygonkey FROM SDA_Get_Mupolygonkey_from_intersection_with_WktWgs84('{box}'))"):
                shapes[key] = (unit, shape)
    units = sorted({u for u, _ in shapes.values()})
    groups = sql(f"SELECT mu.mukey, mu.musym, ma.hydgrpdcd FROM mapunit mu JOIN muaggatt ma ON ma.mukey = mu.mukey WHERE mu.mukey IN ({','.join(units)})")
    (WORK / "soils.json").write_text(json.dumps({"shapes": list(shapes.values()), "groups": groups}))


def main() -> None:
    WORK.mkdir(parents=True, exist_ok=True)
    with cf.ThreadPoolExecutor(4) as pool:
        for job in [pool.submit(save, GROUND.format(t), f"{t}.tif") for t in TILES]:
            job.result()
    save(CROPS, "crops.tif")
    save(TOWNS, "towns.zip")
    layer(STATE + "Transportation/NYS_Streets/MapServer/4/query", "(LeftCityTownName='Riverhead' OR RightCityTownName='Riverhead') AND (LeftCountyName='Suffolk' OR RightCountyName='Suffolk')", "CompleteStreetName,JURISDICTION,ACC,LeftPlaceName,LeftZipName", "roads.json")
    layer(STATE + "Parcels/NYS_Tax_Parcels_Public/FeatureServer/1/query", "COUNTY_NAME='Suffolk' AND CITYTOWN_NAME='Riverhead' AND PROP_CLASS LIKE '1%'", "PROP_CLASS,CALC_ACRES,ROLL_YR", "farms.json")
    layer(STATE + "Parcels/NYS_Tax_Parcels_Public/FeatureServer/1/query", "COUNTY_NAME='Suffolk' AND CITYTOWN_NAME='Riverhead' AND PROP_CLASS = '821' AND PRIMARY_OWNER LIKE '%Town of Riverhead%'", "PROP_CLASS,CALC_ACRES,ROLL_YR", "basins.json")
    layer(FEMA, "1=1", "FLD_ZONE,SFHA_TF", "zones.json", geometry=",".join(map(str, BOX)), geometryType="esriGeometryEnvelope", inSR="4326", spatialRel="esriSpatialRelIntersects")
    soils()
    print("ready in", WORK)


if __name__ == "__main__":
    main()
