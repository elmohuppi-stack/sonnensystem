"""Passt Kepler-Bahnen für Ceres, Vesta, Eris, Haumea und Makemake an JPL Horizons an.

Die oskulierenden Elemente aus der Small-Body Database taugen nur für ein paar
Jahrzehnte: Jupiter stört Ceres so stark, dass sie 1600 und 2400 um fast 40° daneben
läge. Das Skript holt deshalb Horizons-Vektoren alle fünf Jahre von 1600 bis 2400 und
sucht per Gauß-Newton die Elemente (a, e, i, Ω, ω, M, n), die über die ganze Spanne am
besten passen. Die Werte stehen in src/data/smallBodies.ts.

Aufruf: python3 -I scripts/fit-small-bodies.py
"""
import json, math, time, urllib.parse, urllib.request

EPOCH = 2461200.5
TARGETS = {'ceres': '1', 'vesta': '4', 'eris': '136199', 'haumea': '136108', 'makemake': '136472'}

def sbdb_elements(number):
    url = 'https://ssd-api.jpl.nasa.gov/sbdb.api?' + urllib.parse.urlencode({'sstr': number, 'full-prec': 1})
    orbit = json.load(urllib.request.urlopen(url, timeout=60))['orbit']
    return {e['name']: float(e['value']) for e in orbit['elements']}

def horizons(number):
    q = {'format': 'json', 'COMMAND': f"'{number};'", 'EPHEM_TYPE': 'VECTORS', 'CENTER': "'500@10'",
         'REF_PLANE': 'ECLIPTIC', 'REF_SYSTEM': 'ICRF', 'OUT_UNITS': 'AU-D', 'VEC_TABLE': '1',
         'TIME_TYPE': 'UT', 'CSV_FORMAT': 'YES', 'START_TIME': "'1600-01-01'",
         'STOP_TIME': "'2400-12-31'", 'STEP_SIZE': "'1826 d'"}
    res = json.load(urllib.request.urlopen('https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q), timeout=120))['result']
    rows = []
    for line in res.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
        p = [s.strip() for s in line.split(',')]
        rows.append((float(p[0]), float(p[2]), float(p[3]), float(p[4])))
    return rows
def pos(p, jd):
    a, e, i, om, w, M0, n = p
    M = M0 + n * (jd - EPOCH)
    E = M if e < 0.8 else math.pi
    for _ in range(60):
        d = (E - e*math.sin(E) - M) / (1 - e*math.cos(E)); E -= d
        if abs(d) < 1e-14: break
    xp = a*(math.cos(E)-e); yp = a*math.sqrt(1-e*e)*math.sin(E)
    cw, sw, co, so, ci, si = math.cos(w), math.sin(w), math.cos(om), math.sin(om), math.cos(i), math.sin(i)
    return ((co*cw - so*sw*ci)*xp + (-co*sw - so*cw*ci)*yp,
            (so*cw + co*sw*ci)*xp + (-so*sw + co*cw*ci)*yp,
            (sw*si)*xp + (cw*si)*yp)
def residuals(p, rows):
    r = []
    for jd, x, y, z in rows:
        q = pos(p, jd); r += [q[0]-x, q[1]-y, q[2]-z]
    return r
def solve(A, b):
    n = len(b); M = [row[:] + [b[k]] for k, row in enumerate(A)]
    for c in range(n):
        piv = max(range(c, n), key=lambda r: abs(M[r][c])); M[c], M[piv] = M[piv], M[c]
        for r in range(n):
            if r != c:
                f = M[r][c] / M[c][c]
                for k in range(c, n+1): M[r][k] -= f * M[c][k]
    return [M[k][n] / M[k][k] for k in range(n)]
def fit(p, rows):
    lam = 1e-3
    cost = sum(v*v for v in residuals(p, rows))
    for it in range(60):
        r0 = residuals(p, rows); J = []
        for k in range(7):
            h = 1e-7 * max(abs(p[k]), 1e-3) if k != 6 else 1e-10
            q = p[:]; q[k] += h
            J.append([(a - b) / h for a, b in zip(residuals(q, rows), r0)])
        A = [[sum(J[i][m]*J[j][m] for m in range(len(r0))) for j in range(7)] for i in range(7)]
        g = [-sum(J[i][m]*r0[m] for m in range(len(r0))) for i in range(7)]
        while True:
            Ad = [row[:] for row in A]
            for k in range(7): Ad[k][k] *= (1 + lam)
            dp = solve(Ad, g); q = [a + b for a, b in zip(p, dp)]
            c = sum(v*v for v in residuals(q, rows))
            if c < cost: p, cost, lam = q, c, lam / 3; break
            lam *= 5
            if lam > 1e8: return p
    return p

for name, number in TARGETS.items():
    el = sbdb_elements(number)
    p = [el['a'], el['e'], math.radians(el['i']), math.radians(el['om']), math.radians(el['w']),
         math.radians(el['ma']), math.radians(el['n'])]
    p = fit(p, horizons(number))
    print(name, {'a': p[0], 'e': p[1], 'i': math.degrees(p[2]), 'om': math.degrees(p[3]) % 360,
                 'w': math.degrees(p[4]) % 360, 'ma': math.degrees(p[5]) % 360, 'n': math.degrees(p[6])})
    time.sleep(0.5)
