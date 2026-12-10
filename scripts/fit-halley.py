"""Bahn von Komet Halley (1P) aus JPL Horizons, 1600 bis 2400.

Eine einzige Ellipse trägt bei Halley nicht über Jahrhunderte: Jupiter und Saturn
ändern die Umlaufzeit von Umlauf zu Umlauf um bis zu fünf Jahre. Das Skript holt
deshalb Horizons-Vektoren alle fünf Tage, teilt sie an den Aphelien in Umläufe und
passt für jeden Umlauf per Gauß-Newton eine eigene Ellipse an (a, e, i, Ω, ω, M, n).
Gewichtet wird mit 1/r, also nach dem Winkel von der Sonne aus: Im Perihel, wo der
Schweif zu sehen ist, ist die Bahn so am genauesten.

An den Grenzen (im Aphel, 35 AE draußen) springt die Position um bis zu 0,5 AE;
src/sim/kepler.ts blendet deshalb über BLEND_DAYS zwischen den Ellipsen über. Das
Skript prüft den Fehler mit dieser Überblendung.

Aufruf: python3 -I scripts/fit-halley.py src/data/halleyOrbit.ts src/sim/fixtures/horizons-halley.json
"""
import json, math, sys, urllib.parse, urllib.request

RECORD = '90000030'  # Lösung JPL#75 von 2025, Beobachtungen 1835 bis 1994
JD_J2000 = 2451545.0
BLEND_DAYS = 1826.0  # wie in src/data/halleyOrbit.ts


def horizons(extra):
    q = {'format': 'json', 'COMMAND': f"'{RECORD};'", 'CENTER': "'500@10'", 'REF_PLANE': 'ECLIPTIC',
         'REF_SYSTEM': 'ICRF', 'OUT_UNITS': 'AU-D', 'CSV_FORMAT': 'YES'}
    q.update(extra)
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q)
    res = json.load(urllib.request.urlopen(url, timeout=300))['result']
    head, body = res.split('$$SOE')
    return head, body.split('$$EOE')[0].strip().splitlines()


def vectors(extra):
    _, lines = horizons({'EPHEM_TYPE': 'VECTORS', 'VEC_TABLE': '1', 'TIME_TYPE': 'UT', **extra})
    rows = []
    for line in lines:
        p = [s.strip() for s in line.split(',')]
        rows.append((float(p[0]), float(p[2]), float(p[3]), float(p[4])))
    return rows


def pos(p, epoch, jd):
    a, e, i, om, w, m0, n = p
    m = m0 + n * (jd - epoch)
    m -= 2 * math.pi * math.floor(m / (2 * math.pi))
    big = m if e < 0.8 else math.pi
    for _ in range(60):
        d = (big - e * math.sin(big) - m) / (1 - e * math.cos(big))
        big -= d
        if abs(d) < 1e-14:
            break
    xp = a * (math.cos(big) - e)
    yp = a * math.sqrt(1 - e * e) * math.sin(big)
    cw, sw, co, so, ci, si = math.cos(w), math.sin(w), math.cos(om), math.sin(om), math.cos(i), math.sin(i)
    return ((co * cw - so * sw * ci) * xp + (-co * sw - so * cw * ci) * yp,
            (so * cw + co * sw * ci) * xp + (-so * sw + co * cw * ci) * yp,
            sw * si * xp + cw * si * yp)


def residuals(p, epoch, rows):
    out = []
    for jd, x, y, z in rows:
        q = pos(p, epoch, jd)
        r = math.sqrt(x * x + y * y + z * z)
        out += [(q[0] - x) / r, (q[1] - y) / r, (q[2] - z) / r]
    return out


def solve(a, b):
    n = len(b)
    m = [row[:] + [b[k]] for k, row in enumerate(a)]
    for c in range(n):
        piv = max(range(c, n), key=lambda r: abs(m[r][c]))
        m[c], m[piv] = m[piv], m[c]
        for r in range(n):
            if r != c:
                f = m[r][c] / m[c][c]
                for k in range(c, n + 1):
                    m[r][k] -= f * m[c][k]
    return [m[k][n] / m[k][k] for k in range(n)]


