#!/usr/bin/env python3
"""Generate 512x512 LUT assets (8x8 grid of 64px slices) for the filter engine.

Each LUT is built from a mathematical color-grading function — same spirit as
the live-preview matrix but with finer tone curves + saturation + tint.
Also exports 17-size .cube files for FFmpeg lut3d (video filters).
"""
import os
from PIL import Image

SIZE = 64
GRID = 8
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "luts")


def clamp(x):
    return max(0.0, min(1.0, x))


def lum(r, g, b):
    return 0.299 * r + 0.587 * g + 0.114 * b


def saturate(c, s):
    l = lum(*c)
    return tuple(clamp(l + (v - l) * s) for v in c)


def tint(c, gains, lifts=(0, 0, 0)):
    return tuple(clamp(v * g + lift) for v, g, lift in zip(c, gains, lifts))


def gamma(c, g):
    return tuple(clamp(v ** g) for v in c)


def contrast(c, k, pivot=0.5):
    return tuple(clamp((v - pivot) * k + pivot) for v in c)


def warm(c):
    c = tint(c, (1.10, 1.02, 0.90), (0.04, 0.01, 0.0))
    return saturate(gamma(c, 0.97), 1.08)


def cool(c):
    c = tint(c, (0.92, 1.0, 1.12), (0.0, 0.01, 0.04))
    return saturate(c, 1.05)


def vintage(c):
    c = tint(c, (1.05, 0.97, 0.82), (0.07, 0.04, 0.02))
    c = contrast(c, 0.88)
    return saturate(c, 0.8)


def noir(c):
    l = lum(*c)
    l = clamp((l - 0.5) * 1.25 + 0.46)
    return (l, l, l)


def vivid(c):
    return contrast(saturate(c, 1.4), 1.1)


def blush(c):
    c = tint(c, (1.08, 0.98, 1.02), (0.05, 0.01, 0.04))
    return saturate(gamma(c, 0.95), 1.02)


def aqua(c):
    c = tint(c, (0.88, 1.05, 1.10), (0.0, 0.02, 0.04))
    return saturate(c, 1.1)


def golden(c):
    c = tint(c, (1.15, 1.04, 0.80), (0.06, 0.03, 0.0))
    return saturate(gamma(c, 0.96), 1.12)


def dream(c):
    c = tint(c, (1.02, 1.0, 1.06), (0.08, 0.06, 0.09))
    c = contrast(c, 0.9)
    return saturate(c, 0.95)


FILTERS = {
    "warm": warm, "cool": cool, "vintage": vintage, "noir": noir,
    "vivid": vivid, "blush": blush, "aqua": aqua, "golden": golden,
    "dream": dream,
}


def build(fn):
    img = Image.new("RGB", (SIZE * GRID, SIZE * GRID))
    px = img.load()
    for b in range(SIZE):
        bx, by = (b % GRID) * SIZE, (b // GRID) * SIZE
        for g in range(SIZE):
            for r in range(SIZE):
                c = fn((r / 63.0, g / 63.0, b / 63.0))
                px[bx + r, by + g] = tuple(int(round(v * 255)) for v in c)
    return img


def write_cube(name, fn, size=17):
    """.cube file for FFmpeg lut3d (applying the filter to video)."""
    path = os.path.join(OUT, f"{name}.cube")
    with open(path, "w") as f:
        f.write(f'TITLE "CamCat {name}"\n')
        f.write(f"LUT_3D_SIZE {size}\n\n")
        for b in range(size):
            for g in range(size):
                for r in range(size):
                    c = fn((r / (size - 1), g / (size - 1), b / (size - 1)))
                    f.write(" ".join(f"{v:.6f}" for v in c) + "\n")
    print("CUBE:", name)


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, fn in FILTERS.items():
        build(fn).save(os.path.join(OUT, f"{name}.png"), optimize=True)
        print("LUT:", name)
        write_cube(name, fn)
    build(lambda c: c).save(os.path.join(OUT, "identity.png"), optimize=True)
    print("LUT: identity")


if __name__ == "__main__":
    main()
