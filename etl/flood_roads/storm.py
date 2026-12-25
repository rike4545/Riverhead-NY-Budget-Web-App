#!/usr/bin/env python3
"""Run a storm over the grid and keep the deepest water each cell saw, in feet.

  FLOOD_WORK=/some/folder python3 etl/flood_roads/storm.py <inches in an hour> <field|bare> <name>

NOAA's Atlas 14 puts an hour's rain at Riverhead (40.95, -72.67) at 1.95 inches once in ten years on average and 3.04 inches once
in a hundred. Needs gcc. About five minutes on four cores.
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

from common import CELL, WORK

HERE = Path(__file__).resolve().parent


def main() -> None:
    inches, fields, name = float(sys.argv[1]), sys.argv[2], sys.argv[3]
    g = np.load(WORK / "ground.npz")
    on = g["active"]
    r, c = np.flatnonzero(on.any(1)), np.flatnonzero(on.any(0))
    cut = np.s_[max(r[0] - 2, 0):r[-1] + 3, max(c[0] - 2, 0):c[-1] + 3]
    box = WORK / f"storm-{name}"
    box.mkdir(exist_ok=True)
    layers = {
        "height": g["height"] * .3048, "store": (1000 / np.maximum(g[f"{fields}_curve"], 1) - 10) * .0254,  # the curve number as metres the ground can store
        "rough": g["rough"], "soak": g["soak"] * .0254 / 3600, "active": on,
    }
    for key, layer in layers.items():
        np.ascontiguousarray(layer[cut]).astype("f4").tofile(box / f"{key}.f32")
    subprocess.run(["gcc", "-Ofast", "-march=native", "-mprefer-vector-width=512", "-fopenmp", "-o", str(WORK / "rain"), str(HERE / "rain.c"), "-lm"], check=True)
    rows, cols = on[cut].shape
    subprocess.run([str(WORK / "rain"), str(rows), str(cols), str(CELL * .3048), str(inches * .0254), str(box)], check=True)
    deepest = np.zeros(on.shape, "f4")
    deepest[cut] = np.fromfile(box / "deepest.f32", "f4").reshape(rows, cols) / .3048
    np.save(WORK / f"depth-{name}.npy", deepest)
    shutil.rmtree(box)


if __name__ == "__main__":
    main()
