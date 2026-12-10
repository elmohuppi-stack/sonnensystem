"""Bahnen von Voyager 1 und 2 aus JPL Horizons, vom Start 1977 bis Ende 2400.

Horizons kennt die Sonden vom Start bis 2100. Dahinter rechnet das Skript selbst
weiter: Jenseits von 150 AE zieht nur noch die Sonne (mit der Masse der Planeten,
die sie von dort aus gesehen umkreisen), und ein Runge-Kutta-Verfahren mit
Zehn-Tage-Schritten genügt.

Gespeichert werden Ort und Geschwindigkeit an Stützstellen, zwischen denen
src/sim/probe.ts kubisch (Hermite) interpoliert. Das Skript holt dichte Vektoren
(bis 1992 täglich, danach alle fünf Tage) und behält gierig nur so viele, dass die
Interpolation jeden dichten Punkt auf TOLERANCE_AU genau trifft. Bei den
Vorbeiflügen an Jupiter, Saturn, Uranus und Neptun liegen die Stützstellen dicht,
im leeren Raum Jahrzehnte auseinander.

Aufruf: python3 -I scripts/fetch-voyager.py src/data/voyagerPath.ts src/sim/fixtures/horizons-voyager.json
"""
import datetime, json, math, sys, urllib.parse, urllib.request

JD_J2000 = 2451545.0
PROBES = {'voyager1': '-31', 'voyager2': '-32'}
HORIZONS_END = '2099-12-31'
END_JD = 2598006.5  # 01.01.2401, deckt das Jahr 2400 ganz ab
TOLERANCE_AU = 1e-4
# k² mal (Sonne + Planeten) in AE³/Tag²: von weit draußen wirkt das ganze System wie ein Körper
GM = 0.01720209895 ** 2 * 1.00134
RK_STEP_DAYS = 10.0


def horizons(command, extra):
    q = {'format': 'json', 'COMMAND': f"'{command}'", 'CENTER': "'500@10'", 'REF_PLANE': 'ECLIPTIC',
         'REF_SYSTEM': 'ICRF', 'OUT_UNITS': 'AU-D', 'CSV_FORMAT': 'YES', 'EPHEM_TYPE': 'VECTORS',
         'VEC_TABLE': '2', 'TIME_TYPE': 'UT'}
    q.update(extra)
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q)
    res = json.load(urllib.request.urlopen(url, timeout=300))['result']
    head, body = res.split('$$SOE')
    rows = []
    for line in body.split('$$EOE')[0].strip().splitlines():
        p = [s.strip() for s in line.split(',')]
        rows.append((float(p[0]) - JD_J2000, *map(float, p[2:8])))
    return head, rows


def start_time(command):
    """Erster Zeitpunkt der Bahn, aus der Fehlermeldung für ein Datum davor."""
    q = {'format': 'json', 'COMMAND': f"'{command}'", 'CENTER': "'500@10'", 'EPHEM_TYPE': 'VECTORS',
         'START_TIME': "'1977-01-01'", 'STOP_TIME': "'1977-01-02'", 'STEP_SIZE': "'1d'"}
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q)
    res = json.load(urllib.request.urlopen(url, timeout=300))['result']
    marker = 'prior to A.D. '
    k = res.index(marker) + len(marker)
    return res[k:k + 24].strip()  # etwa „1977-SEP-05 14:10:39.3307“


def accel(x, y, z):
    r3 = (x * x + y * y + z * z) ** 1.5
    return -GM * x / r3, -GM * y / r3, -GM * z / r3


def integrate(state, end):
    """Runge-Kutta 4 von `state` (t, x, y, z, vx, vy, vz) bis `end`."""
    out = []
    t, x, y, z, vx, vy, vz = state
    while t < end:
        h = min(RK_STEP_DAYS, end - t)
        k1v = accel(x, y, z)
        k1x = (vx, vy, vz)
        k2v = accel(x + h / 2 * k1x[0], y + h / 2 * k1x[1], z + h / 2 * k1x[2])
        k2x = (vx + h / 2 * k1v[0], vy + h / 2 * k1v[1], vz + h / 2 * k1v[2])
        k3v = accel(x + h / 2 * k2x[0], y + h / 2 * k2x[1], z + h / 2 * k2x[2])
        k3x = (vx + h / 2 * k2v[0], vy + h / 2 * k2v[1], vz + h / 2 * k2v[2])
        k4v = accel(x + h * k3x[0], y + h * k3x[1], z + h * k3x[2])
        k4x = (vx + h * k3v[0], vy + h * k3v[1], vz + h * k3v[2])
        x += h / 6 * (k1x[0] + 2 * k2x[0] + 2 * k3x[0] + k4x[0])
        y += h / 6 * (k1x[1] + 2 * k2x[1] + 2 * k3x[1] + k4x[1])
        z += h / 6 * (k1x[2] + 2 * k2x[2] + 2 * k3x[2] + k4x[2])
        vx += h / 6 * (k1v[0] + 2 * k2v[0] + 2 * k3v[0] + k4v[0])
        vy += h / 6 * (k1v[1] + 2 * k2v[1] + 2 * k3v[1] + k4v[1])
        vz += h / 6 * (k1v[2] + 2 * k2v[2] + 2 * k3v[2] + k4v[2])
        t += h
        out.append((t, x, y, z, vx, vy, vz))
    return out


