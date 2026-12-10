#!/usr/bin/env python3
"""Die Galaxien der Lokalen Gruppe aus dem Katalog von McConnachie holen.

Schreibt src/data/localGroup.ts: Ort in kpc (Ekliptik J2000, von der Sonne aus, wie der
Rest der App), absolute Helligkeit, Halblichtradius, Elliptizität und die Richtung der
großen Achse am Himmel.

Quelle: A. W. McConnachie, „The Observed Properties of Dwarf Galaxies in and around the
Local Group“, AJ 144, 4 (2012), fortgeführt bis Januar 2021:
https://www.cadc-ccda.hia-iha.nrc-cnrc.gc.ca/en/community/nearby/

Die Andromeda-Galaxie selbst fehlt in der Tabelle; ihre Werte stehen unten von Hand,
nach McConnachie 2012 (Ort, Entfernung) und der üblichen Neigung der Scheibe.

Aufruf: python3 scripts/fetch-local-group.py [NearbyGalaxies_Jan2021_PUBLIC.fits]
Ohne Pfad lädt das Skript die Datei (60 kB) in ein temporäres Verzeichnis.
Danach: npx biome format --write src/data/localGroup.ts
"""

import math
import struct
import sys
import tempfile
import urllib.request
from pathlib import Path

URL = (
    "https://www.cadc-ccda.hia-iha.nrc-cnrc.gc.ca/files/vault/PANDAS/NearbyGals/"
    "NearbyGalaxies_Jan2021_PUBLIC.fits"
)
OUT = Path(__file__).resolve().parent.parent / "src" / "data" / "localGroup.ts"

# Bis zu dieser Entfernung von der Sonne, in kpc: die Lokale Gruppe mit ihren Rändern
MAX_KPC = 1500
# Schiefe der Ekliptik J2000 (IAU 2006), wie in astronomy-engine
OBLIQUITY = math.radians(23.4392794)
FILL = 999.0

# Galaxien mit eigenem Infofeld: Name im Katalog → Schlüssel der App
CURATED = {
    "Triangulum": "triangulum",
    "LMC": "lmc",
    "SMC": "smc",
    "SagittariusdSph": "sagittarius-dwarf",
    "M32": "m32",
    "NGC205": "m110",
    "NGC6822": "barnard-galaxy",
    "Leo1": "leo-i",
    "Fornax": "fornax",
    "Sculptor": "sculptor",
}

# Absolute Helligkeit aus Tabelle 3 von McConnachie 2012 für die großen Galaxien: Die
# Rötung E(B-V) im Katalog misst dort auch ihren eigenen Staub und wäre zu groß.
MV_TABLE3 = {"Triangulum": -18.8, "LMC": -18.1, "SMC": -16.8}

# Andromeda, von Hand: Ort und Entfernungsmodul aus McConnachie 2012 (Tabellen 1 und 2),
# V = 3,44 mit der Vordergrund-Rötung E(B-V) = 0,062
ANDROMEDA = {
    "GalaxyName": "Andromeda",
    "RA": "0:42:44.3",
    "Dec": "41:16:9.0",
    "dmod": 24.47,
    "Vmag": 3.44,
    "EB-V": 0.062,
    "PA": 38.0,
    "e=1-b/a": FILL,
    "rh": FILL,
}


def read_fits_table(data: bytes) -> list[dict]:
    """Liest die erste Binärtabelle einer FITS-Datei; Spalten vom Typ A, E und I."""

    def header(offset: int):
        cards = {}
        while True:
            block = data[offset : offset + 2880]
            offset += 2880
            for i in range(36):
                card = block[i * 80 : (i + 1) * 80].decode("ascii")
                if card.startswith("END"):
                    return cards, offset
                if card[8:10] != "= ":
                    continue
                key, rest = card[:8].strip(), card[10:].strip()
                if rest.startswith("'"):
                    cards[key] = rest[1 : rest.index("'", 1)].strip()
                else:
                    cards[key] = rest.split("/")[0].strip()

    _, offset = header(0)
    h, offset = header(offset)
    width, rows = int(h["NAXIS1"]), int(h["NAXIS2"])
    fields = []
    for i in range(1, int(h["TFIELDS"]) + 1):
        form, name = h[f"TFORM{i}"], h[f"TTYPE{i}"]
        if form.endswith("A"):
            fields.append((name, "A", int(form[:-1])))
        elif form == "E":
            fields.append((name, "E", 4))
        elif form == "I":
            fields.append((name, "I", 2))
        else:
            raise SystemExit(f"Unbekanntes Spaltenformat {form}")
    table = []
    for r in range(rows):
        record = data[offset + r * width : offset + (r + 1) * width]
        pos, row = 0, {}
        for name, kind, size in fields:
            raw = record[pos : pos + size]
            pos += size
            if kind == "A":
                row[name] = raw.decode("ascii").strip()
            else:
                row[name] = struct.unpack(">f" if kind == "E" else ">h", raw)[0]
        table.append(row)
    return table