def fit(p, epoch, rows):
    lam = 1e-3
    cost = sum(v * v for v in residuals(p, epoch, rows))
    for _ in range(40):
        r0 = residuals(p, epoch, rows)
        jac = []
        for k in range(7):
            h = 1e-7 * max(abs(p[k]), 1e-3) if k != 6 else 1e-11
            q = p[:]
            q[k] += h
            jac.append([(a - b) / h for a, b in zip(residuals(q, epoch, rows), r0)])
        a = [[sum(jac[i][m] * jac[j][m] for m in range(len(r0))) for j in range(7)] for i in range(7)]
        g = [-sum(jac[i][m] * r0[m] for m in range(len(r0))) for i in range(7)]
        improved = False
        while lam < 1e8:
            ad = [row[:] for row in a]
            for k in range(7):
                ad[k][k] *= 1 + lam
            q = [x + d for x, d in zip(p, solve(ad, g))]
            c = sum(v * v for v in residuals(q, epoch, rows))
            if c < cost:
                converged = cost - c < 1e-12 * cost
                p, cost, lam, improved = q, c, lam / 3, True
                break
            lam *= 5
        if not improved or converged:
            break
    return p


def smoothstep(e0, e1, x):
    t = min(max((x - e0) / (e1 - e0), 0), 1)
    return t * t * (3 - 2 * t)


def model(segments, jd):
    """Wie segmentedPosition in src/sim/kepler.ts."""
    k = next((k for k, s in enumerate(segments) if jd < s['until']), len(segments) - 1)
    p = segments[k]['pos'](jd)
    for j in (k - 1, k):
        if 0 <= j < len(segments) - 1:
            b = segments[j]['until']
            if abs(jd - b) < BLEND_DAYS:
                w = smoothstep(b - BLEND_DAYS, b + BLEND_DAYS, jd)
                a, c = segments[j]['pos'](jd), segments[j + 1]['pos'](jd)
                return tuple(x + (y - x) * w for x, y in zip(a, c))
    return p


rows = vectors({'START_TIME': "'1600-01-01'", 'STOP_TIME': "'2400-12-31'", 'STEP_SIZE': "'5 d'"})
r = [math.sqrt(x * x + y * y + z * z) for _, x, y, z in rows]
perihelia = [rows[k][0] for k in range(1, len(r) - 1) if r[k] < r[k - 1] and r[k] <= r[k + 1]]
aphelia = [rows[k][0] for k in range(1, len(r) - 1) if r[k] > r[k - 1] and r[k] >= r[k + 1]]

# Oskulierende Elemente im Perihel als Startwerte (Horizons gibt sie nur in TDB aus)
head, lines = horizons({'EPHEM_TYPE': 'ELEMENTS', 'TIME_TYPE': 'TDB',
                        'TLIST': "'" + ' '.join(str(j) for j in perihelia) + "'"})
names = [h.strip() for h in head.strip().splitlines()[-2].split(',')]
osc = [dict(zip(names, [s.strip() for s in line.split(',')])) for line in lines]

bounds = [rows[0][0]] + aphelia + [rows[-1][0] + 1]
segments = []
for k, el in enumerate(osc):
    lo, hi = bounds[k], bounds[k + 1]
    tp = float(el['Tp'])
    window = [row for row in rows if lo - 2 * BLEND_DAYS <= row[0] <= hi + 2 * BLEND_DAYS]
    # Dicht um das Perihel, sonst jeder sechste Punkt
    sample = [row for i, row in enumerate(window) if abs(row[0] - tp) < 900 or i % 6 == 0]
    epoch = math.floor(tp) + 0.5
    rad = math.radians
    n = rad(float(el['N']))
    p = [float(el['A']), float(el['EC']), rad(float(el['IN'])), rad(float(el['OM'])),
         rad(float(el['W'])), n * (epoch - tp), n]
    p = fit(p, epoch, sample)
    segments.append({'until': hi, 'tp': tp, 'epoch': epoch, 'p': p,
                     'pos': (lambda p, epoch: lambda jd: pos(p, epoch, jd))(p, epoch)})