def hermite(a, b, t):
    """Kubische Hermite-Interpolation zwischen zwei Stützstellen, wie src/sim/probe.ts."""
    h = b[0] - a[0]
    s = (t - a[0]) / h
    h00 = 2 * s ** 3 - 3 * s ** 2 + 1
    h10 = s ** 3 - 2 * s ** 2 + s
    h01 = -2 * s ** 3 + 3 * s ** 2
    h11 = s ** 3 - s ** 2
    return tuple(h00 * a[1 + k] + h10 * h * a[4 + k] + h01 * b[1 + k] + h11 * h * b[4 + k] for k in range(3))


def error(a, b, mid):
    p = hermite(a, b, mid[0])
    return math.dist(p, mid[1:4])


def fits(rows, i, j):
    return all(error(rows[i], rows[j], rows[k]) <= TOLERANCE_AU for k in range(i + 1, j))


def thin(rows):
    """Gierig: von jeder Stützstelle so weit springen, wie die Interpolation trägt."""
    keep = [0]
    i = 0
    while i < len(rows) - 1:
        # Schrittweite verdoppeln, bis es nicht mehr passt, dann halbieren
        step = 1
        while i + step * 2 < len(rows) and fits(rows, i, i + step * 2):
            step *= 2
        lo, hi = i + step, min(i + step * 2, len(rows) - 1)
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if fits(rows, i, mid):
                lo = mid
            else:
                hi = mid - 1
        i = lo
        keep.append(i)
    return [rows[k] for k in keep]


def interpolate(nodes, t):
    for a, b in zip(nodes, nodes[1:]):
        if a[0] <= t <= b[0]:
            return hermite(a, b, t)
    raise ValueError(t)


def main(ts_path, fixture_path):
    paths = {}
    fixture = {}
    for name, command in PROBES.items():
        start = start_time(command)
        # Eine Minute nach dem ersten Zeitpunkt, damit Horizons ihn sicher kennt
        first = datetime.datetime.strptime(start[:20].title(), '%Y-%b-%d %H:%M:%S')
        first += datetime.timedelta(minutes=1)
        _, early = horizons(command, {'START_TIME': f"'{first:%Y-%m-%d %H:%M}'", 'STOP_TIME': "'1992-01-01'",
                                      'STEP_SIZE': "'1d'"})
        _, late = horizons(command, {'START_TIME': "'1992-01-01'", 'STOP_TIME': f"'{HORIZONS_END}'",
                                     'STEP_SIZE': "'5d'"})
        rows = early + late[1:]
        rows += integrate(rows[-1], END_JD - JD_J2000)
        nodes = thin(rows)
        worst = max(math.dist(interpolate(nodes, r[0]), r[1:4]) for r in rows)
        print(f'{name}: Start {start}, {len(rows)} Vektoren → {len(nodes)} Stützstellen, '
              f'größter Fehler {worst * 1e4:.2f}e-4 AE', file=sys.stderr)
        paths[name] = nodes
        # Prüfpunkte aus Horizons selbst (nicht aus der eigenen Rechnung), gleichmäßig verteilt
        horizons_rows = early + late
        step = len(horizons_rows) // 40
        fixture[name] = [[round(r[0], 6), *(round(v, 9) for v in r[1:4])] for r in horizons_rows[::step]]

    def num(v):
        return f'{v:.10g}'

    out = ['/**',
           ' * Bahnen von Voyager 1 und 2: Ort (AE) und Geschwindigkeit (AE/Tag) an Stützstellen,',
           ' * heliozentrisch, Ekliptik J2000. Zeit in Tagen seit J2000. Bis 2100 aus JPL Horizons,',
           ' * danach unter der Schwerkraft der Sonne weitergerechnet. Zwischen den Stützstellen',
           f' * interpoliert src/sim/probe.ts kubisch, auf {TOLERANCE_AU:g} AE genau.',
           ' *',
           ' * Erzeugt von scripts/fetch-voyager.py, nicht von Hand ändern.',
           ' */',
           '',
           'export interface ProbePath {',
           '  /** Tage seit J2000. */',
           '  t: readonly number[];',
           '  /** Je Stützstelle x, y, z, vx, vy, vz. */',
           '  state: readonly number[];',
           '}',
           '',
           'export const VOYAGER_PATHS: Record<string, ProbePath> = {']
    for name, nodes in paths.items():
        out.append(f'  {name}: {{')
        out.append(f"    t: [{', '.join(num(n[0]) for n in nodes)}],")
        out.append(f"    state: [{', '.join(num(v) for n in nodes for v in n[1:7])}],")
        out.append('  },')
    out.append('};')
    with open(ts_path, 'w') as f:
        f.write('\n'.join(out) + '\n')
    with open(fixture_path, 'w') as f:
        json.dump(fixture, f, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main(*sys.argv[1:3])
