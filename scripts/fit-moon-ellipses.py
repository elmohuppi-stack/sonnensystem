"""Passt Kepler-Ellipsen für die Monde aus Phase 3d an JPL Horizons an.

Saturnmonde (Mimas bis Iapetus), Uranusmonde (Miranda bis Oberon), Charon und
Dysnomia. astronomy-engine kennt sie nicht. Das Skript holt die oskulierenden
Elemente zum 10.12.2026 als Startwerte, schärft die Umlaufzeit über wachsende
Abstände nach (wie scripts/fit-moons.py) und passt dann per Gauß-Newton eine feste
Ellipse an Vektoren von 2000 bis 2050 an. Bahnebenen präzedieren, deshalb gilt die
Ellipse nur in diesem Zeitraum gut; den Fehler 1950 und 2100 gibt das Skript mit aus.

Positionen relativ zum Planeten, Ekliptik J2000, AE. Die Werte stehen in
src/sim/moonOrbits.ts.

Aufruf: python3 -I scripts/fit-moon-ellipses.py src/sim/moonOrbits.ts src/sim/fixtures/horizons-moons-3d.json
"""
import json, math, sys, time, urllib.parse, urllib.request

EPOCH = 2461384.5  # 10.12.2026, 0 Uhr UT
AU_KM = 149597870.7
MOONS = {
    'mimas': ('601', '500@699'), 'enceladus': ('602', '500@699'), 'tethys': ('603', '500@699'),
    'dione': ('604', '500@699'), 'rhea': ('605', '500@699'), 'iapetus': ('608', '500@699'),
    'miranda': ('705', '500@799'), 'ariel': ('701', '500@799'), 'umbriel': ('702', '500@799'),
    'titania': ('703', '500@799'), 'oberon': ('704', '500@799'),
    'charon': ('901', '500@999'),
    'dysnomia': ('120136199', '@20136199'),
}
FIT_FROM, FIT_TO = 2451544.5, 2469807.5  # 2000 bis 2050
CHECK = [2433282.5, 2451544.5, 2461384.5, 2469807.5, 2488069.5]  # 1950, 2000, 2026, 2050, 2100
# Mimas und Tethys stehen in Resonanz und pendeln mit rund 71 Jahren Periode um ihre
# mittlere Position (Mimas ±43°, Tethys ±2°). Die Periode ist fest, Amplitude und Phase
# werden angepasst.
LIBRATION_DAYS = 70.8 * 365.25
LIBRATING = {'mimas', 'tethys'}
# Horizons rechnet Dysnomia nur von 2000 bis 2029
WINDOWS = {'dysnomia': (2451545.5, 2462501.5, [2451545.5, 2457023.5, 2461384.5, 2462501.5])}


def horizons(cmd, center, extra):
    q = {'format': 'json', 'COMMAND': f"'{cmd}'", 'CENTER': f"'{center}'", 'REF_PLANE': 'ECLIPTIC',
         'REF_SYSTEM': 'ICRF', 'CSV_FORMAT': 'YES', **extra}
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q)
    for attempt in range(3):
        try:
            res = json.load(urllib.request.urlopen(url, timeout=120))['result']
            head, body = res.split('$$SOE')
            return head, body.split('$$EOE')[0].strip().splitlines()
        except Exception:
            if attempt == 2:
                raise
            time.sleep(2)


def vectors(cmd, center, jds):
    rows = []
    for k in range(0, len(jds), 50):
        chunk = jds[k:k + 50]
        _, lines = horizons(cmd, center, {'EPHEM_TYPE': 'VECTORS', 'VEC_TABLE': '1', 'OUT_UNITS': 'AU-D',
                                          'TIME_TYPE': 'UT',
                                          'TLIST': "'" + ' '.join(f'{j:.5f}' for j in chunk) + "'"})
        for line in lines:
            p = [s.strip() for s in line.split(',')]
            rows.append((float(p[0]), float(p[2]), float(p[3]), float(p[4])))
        time.sleep(0.3)
    return rows


