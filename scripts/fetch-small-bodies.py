"""Holt Bahnelemente von Asteroiden und Kuipergürtel-Objekten aus der JPL Small-Body
Database und schreibt sie kompakt nach public/data/small-bodies.bin.

Auswahl: Hauptgürtel (MBA bis H 14, innerer bis H 15, äußerer bis H 14),
Jupiter-Trojaner bis H 14 und alle Transneptunier mit a < 150 AE. Pluto und die
Körper, die einzeln dargestellt werden (Ceres, Vesta, Eris, Haumea, Makemake),
fehlen, damit sie nicht doppelt erscheinen.

Format, N Körper hintereinander je Abschnitt (little endian):
  float32 a[N]         große Halbachse in AE
  uint16  e[N]         Exzentrizität · 65535
  uint16  winkel[4N]   i, Ω, ω, M je Körper, Grad / 360 · 65536
  uint8   gruppe[N]    0 Hauptgürtel, 1 Jupiter-Trojaner, 2 Kuipergürtel
M gilt zur Epoche JD 2461200.5 (TDB). Die Länge der Datei ist 15 · N Bytes.

Aufruf: python3 -I scripts/fetch-small-bodies.py public/data/small-bodies.bin
"""
import json, math, struct, sys, urllib.parse, urllib.request

EPOCH = 2461200.5
GAUSS_K_DEG = math.degrees(0.01720209895)  # mittlere Bewegung bei a = 1 AE, Grad pro Tag
SKIP = {'1', '4', '134340', '136199', '136108', '136472'}
QUERIES = [
    ('MBA', 'H|LT|14', 0),
    ('IMB', 'H|LT|15', 0),
    ('OMB', 'H|LT|14', 0),
    ('TJN', 'H|LT|14', 1),
    ('TNO', 'a|LT|150', 2),
]

def query(cls, constraint):
    params = {
        'fields': 'pdes,a,e,i,om,w,ma,epoch',
        'sb-class': cls,
        'sb-cdata': json.dumps({'AND': [constraint]}),
        'full-prec': 1,
    }
    url = 'https://ssd-api.jpl.nasa.gov/sbdb_query.api?' + urllib.parse.urlencode(params)
    return json.load(urllib.request.urlopen(url, timeout=300))['data']

bodies = []
for cls, constraint, group in QUERIES:
    rows = query(cls, constraint)
    kept = 0
    for pdes, a, e, i, om, w, ma, epoch in rows:
        if pdes in SKIP or None in (a, e, i, om, w, ma, epoch):
            continue
        a, e = float(a), float(e)
        if not (0 < a and 0 <= e < 1):
            continue
        n = GAUSS_K_DEG / a ** 1.5
        m = (float(ma) + n * (EPOCH - float(epoch))) % 360
        bodies.append((a, e, float(i), float(om), float(w), m, group))
        kept += 1
    print(f'{cls}: {kept} von {len(rows)}')

u16 = lambda deg: round((deg % 360) / 360 * 65536) % 65536
n = len(bodies)
with open(sys.argv[1], 'wb') as f:
    f.write(struct.pack(f'<{n}f', *(b[0] for b in bodies)))
    f.write(struct.pack(f'<{n}H', *(min(65535, round(b[1] * 65535)) for b in bodies)))
    f.write(struct.pack(f'<{4 * n}H', *(u16(x) for b in bodies for x in b[2:6])))
    f.write(bytes(b[6] for b in bodies))
print(f'{n} Körper, {15 * n} Bytes')
