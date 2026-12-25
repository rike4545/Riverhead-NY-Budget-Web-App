"""Follow water downhill over a grid of ground heights.

Cell by cell from the edges in (priority-flood: Barnes, Lehman and Mulla, Computers & Geosciences 62, 2014). Water runs into a
hollow, fills it and spills over its lip, unless the hollow is two feet deep or more and can hold everything its own land sends
it, as a recharge basin does. These three run under numba when it is there; the tests run them without it, on a few cells.
"""
from __future__ import annotations

import heapq

import numpy as np

try:
    from numba import njit
except ImportError:
    def njit(f):
        return f


@njit
def downhill(z, active):
    """The next cell down from each, the level each hollow fills to, and the cells from the lowest up."""
    rows, cols = z.shape
    n = rows * cols
    down, level, seen, order, k = np.full(n, -1, np.int64), np.zeros(n, np.float32), np.zeros(n, np.uint8), np.empty(n, np.int64), 0
    heap = [(np.float32(0), np.int64(0))]
    heap.pop()
    for i in range(1, rows - 1):
        for j in range(1, cols - 1):
            if active[i, j] and not active[i - 1:i + 2, j - 1:j + 2].all():
                seen[i * cols + j], level[i * cols + j] = 1, z[i, j]
                heapq.heappush(heap, (z[i, j], np.int64(i * cols + j)))
    while heap:
        height, c = heapq.heappop(heap)
        order[k] = c
        k += 1
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                a, b = c // cols + di, c % cols + dj
                m = a * cols + b
                if not active[a, b] or seen[m]:
                    continue
                seen[m], down[m], level[m] = 1, c, max(z[a, b], height)
                heapq.heappush(heap, (level[m], np.int64(m)))
    return down, level, order[:k]


@njit
def keepers(z, level, order, down, runoff, cols):
    """Hollows two feet deep or more with room for all the water that reaches them, by cell."""
    n = len(z)
    label, stack, count = np.zeros(n, np.int32), np.empty(n, np.int64), 0
    for first in order:
        if label[first] or level[first] - z[first] <= .05:
            continue
        count += 1
        label[first], stack[0], s = count, first, 1
        while s:
            s -= 1
            c = stack[s]
            for m in (c - cols - 1, c - cols, c - cols + 1, c - 1, c + 1, c + cols - 1, c + cols, c + cols + 1):
                if not label[m] and level[m] - z[m] > .05 and abs(level[m] - level[first]) < 1e-4:
                    label[m], stack[s] = count, m
                    s += 1
    room, deep, came, arriving = np.zeros(count + 1), np.zeros(count + 1), np.zeros(count + 1), np.zeros(n)
    for c in order:
        room[label[c]] += level[c] - z[c]
        deep[label[c]] = max(deep[label[c]], level[c] - z[c])
    keep = np.zeros(count + 1, np.uint8)
    for k in range(len(order) - 1, -1, -1):  # from the top down
        c = order[k]
        water, here, to = arriving[c] + runoff[c], label[c], down[c]
        if not here:
            if to >= 0:
                arriving[to] += water
            continue
        came[here] += water
        if to < 0 or label[to] != here:  # the lip, where whatever does not fit runs on
            if came[here] <= room[here]:
                keep[here] = deep[here] >= 2
            elif to >= 0:
                arriving[to] += came[here] - room[here]
    return label, keep


@njit
def drains_to(place, order, down, label, keep):
    """Every cell whose water reaches the place."""
    out = place.copy()
    for c in order:
        to = down[c]
        if not out[c] and to >= 0 and out[to] and not (keep[label[c]] and label[to] != label[c]):
            out[c] = True
    return out