def osculating(cmd, center):
    head, lines = horizons(cmd, center, {'EPHEM_TYPE': 'ELEMENTS', 'OUT_UNITS': 'AU-D', 'TIME_TYPE': 'TDB',
                                         'TLIST': f"'{EPOCH}'"})
    names = [h.strip() for h in head.strip().splitlines()[-2].split(',')]
    el = dict(zip(names, [s.strip() for s in lines[0].split(',')]))
    rad = math.radians
    return [float(el['A']), float(el['EC']), rad(float(el['IN'])), rad(float(el['OM'])),
            rad(float(el['W'])), rad(float(el['MA'])), rad(float(el['N']))]


def pos(p, jd):
    a, e, i, om, w, m0, n = p[:7]
    m = m0 + n * (jd - EPOCH)
    if len(p) == 9:
        phase = 2 * math.pi * (jd - EPOCH) / LIBRATION_DAYS
        m += p[7] * math.sin(phase) + p[8] * math.cos(phase)
    m -= 2 * math.pi * math.floor(m / (2 * math.pi))
    big = m if e < 0.8 else math.pi
    for _ in range(50):
        d = (big - e * math.sin(big) - m) / (1 - e * math.cos(big))
        big -= d
        if abs(d) < 1e-14:
            break
    xp = a * (math.cos(big) - e)
    yp = a * math.sqrt(max(1 - e * e, 0)) * math.sin(big)
    cw, sw, co, so, ci, si = math.cos(w), math.sin(w), math.cos(om), math.sin(om), math.cos(i), math.sin(i)
    return ((co * cw - so * sw * ci) * xp + (-co * sw - so * cw * ci) * yp,
            (so * cw + co * sw * ci) * xp + (-so * sw + co * cw * ci) * yp,
            sw * si * xp + cw * si * yp)


def angle_deg(a, b):
    c = sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))
    return math.degrees(math.acos(max(-1, min(1, c))))


def residuals(p, rows, scale):
    out = []
    for jd, x, y, z in rows:
        q = pos(p, jd)
        out += [(q[0] - x) / scale, (q[1] - y) / scale, (q[2] - z) / scale]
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


def fit(p, rows):
    scale = p[0]
    lam = 1e-3
    cost = sum(v * v for v in residuals(p, rows, scale))
    for _ in range(60):
        r0 = residuals(p, rows, scale)
        jac = []
        size = len(p)
        for k in range(size):
            h = [1e-7 * p[0], 1e-7, 1e-7, 1e-7, 1e-7, 1e-7, 1e-12 * max(p[6], 1e-3), 1e-7, 1e-7][k]
            q = p[:]
            q[k] += h
            jac.append([(a - b) / h for a, b in zip(residuals(q, rows, scale), r0)])
        a = [[sum(jac[i][m] * jac[j][m] for m in range(len(r0))) for j in range(size)] for i in range(size)]
        g = [-sum(jac[i][m] * r0[m] for m in range(len(r0))) for i in range(size)]
        improved = converged = False
        while lam < 1e10:
            ad = [row[:] for row in a]
            for k in range(size):
                ad[k][k] *= 1 + lam
                ad[k][k] += 1e-18
            q = [x + d for x, d in zip(p, solve(ad, g))]
            q[1] = abs(q[1])
            # Ausreißer der Linearisierung verwerfen statt ihnen zu folgen
            c = (sum(v * v for v in residuals(q, rows, scale))
                 if q[0] > 0 and q[1] < 0.9 and abs(q[0] / scale - 1) < 0.2 else float('inf'))
            if c < cost:
                converged = cost - c < 1e-10 * cost
                p, cost, lam, improved = q, c, lam / 3, True
                break
            lam *= 5
        if not improved or converged:
            break
    return p


