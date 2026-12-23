"""Cloud shapes for the consulting pages, as grids of density.
A cloud is a heap of overlapping balls, worn away at the surface by cell noise."""
import math
import numpy as np
from numba import njit, prange


@njit(inline="always")
def _hash(x, y, z, s):
    n = (x * 374761393 + y * 668265263 + z * 1274126177 + s * 974634777) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 16)) * 2246822519) & 0xFFFFFFFF
    return ((n ^ (n >> 13)) & 0xFFFFFF) / 16777215.0


@njit(inline="always")
def cells(px, py, pz, seed):
    """1 at the middle of a cell, falling to 0 at its walls."""
    ix, iy, iz = math.floor(px), math.floor(py), math.floor(pz)
    best = 9.0
    for a in range(-1, 2):
        for b in range(-1, 2):
            for c in range(-1, 2):
                x, y, z = int(ix + a), int(iy + b), int(iz + c)
                dx = x + _hash(x, y, z, seed) - px
                dy = y + _hash(x, y, z, seed + 1) - py
                dz = z + _hash(x, y, z, seed + 2) - pz
                d = dx * dx + dy * dy + dz * dz
                if d < best:
                    best = d
    return max(0.0, 1.0 - math.sqrt(best))


@njit(inline="always")
def value(px, py, pz, seed):
    ix, iy, iz = math.floor(px), math.floor(py), math.floor(pz)
    fx, fy, fz = px - ix, py - iy, pz - iz
    fx, fy, fz = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy), fz * fz * (3 - 2 * fz)
    t = 0.0
    for a in range(2):
        for b in range(2):
            for c in range(2):
                w = (fx if a else 1 - fx) * (fy if b else 1 - fy) * (fz if c else 1 - fz)
                t += w * _hash(int(ix) + a, int(iy) + b, int(iz) + c, seed)
    return t


@njit(parallel=True, fastmath=True)
def bend(nx, ny, nz, h, seed):
    """A gentle push in each direction, so the balls stop reading as balls."""
    out = np.zeros((3, nx, ny, nz), np.float32)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                x, y, z = i * h, j * h, k * h
                for a in range(3):
                    out[a, i, j, k] = 0.17 * (value(x * 2.3, y * 2.3, z * 2.3, seed + a) - 0.5) + 0.07 * (
                        value(x * 6.1, y * 6.1, z * 6.1, seed + 5 + a) - 0.5)
    return out


@njit(parallel=True, fastmath=True)
def fill(balls, push, nx, ny, nz, h, ox, oz):
    """How far inside the nearest ball each point is."""
    out = np.full((nx, ny, nz), -1.0, np.float32)
    for i in prange(nx):
        for b in range(balls.shape[0]):
            bx, by, bz, r = balls[b]
            reach = r + 0.12
            if abs(i * h - ox - bx) > reach:
                continue
            for j in range(max(0, int((by - reach) / h)), min(ny, int((by + reach) / h) + 1)):
                for k in range(max(0, int((bz + oz - reach) / h)), min(nz, int((bz + oz + reach) / h) + 1)):
                    dx = i * h - ox - bx + push[0, i, j, k]
                    dy = j * h - by + push[1, i, j, k]
                    dz = k * h - oz - bz + push[2, i, j, k]
                    d = r - math.sqrt(dx * dx + dy * dy + dz * dz)
                    if d > out[i, j, k]:
                        out[i, j, k] = d
    return out


@njit(parallel=True, fastmath=True)
def wear(inside, h, seed, depth, edge, wisp, floor):
    """Lobes at the surface, softer and more torn low down and on the lee side."""
    nx, ny, nz = inside.shape
    out = np.zeros_like(inside)
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                d = inside[i, j, k]
                if d < 0:
                    continue
                x, y, z = i * h, j * h, k * h
                if d < depth * 1.4:
                    q, amp, n = 7.5, 0.5, 0.0
                    for o in range(4):
                        n += amp * cells(x * q, y * q, z * q, seed + 7 * o)
                        q *= 2.03
                        amp *= 0.5
                    soft = value(x * 2.6, y * 2.6, z * 2.6, seed + 90)
                    d -= depth * (1 + wisp * (soft - 0.3)) * (0.78 - n)
                    d /= edge * (1 + 3 * wisp * soft)
                else:
                    d = 1.0
                if d <= 0:
                    continue
                low = (y - floor - 0.12 * value(x * 5, 0.0, z * 5, seed + 70)) / 0.24
                low = min(1.0, max(0.0, low))
                out[i, j, k] = min(1.0, d) * low * low * (3 - 2 * low)
    return out


def cumulus(seed, width=2.4, height=1.0, depth=1.0, heads=6, spread=0.0):
    """Balls on balls on balls, the way a cauliflower grows."""
    r = np.random.default_rng(seed)
    big = []
    for i in range(heads):
        x = ((i + .5) / heads - .5) * width * .78 + r.normal(0, width * .03)
        rise = max(.3, 1 - (abs(x) / (width * .56)) ** 1.7) * r.uniform(.62, 1.05)
        top, y = height * rise, height * .12
        while y < top:
            rad = height * r.uniform(.15, .24) * (1.1 - .35 * y / height)
            big.append((x + r.normal(0, rad * .5), min(y, top - rad * .8), r.normal(0, depth * .14), rad))
            big.append((x + r.normal(0, rad * .4), min(y, top - rad), depth * .16, rad * 1.1))
            y += rad * 1.05
    # Seen from above, a cloud is a field of heads, not a row of them.
    for _ in range(int(heads * 7 * spread)):
        a, out = r.random() * math.tau, math.sqrt(r.random())
        x, z = math.cos(a) * out * width * .44, math.sin(a) * out * depth * .4
        rad = height * r.uniform(.16, .3) * (1.15 - .5 * out)
        big.append((x, height * (.2 + .55 * (1 - out ** 2) * r.uniform(.5, 1)), z, rad))
    for _ in range(heads * 3):
        x = r.uniform(-.5, .5) * width * .95
        big.append((x, .12 + .06 * r.random(), r.normal(0, depth * .16), .17 * height * (1.35 - 1.3 * abs(x) / width)))
    balls = list(big)

    def grow(parents, count, lo, hi, out):
        kids = []
        for x, y, z, rad in parents:
            for _ in range(count):
                a, e = r.random() * math.tau, math.asin(r.uniform(-.25, 1))
                k = rad * r.uniform(lo, hi)
                at = rad * out
                kids.append((x + at * math.cos(a) * math.cos(e), y + at * math.sin(e), z + at * math.sin(a) * math.cos(e), k))
        return kids

    second = grow(big, 12, .34, .6, .85)
    third = grow([b for b in second if b[3] > .045], 6, .32, .55, .88)
    balls += second + third
    return np.array([b for b in balls if b[1] > .02], np.float64)


def cloud(seed, width, height, depth, heads, nx, size, spread=0.0, edge=.022, rough=.075, wisp=.45):
    h = size[0] / nx
    ny, nz = int(size[1] / h), int(size[2] / h)
    balls = cumulus(seed, width, height, depth, heads, spread)
    push = bend(nx, ny, nz, h, seed * 31)
    inside = fill(balls, push, nx, ny, nz, h, size[0] / 2, size[2] / 2)
    return wear(inside, h, seed * 17, rough, edge, wisp, .05)
