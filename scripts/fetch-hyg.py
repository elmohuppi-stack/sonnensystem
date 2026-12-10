#!/usr/bin/env python3
"""Sterne im Umkreis von 50 Lichtjahren aus dem HYG-Katalog holen.

Schreibt src/data/nearStars.ts: Position in Lichtjahren (Ekliptik J2000, wie der Rest
der App), absolute Helligkeit und Farbindex B-V; für die Sterne mit eigenem Infofeld
dazu Spektraltyp und Leuchtkraft.

Quelle: HYG-Datenbank v4.1, https://github.com/astronexus/HYG-Database, CC BY-SA 4.0.
Die erzeugte Liste steht deshalb ebenfalls unter CC BY-SA 4.0.

Aufruf: python3 scripts/fetch-hyg.py [hygdata_v41.csv]
Ohne Pfad lädt das Skript die Datei (34 MB) in ein temporäres Verzeichnis.
Danach: npx biome format --write src/data/nearStars.ts
"""

import csv
import math
import sys
import tempfile
import urllib.request
from pathlib import Path

URL = "https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv"
OUT = Path(__file__).resolve().parent.parent / "src" / "data" / "nearStars.ts"

LY_PER_PC = 3.261563777
MAX_LY = 50
# Schiefe der Ekliptik J2000 (IAU 2006), wie in astronomy-engine
OBLIQUITY = math.radians(23.4392794)

# Sterne mit eigenem Infofeld: Schlüssel der App → (Spalte, Wert) im Katalog
CURATED = {
    "proxima": ("proper", "Proxima Centauri"),
    "alpha-cen-a": ("proper", "Rigil Kentaurus"),
    "alpha-cen-b": ("proper", "Toliman"),
    "barnard": ("proper", "Barnard's Star"),
    "wolf-359": ("proper", "Wolf 359"),
    "sirius": ("proper", "Sirius"),
    "epsilon-eridani": ("proper", "Ran"),
    "procyon": ("proper", "Procyon"),
    "tau-ceti": ("hip", "8102"),
    "61-cygni": ("hip", "104214"),
    "van-maanen": ("proper", "Van Maanen's Star"),
    "altair": ("proper", "Altair"),
    "vega": ("proper", "Vega"),
    "fomalhaut": ("proper", "Fomalhaut"),
    "pollux": ("proper", "Pollux"),
    "arcturus": ("proper", "Arcturus"),
    "capella": ("proper", "Capella"),
}

# Farbindex nach Spektralklasse, wo der Katalog keinen hat (meist schwache Rote Zwerge)
CI_BY_CLASS = {"O": -0.3, "B": -0.15, "A": 0.05, "F": 0.45, "G": 0.68, "K": 1.05, "M": 1.5}
CI_DEFAULT = 1.5


def spectral_class(spect: str) -> str:
    for ch in spect.strip().lstrip("sdD"):
        if ch in CI_BY_CLASS:
            return ch
    return ""


def color_index(row) -> float:
    if row["ci"]:
        return float(row["ci"])
    return CI_BY_CLASS.get(spectral_class(row["spect"]), CI_DEFAULT)


def ecliptic_ly(row):
    """Äquatorial (x zum Frühlingspunkt, z zum Himmelsnordpol) in Parsec → Ekliptik in Lj."""
    x, y, z = (float(row[k]) * LY_PER_PC for k in ("x", "y", "z"))
    c, s = math.cos(OBLIQUITY), math.sin(OBLIQUITY)
    return x, c * y + s * z, -s * y + c * z


def main():
    if len(sys.argv) > 1:
        path = Path(sys.argv[1])
    else:
        path = Path(tempfile.mkdtemp()) / "hygdata_v41.csv"
        print(f"Lade {URL} …")
        urllib.request.urlretrieve(URL, path)

    # Entfernung aus den Koordinaten, nicht aus der Spalte dist: Bei einigen Gliese-Sternen
    # weichen beide um bis zu 0,04 Lj voneinander ab, und Ort und Entfernung sollen passen
    with path.open(newline="") as f:
        rows = []
        for r in csv.DictReader(f):
            if r["id"] == "0" or float(r["dist"]) >= 100_000:
                continue
            r["ly"] = math.dist((0, 0, 0), ecliptic_ly(r))
            if 0 < r["ly"] <= MAX_LY:
                rows.append(r)
    rows.sort(key=lambda r: r["ly"])

    named = {}
    for key, (column, value) in CURATED.items():
        hits = [i for i, r in enumerate(rows) if r[column] == value]
        if len(hits) != 1:
            sys.exit(f"{key}: {len(hits)} Treffer für {column}={value}")
        named[key] = hits[0]

    lines = [
        "/**",
        f" * {len(rows)} Sterne im Umkreis von {MAX_LY} Lichtjahren, nach Entfernung sortiert.",
        " * Erzeugt von scripts/fetch-hyg.py, nicht von Hand ändern.",
        " *",
        " * Quelle: HYG-Datenbank v4.1 (astronexus), CC BY-SA 4.0,",
        " * https://github.com/astronexus/HYG-Database. Diese Liste ist daraus abgeleitet und",
        " * steht ebenfalls unter CC BY-SA 4.0.",
        " */",
        "",
        f"export const NEAR_STARS_MAX_LY = {MAX_LY};",
        "",
        "/**",
        " * Je Stern: x, y, z in Lichtjahren (Ekliptik J2000, Sonne im Nullpunkt), absolute",
        " * visuelle Helligkeit und Farbindex B-V (wo er fehlt, nach der Spektralklasse).",
        " */",
        "export const NEAR_STARS: readonly (readonly [number, number, number, number, number])[] = [",
    ]
    for r in rows:
        x, y, z = ecliptic_ly(r)
        lines.append(
            f"  [{x:.3f}, {y:.3f}, {z:.3f}, {float(r['absmag']):.2f}, {color_index(r):.2f}],"
        )
    lines += [
        "];",
        "",
        "/** Sterne mit eigenem Infofeld: Index in NEAR_STARS, Spektraltyp, Leuchtkraft (Sonne = 1). */",
        "export const CATALOG_ENTRIES = {",
    ]
    for key, i in named.items():
        r = rows[i]
        lum = float(r["lum"])
        lines.append(
            f"  '{key}': {{ index: {i}, spect: '{r['spect'].strip()}', luminosity: {lum:.4g} }},"
        )
    lines += ["} as const;", ""]
    OUT.write_text("\n".join(lines))
    print(f"{len(rows)} Sterne, {len(named)} mit Infofeld → {OUT}")


if __name__ == "__main__":
    main()