def sharpen_motion(p, cmd, center, lo, hi):
    """Bahn schrittweise über einen wachsenden Zeitraum um die Epoche anpassen. Die
    oskulierende Umlaufzeit weicht bei Saturns inneren Monden um ein halbes Prozent von
    der mittleren ab; über den ganzen Zeitraum auf einmal läge Gauß-Newton dann um
    ganze Umläufe daneben."""
    period = 2 * math.pi / p[6]
    reach = min(EPOCH - lo, hi - EPOCH)
    offsets, o = [], period * 0.05
    while o < reach:
        offsets.append(o)
        o *= 1.25
    jds = sorted([EPOCH + o for o in offsets] + [EPOCH - o * 0.9 for o in offsets] + [EPOCH])
    rows = vectors(cmd, center, jds)
    limit = period * 2
    while True:
        subset = [r for r in rows if abs(r[0] - EPOCH) <= limit]
        p = fit(p, subset)
        if limit >= reach:
            return p
        limit = min(limit * 2, reach)


lines_ts = []
report = {}
fixture = {'source': 'NASA/JPL Horizons API, Vektoren relativ zum Planeten (Eris bei Dysnomia), Ekliptik J2000, AU, TIME_TYPE=UT',
           'retrieved': '2026-12-10', 'vectors': {}}
for name, (cmd, center) in MOONS.items():
    lo, hi, check = WINDOWS.get(name, (FIT_FROM, FIT_TO, CHECK))
    p = osculating(cmd, center)
    if name in LIBRATING:
        p += [0.0, 0.0]
    p = sharpen_motion(p, cmd, center, lo, hi)
    # 360 Zeitpunkte über den ganzen Zeitraum, gleichmäßig, aber nicht im Takt des Monds
    span = hi - lo
    jds = [lo + span * ((k * 0.6180339887) % 1) for k in range(360)]
    rows = vectors(cmd, center, sorted(jds))
    p = fit(p, rows)
    ref = vectors(cmd, center, check)
    fixture['vectors'][name] = [{'jd': jd, 'x': x, 'y': y, 'z': z} for jd, x, y, z in ref]
    errs = [round(angle_deg(pos(p, jd), (x, y, z)), 2) for jd, x, y, z in ref]
    worst_fit = max(angle_deg(pos(p, jd), (x, y, z)) for jd, x, y, z in rows)
    report[name] = errs
    a, e, i, om, w, m0, n = p[:7]
    print(f'{name}: a={a * AU_KM:.0f} km e={e:.4f} P={2 * math.pi / n:.6f} d, '
          f'im Zeitraum höchstens {worst_fit:.2f}°, Prüfdaten: {errs}')
    lines_ts += [f'  {name}: {{',
                 f'    a: {a!r},',
                 f'    e: {e!r},',
                 f'    i: {math.degrees(i)!r},',
                 f'    om: {math.degrees(om) % 360!r},',
                 f'    w: {math.degrees(w) % 360!r},',
                 f'    ma: {math.degrees(m0) % 360!r},',
                 f'    n: {math.degrees(n)!r},',
                 f'    epochJd: {EPOCH},',
                 *([f'    libration: {{ amplitude: {math.degrees(math.hypot(p[7], p[8]))!r}, '
                    f'periodDays: {LIBRATION_DAYS!r}, phase: {math.degrees(math.atan2(p[8], p[7]))!r} }},']
                   if len(p) == 9 else []),
                 '  },']
    time.sleep(0.5)

worst = max(max(v[1:4]) for k, v in report.items() if k not in WINDOWS)
ts = ['/**',
      ' * Bahnen der Monde aus Phase 3d als Kepler-Ellipsen relativ zum Planeten (AE,',
      ' * Ekliptik J2000), angepasst an JPL Horizons von 2000 bis 2050',
      ' * (scripts/fit-moon-ellipses.py). Erzeugt, nicht von Hand ändern.',
      ' * Fehler 2000 bis 2050: höchstens ' + f'{worst:.1f}'.replace('.', ',') + '° vom Planeten aus gesehen.',
      ' */',
      "import type { KeplerElements } from './kepler';",
      '',
      'export const MOON_ELLIPSES: Record<string, KeplerElements> = {',
      *lines_ts,
      '};',
      '']
open(sys.argv[1], 'w').write('\n'.join(ts))
json.dump(fixture, open(sys.argv[2], 'w'), indent=1)