def sexagesimal(text: str) -> float:
    """„h:m:s“ oder „d:m:s“ als Zahl; das Vorzeichen gilt für alles, auch bei „-0:32“."""
    sign = -1 if text.strip().startswith("-") else 1
    a, b, c = (abs(float(x)) for x in text.split(":"))
    return sign * (a + b / 60 + c / 3600)


def to_ecliptic(v):
    x, y, z = v
    c, s = math.cos(OBLIQUITY), math.sin(OBLIQUITY)
    return (x, c * y + s * z, -s * y + c * z)


def convert(row: dict) -> dict:
    ra = math.radians(sexagesimal(row["RA"]) * 15)
    dec = math.radians(sexagesimal(row["Dec"]))
    kpc = 10 ** (row["dmod"] / 5 + 1) / 1000
    direction = (math.cos(dec) * math.cos(ra), math.cos(dec) * math.sin(ra), math.sin(dec))
    # Große Achse am Himmel: Positionswinkel von Norden über Osten
    east = (-math.sin(ra), math.cos(ra), 0.0)
    north = (-math.sin(dec) * math.cos(ra), -math.sin(dec) * math.sin(ra), math.cos(dec))
    pa = math.radians(row["PA"] if row["PA"] != FILL else 0.0)
    major = tuple(math.sin(pa) * e + math.cos(pa) * n for e, n in zip(east, north))
    name = row["GalaxyName"]
    mv = MV_TABLE3.get(name, row["Vmag"] - row["dmod"] - 3.1 * row["EB-V"])
    rh_kpc = kpc * math.radians(row["rh"] / 60) if row["rh"] != FILL else 0.0
    ellipticity = row["e=1-b/a"] if row["e=1-b/a"] != FILL else 0.0
    return {
        "name": name,
        "id": "andromeda" if name == "Andromeda" else CURATED.get(name),
        "pos": tuple(kpc * x for x in to_ecliptic(direction)),
        "kpc": kpc,
        "mv": mv,
        "rh": rh_kpc,
        "e": ellipticity,
        "major": to_ecliptic(major),
    }


def main():
    if len(sys.argv) > 1:
        data = Path(sys.argv[1]).read_bytes()
    else:
        print(f"Lade {URL} …")
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "nearby.fits"
            urllib.request.urlretrieve(URL, path)
            data = path.read_bytes()

    rows = []
    for row in read_fits_table(data) + [ANDROMEDA]:
        name = row["GalaxyName"]
        # „*“ markiert Kandidaten, die noch nicht sicher als Galaxie gelten
        if name.startswith("*") or row["Vmag"] == FILL:
            continue
        galaxy = convert(row)
        if galaxy["kpc"] <= MAX_KPC:
            rows.append(galaxy)
    rows.sort(key=lambda g: g["kpc"])
    missing = set(CURATED.values()) - {g["id"] for g in rows}
    if missing:
        raise SystemExit(f"Fehlt im Katalog: {missing}")

    def num(x: float, digits: int) -> str:
        text = f"{x:.{digits}f}".rstrip("0").rstrip(".")
        return "0" if text in ("-0", "") else text

    lines = [
        "/**",
        " * Galaxien der Lokalen Gruppe bis 1.500 kpc von der Sonne. Erzeugt von",
        " * scripts/fetch-local-group.py aus dem Katalog von McConnachie (AJ 144, 4, 2012;",
        " * Stand Januar 2021). Nicht von Hand bearbeiten.",
        " *",
        " * Je Galaxie: Name im Katalog, Schlüssel der App (oder null), Ort in kpc (Ekliptik",
        " * J2000, von der Sonne aus), absolute Helligkeit M_V, Halblichtradius in kpc (0:",
        " * unbekannt), Elliptizität 1 − b/a und die große Achse am Himmel als Einheitsvektor.",
        " */",
        "",
        "export type LocalGalaxyRow = readonly [",
        "  name: string,",
        "  id: string | null,",
        "  x: number,",
        "  y: number,",
        "  z: number,",
        "  absMag: number,",
        "  halfLightKpc: number,",
        "  ellipticity: number,",
        "  ax: number,",
        "  ay: number,",
        "  az: number,",
        "];",
        "",
        f"export const LOCAL_GROUP_MAX_KPC = {MAX_KPC};",
        "",
        "export const LOCAL_GROUP: readonly LocalGalaxyRow[] = [",
    ]
    for g in rows:
        gid = f"'{g['id']}'" if g["id"] else "null"
        x, y, z = (num(v, 2) for v in g["pos"])
        ax, ay, az = (num(v, 4) for v in g["major"])
        lines.append(
            f"  ['{g['name']}', {gid}, {x}, {y}, {z}, {num(g['mv'], 2)}, "
            f"{num(g['rh'], 4)}, {num(g['e'], 2)}, {ax}, {ay}, {az}],"
        )
    lines += ["];", ""]
    OUT.write_text("\n".join(lines), encoding="utf-8")
    named = sum(1 for g in rows if g["id"])
    print(f"{len(rows)} Galaxien, {named} mit Infofeld → {OUT}")


if __name__ == "__main__":
    main()
