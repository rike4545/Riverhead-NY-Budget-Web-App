"""The grid every step of the road check works on, and where its files are kept.

The road check behind /flash-flood-roads/ lets an hour of rain fall on Riverhead and sees which roads go under. Run it again when
a newer survey of ground heights, crop map or assessment roll is out, or when a place is added to
etl/data/flood-roads/places.json (then only the last step). In order, with FLOOD_WORK set to a folder with 4 GB free:

  fetch.py                          downloads the ground, roads, farms, crops, soils and flood zones
  ground.py                         lays them on one grid
  storm.py 3.04 field hundred       the hour of rain NOAA expects once in 100 years, then once in 10, then that one on bare fields
  storm.py 1.95 field ten
  storm.py 1.95 bare ten-bare
  roads.py                          reads the roads and the land that drains to each place; writes web/public/data/flash-flood-check.json

It needs gcc, and numba, numpy, pyproj, pyshp, rasterio, scipy and shapely, which nothing else here uses: put them in an
environment of their own. etl/test_flood_roads.py tests it without them.

Everything is laid on one 20-foot grid in New York's Long Island State Plane system (EPSG:2263, feet).
"""
from __future__ import annotations

import os
from pathlib import Path

WORK = Path(os.environ.get("FLOOD_WORK", "/tmp/flood-roads"))
X0, Y1, CELL = 1_293_000, 312_000, 20  # the west and north edges of the grid, and the side of a cell, in feet
ROWS, COLS = 2_800, 5_000
ACRES = CELL * CELL / 43_560  # one cell in acres
OWNER = {"01": "State", "02": "County", "03": "Town", "14": "Private"}  # the State's codes for who a road belongs to


def cell(x: float, y: float) -> tuple[int, int]:
    return int((Y1 - y) // CELL), int((x - X0) // CELL)