# Fehler des Modells mit Überblendung, gegen alle Vektoren
worst_deg = worst_r = 0
for jd, x, y, z in rows:
    q = model(segments, jd)
    rr = math.sqrt(x * x + y * y + z * z)
    rq = math.sqrt(sum(v * v for v in q))
    cos = (q[0] * x + q[1] * y + q[2] * z) / (rr * rq)
    worst_deg = max(worst_deg, math.degrees(math.acos(min(1, cos))))
    worst_r = max(worst_r, abs(rq - rr) / rr)
print(f'{len(segments)} Umläufe, Fehler höchstens {worst_deg:.3f}° und {worst_r * 100:.2f} % im Abstand')

ts = ['/**',
      ' * Bahn von Komet Halley, je Umlauf eine Ellipse, angepasst an JPL Horizons von 1600',
      ' * bis 2400 (scripts/fit-halley.py, Lösung JPL#75). Erzeugt, nicht von Hand ändern.',
      f' * Fehler gegen Horizons: höchstens {worst_deg:.2f}° von der Sonne aus gesehen und'.replace('.', ','),
      f' * {worst_r * 100:.1f} % im Abstand.'.replace('.', ',', 1),
      ' */',
      "import type { OrbitSegment } from '../sim/kepler';",
      '',
      '/** Überblendung zwischen zwei Umläufen, je Seite, in Tagen. */',
      f'export const HALLEY_BLEND_DAYS = {BLEND_DAYS};',
      '',
      '/** Periheldurchgänge in Tagen seit J2000 (TDB). */',
      'export const HALLEY_PERIHELIA: readonly number[] = [',
      *[f"  {s['tp'] - JD_J2000:.4f}," for s in segments],
      '];',
      '',
      'export const HALLEY_SEGMENTS: readonly OrbitSegment[] = ['
      ]
for k, s in enumerate(segments):
    a, e, i, om, w, m0, n = s['p']
    until = 'Number.POSITIVE_INFINITY' if k == len(segments) - 1 else f"{s['until'] - JD_J2000:.1f}"
    ts += ['  {',
           f'    until: {until},',
           '    elements: {',
           f'      a: {a!r},',
           f'      e: {e!r},',
           f'      i: {math.degrees(i)!r},',
           f'      om: {math.degrees(om) % 360!r},',
           f'      w: {math.degrees(w) % 360!r},',
           f'      ma: {math.degrees(m0) % 360!r},',
           f'      n: {math.degrees(n)!r},',
           f"      epochJd: {s['epoch']},",
           '    },',
           '  },']
ts += ['];', '']
open(sys.argv[1], 'w').write('\n'.join(ts))

# Testwerte: alle Perihelien, Mitte zwischen zwei Perihelien, und die Grenzen ±1 Jahr
test_jds = sorted({round(s['tp']) + 0.5 for s in segments}
                  | {2305447.5, 2415020.5, 2451544.5, 2461384.5, 2597641.5}
                  | {round(b) + 0.5 + d for b in aphelia[:3] for d in (-365, 0, 365)})
ref = vectors({'TLIST': "'" + ' '.join(str(j) for j in test_jds) + "'"})
json.dump({'source': f'NASA/JPL Horizons API, Record {RECORD} (1P/Halley, JPL#75), heliozentrische Vektoren (CENTER 500@10), Ekliptik J2000, AU, TIME_TYPE=UT',
           'retrieved': '2026-12-10',
           'vectors': [{'jd': jd, 'x': x, 'y': y, 'z': z} for jd, x, y, z in ref]},
          open(sys.argv[2], 'w'), indent=1)
print(len(ref), 'Testwerte')
