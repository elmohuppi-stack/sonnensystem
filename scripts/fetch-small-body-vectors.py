"""Holt Referenzvektoren von Ceres, Vesta, Eris, Haumea und Makemake aus JPL Horizons:
zehn Daten von 1600 bis 2400, für die Tests in src/sim/ephemeris.test.ts.

Aufruf: python3 -I scripts/fetch-small-body-vectors.py src/sim/fixtures/horizons-small.json
"""
import json, urllib.parse, urllib.request, sys, time
targets = {'ceres': '1;', 'vesta': '4;', 'eris': '136199;', 'haumea': '136108;', 'makemake': '136472;'}
# 1600, 1800, 1900, 1950, 2000, 2026-12-10, 2050, 2100, 2200, 2400 (jeweils 1. Januar, 0 Uhr UT)
jds = [2305447.5, 2378496.5, 2415020.5, 2433282.5, 2451544.5, 2461384.5, 2469807.5, 2488069.5, 2524593.5, 2597641.5]
out = {'source': 'NASA/JPL Horizons API, heliozentrische Vektoren (CENTER 500@10), Ekliptik J2000, AU, TIME_TYPE=UT', 'retrieved': '2026-12-10', 'vectors': {}}
for name, cmd in targets.items():
    q = {'format': 'json', 'COMMAND': f"'{cmd}'", 'EPHEM_TYPE': 'VECTORS', 'CENTER': "'500@10'", 'REF_PLANE': 'ECLIPTIC', 'REF_SYSTEM': 'ICRF', 'OUT_UNITS': 'AU-D', 'VEC_TABLE': '1', 'TIME_TYPE': 'UT', 'CSV_FORMAT': 'YES', 'TLIST': "'" + ' '.join(str(j) for j in jds) + "'"}
    res = json.load(urllib.request.urlopen('https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q), timeout=90))['result']
    if '$$SOE' not in res:
        print(name, res[:1500]); continue
    rows = []
    for line in res.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
        p = [s.strip() for s in line.split(',')]
        rows.append({'jd': float(p[0]), 'x': float(p[2]), 'y': float(p[3]), 'z': float(p[4])})
    out['vectors'][name] = rows
    print(name, len(rows))
    time.sleep(0.5)
json.dump(out, open(sys.argv[1], 'w'), indent=1)
