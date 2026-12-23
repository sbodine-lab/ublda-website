#!/usr/bin/env python3
"""Makes the small font files the site loads first, in public/fonts/latin.

They hold the letters English and most European names need. club.css loads the
full files only when a page shows a character outside RANGE. Run this again
after changing RANGE or a full font:

    pip install fonttools brotli && python3 scripts/subset-fonts.py
"""
from pathlib import Path

from fontTools.subset import Options, Subsetter, load_font, parse_unicodes, save_font

PUBLIC = Path(__file__).parent.parent / "public"
OUT = PUBLIC / "fonts/latin"
# The same list is a unicode-range in src/features/equator/club.css. The full files take the rest.
RANGE = (
    "U+20-7E, U+A0-FF, U+131, U+152-153, U+2010-2015, U+2018-201E, U+2020-2022, U+2026, U+2030, "
    "U+2032-2033, U+2039-203A, U+2044, U+2060, U+20AC, U+2122, U+2190-2193, U+2212, U+2215, U+FB01-FB02"
)
FONTS = {
    "ublda-serif.woff2": "fonts/tex-gyre-pagella/texgyrepagella-regular.woff2",
    "ublda-sans-regular.woff2": "consulting/dm-sans-regular.woff2",
    "ublda-sans-bold.woff2": "consulting/dm-sans-bold.woff2",
}

for name, source in FONTS.items():
    options = Options(flavor="woff2", layout_features=[*Options().layout_features, "tnum", "lnum", "pnum"], drop_tables=[*Options().drop_tables, "FFTM"])
    font = load_font(str(PUBLIC / source), options)
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=parse_unicodes(RANGE.replace("U+", "").replace(" ", "")))
    subsetter.subset(font)
    if name == "ublda-serif.woff2":
        # The font's license asks that a changed copy goes by another name.
        for record in font["name"].names:
            if record.nameID in (1, 3, 4, 6, 16):
                record.string = "UBLDASerif-Regular" if record.nameID == 6 else "UBLDA Serif"
        cff = font["CFF "].cff
        cff.fontNames = ["UBLDASerif-Regular"]
        cff.topDictIndex[0].FullName = cff.topDictIndex[0].FamilyName = "UBLDA Serif"
    save_font(font, str(OUT / name), options)
    print(name, (OUT / name).stat().st_size)
