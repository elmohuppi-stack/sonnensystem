/**
 * Himmelsereignisse, von der Erde aus gesehen: Finsternisse, Transits, enge Begegnungen
 * zweier Planeten (Konjunktionen) und Planetenparaden.
 *
 * Finsternisse und Transits sucht astronomy-engine selbst. Für Konjunktionen und Paraden
 * tastet die Rechnung Tag für Tag die heliozentrischen Positionen ab und zieht die Erde
 * ab. Lichtlaufzeit und Aberration bleiben dabei weg: Sie verschieben die Planeten um
 * Bruchteile einer Bogenminute, die Schwellen hier liegen bei einem Grad.
 */
import {
  AngleBetween,
  Body,
  EclipseKind,
  HelioVector,
  MakeTime,
  NextGlobalSolarEclipse,
  NextLunarEclipse,
  NextTransit,
  SearchGlobalSolarEclipse,
  SearchLunarEclipse,
  SearchTransit,
  Vector,
} from 'astronomy-engine';

/** Abendhimmel: östlich der Sonne, nach Sonnenuntergang zu sehen. */
export type SkySide = 'abend' | 'morgen';

export type SkyEvent =
  | {
      kind: 'sonnenfinsternis';
      /** Höhepunkt in Tagen seit J2000 (UT). */
      ut: number;
      type: 'total' | 'ringförmig' | 'partiell';
      /** Ort der größten Finsternis; fehlt bei partiellen, dort verfehlt der Kernschatten die Erde. */
      latitude?: number;
      longitude?: number;
      bodies: readonly string[];
    }
  | {
      kind: 'mondfinsternis';
      ut: number;
      type: 'total' | 'partiell';
      /** Anteil der Mondscheibe im Kernschatten, 0 … 1. */
      obscuration: number;
      bodies: readonly string[];
    }
  | {
      kind: 'transit';
      ut: number;
      planet: 'mercury' | 'venus';
      /** Dauer des Durchgangs vor der Sonnenscheibe. */
      hours: number;
      bodies: readonly string[];
    }
  | {
      kind: 'konjunktion';
      ut: number;
      pair: readonly [string, string];
      /** Kleinster Abstand am Himmel in Grad. */
      separation: number;
      side: SkySide;
      bodies: readonly string[];
    }
  | {
      kind: 'parade';
      /** Tag, an dem die fünf am engsten beieinanderstehen. */
      ut: number;
      start: number;
      end: number;
      /** Kleinster Bogen am Himmel, der alle fünf enthält, in Grad. */
      span: number;
      side: SkySide;
      bodies: readonly string[];
    };

/** Die fünf Planeten, die man ohne Fernglas sieht. */
export const BRIGHT_PLANETS = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const;
const BODY: Record<(typeof BRIGHT_PLANETS)[number], Body> = {
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
};

/** Engere Begegnungen zählen als Konjunktion (Grad). */
export const CONJUNCTION_MAX_DEG = 1;
/** So weit müssen Planeten von der Sonne weg sein, um nicht im Licht der Dämmerung zu verschwinden. */
export const CONJUNCTION_MIN_ELONGATION_DEG = 12;
export const PARADE_MIN_ELONGATION_DEG = 15;
/** Kürzere Paraden zählen nicht. */
export const PARADE_MIN_DAYS = 3;

const DEG = 180 / Math.PI;
const OBLIQUITY = 23.4392911 / DEG;
/** Nordpol der Ekliptik in den äquatorialen Koordinaten (J2000) von astronomy-engine. */
const ECLIPTIC_NORTH = { x: 0, y: -Math.sin(OBLIQUITY), z: Math.cos(OBLIQUITY) };

interface Sky {
  /** Richtung zur Sonne, von der Erde aus. */
  sun: Vector;
  /** Richtung zu jedem hellen Planeten, von der Erde aus. */
  planets: Vector[];
}

function skyAt(ut: number): Sky {
  const time = MakeTime(ut);
  const earth = HelioVector(Body.Earth, time);
  return {
    sun: new Vector(-earth.x, -earth.y, -earth.z, time),
    planets: BRIGHT_PLANETS.map((id) => {
      const p = HelioVector(BODY[id], time);
      return new Vector(p.x - earth.x, p.y - earth.y, p.z - earth.z, time);
    }),
  };
}

/** Steht der Planet östlich der Sonne (Abendhimmel) oder westlich (Morgenhimmel)? */
function sideOf(sun: Vector, planet: Vector): SkySide {
  const cx = sun.y * planet.z - sun.z * planet.y;
  const cy = sun.z * planet.x - sun.x * planet.z;
  const cz = sun.x * planet.y - sun.y * planet.x;
  return cx * ECLIPTIC_NORTH.x + cy * ECLIPTIC_NORTH.y + cz * ECLIPTIC_NORTH.z > 0
    ? 'abend'
    : 'morgen';
}

/** Ekliptikale Länge einer Richtung in Grad. */
function eclipticLongitude(v: Vector): number {
  const y = v.y * Math.cos(OBLIQUITY) + v.z * Math.sin(OBLIQUITY);
  return (Math.atan2(y, v.x) * DEG + 360) % 360;
}

/** Kleinster Bogen, der alle Längen enthält: 360° minus die größte Lücke. */
export function smallestArc(longitudes: readonly number[]): number {
  const sorted = [...longitudes].sort((a, b) => a - b);
  let largestGap = 0;
  for (let i = 0; i < sorted.length; i++) {
    const next = i + 1 < sorted.length ? (sorted[i + 1] ?? 0) : (sorted[0] ?? 0) + 360;
    largestGap = Math.max(largestGap, next - (sorted[i] ?? 0));
  }
  return 360 - largestGap;
}

function separation(ut: number, a: number, b: number): number {
  const sky = skyAt(ut);
  const pa = sky.planets[a];
  const pb = sky.planets[b];
  return pa && pb ? AngleBetween(pa, pb) : 180;
}

/** Goldener Schnitt: Zeitpunkt des kleinsten Abstands zwischen lo und hi. */
function refineMinimum(lo: number, hi: number, a: number, b: number): number {
  const g = (Math.sqrt(5) - 1) / 2;
  let x1 = hi - g * (hi - lo);
  let x2 = lo + g * (hi - lo);
  let f1 = separation(x1, a, b);
  let f2 = separation(x2, a, b);
  for (let i = 0; i < 30; i++) {
    if (f1 < f2) {
      hi = x2;
      x2 = x1;
      f2 = f1;
      x1 = hi - g * (hi - lo);
      f1 = separation(x1, a, b);
    } else {
      lo = x1;
      x1 = x2;
      f1 = f2;
      x2 = lo + g * (hi - lo);
      f2 = separation(x2, a, b);
    }
  }
  return (lo + hi) / 2;
}

function planetEvents(fromUt: number, toUt: number): SkyEvent[] {
  // Etwas Vorlauf, damit eine schon laufende Parade und ein Minimum am Rand erkannt werden
  const first = Math.floor(fromUt) - 60;
  const last = Math.ceil(toUt) + 1;
  const days: Sky[] = [];
  for (let ut = first; ut <= last; ut++) days.push(skyAt(ut));
  const events: SkyEvent[] = [];

  // Konjunktionen: lokale Minima des Abstands unter CONJUNCTION_MAX_DEG
  for (let a = 0; a < BRIGHT_PLANETS.length; a++) {
    for (let b = a + 1; b < BRIGHT_PLANETS.length; b++) {
      const sep = days.map((d) => {
        const pa = d.planets[a];
        const pb = d.planets[b];
        return pa && pb ? AngleBetween(pa, pb) : 180;
      });
      for (let i = 1; i < sep.length - 1; i++) {
        const s = sep[i] ?? 180;
        if (!(s <= (sep[i - 1] ?? 180) && s < (sep[i + 1] ?? 180))) continue;
        // Ein Tag Abtastung genügt zum Finden; die Schwelle prüft erst der genaue Wert
        if (s > CONJUNCTION_MAX_DEG + 1) continue;
        const ut = refineMinimum(first + i - 1, first + i + 1, a, b);
        if (ut < fromUt || ut >= toUt) continue;
        const sky = skyAt(ut);
        const pa = sky.planets[a];
        const pb = sky.planets[b];
        if (!pa || !pb) continue;
        const exact = AngleBetween(pa, pb);
        if (exact > CONJUNCTION_MAX_DEG) continue;
        const elongation = Math.min(AngleBetween(pa, sky.sun), AngleBetween(pb, sky.sun));
        if (elongation < CONJUNCTION_MIN_ELONGATION_DEG) continue;
        const pair = [BRIGHT_PLANETS[a] ?? '', BRIGHT_PLANETS[b] ?? ''] as const;
        events.push({
          kind: 'konjunktion',
          ut,
          pair,
          separation: exact,
          side: sideOf(sky.sun, pa),
          bodies: pair,
        });
      }
    }
  }

  // Paraden: alle fünf weit genug von der Sonne und auf derselben Seite
  let run: { start: number; side: SkySide; best: number; bestUt: number } | null = null;
  const close = (endUt: number) => {
    if (run && endUt - run.start + 1 >= PARADE_MIN_DAYS && endUt >= fromUt && run.start < toUt) {
      events.push({
        kind: 'parade',
        ut: Math.max(run.bestUt, Math.min(fromUt, endUt)),
        start: run.start,
        end: endUt,
        span: run.best,
        side: run.side,
        bodies: BRIGHT_PLANETS,
      });
    }
    run = null;
  };
  days.forEach((sky, i) => {
    const ut = first + i;
    let side: SkySide | null = null;
    let ok = true;
    for (const p of sky.planets) {
      const s = sideOf(sky.sun, p);
      if (AngleBetween(p, sky.sun) < PARADE_MIN_ELONGATION_DEG || (side && s !== side)) {
        ok = false;
        break;
      }
      side = s;
    }
    if (!ok || !side) {
      close(ut - 1);
      return;
    }
    const span = smallestArc(sky.planets.map(eclipticLongitude));
    if (!run || run.side !== side) {
      close(ut - 1);
      run = { start: ut, side, best: span, bestUt: ut };
    } else if (span < run.best) {
      run.best = span;
      run.bestUt = ut;
    }
  });
  close(last);
  return events;
}

const SOLAR_TYPE = {
  [EclipseKind.Total]: 'total',
  [EclipseKind.Annular]: 'ringförmig',
  [EclipseKind.Partial]: 'partiell',
  [EclipseKind.Penumbral]: 'partiell',
} as const;

function eclipseEvents(fromUt: number, toUt: number): SkyEvent[] {
  const events: SkyEvent[] = [];
  for (
    let e = SearchGlobalSolarEclipse(MakeTime(fromUt));
    e.peak.ut < toUt;
    e = NextGlobalSolarEclipse(e.peak)
  ) {
    events.push({
      kind: 'sonnenfinsternis',
      ut: e.peak.ut,
      type: SOLAR_TYPE[e.kind],
      latitude: e.latitude,
      longitude: e.longitude,
      bodies: ['sun', 'moon'],
    });
  }
  // Halbschattenfinsternisse lässt die Liste weg: Der Mond wird nur kaum merklich dunkler
  for (
    let e = SearchLunarEclipse(MakeTime(fromUt));
    e.peak.ut < toUt;
    e = NextLunarEclipse(e.peak)
  ) {
    if (e.kind === EclipseKind.Penumbral) continue;
    events.push({
      kind: 'mondfinsternis',
      ut: e.peak.ut,
      type: e.kind === EclipseKind.Total ? 'total' : 'partiell',
      obscuration: e.obscuration,
      bodies: ['sun', 'moon'],
    });
  }
  for (const planet of ['mercury', 'venus'] as const) {
    const body = planet === 'mercury' ? Body.Mercury : Body.Venus;
    for (
      let t = SearchTransit(body, MakeTime(fromUt));
      t.peak.ut < toUt;
      t = NextTransit(body, t.finish)
    ) {
      events.push({
        kind: 'transit',
        ut: t.peak.ut,
        planet,
        hours: (t.finish.ut - t.start.ut) * 24,
        bodies: ['sun', planet],
      });
    }
  }
  return events;
}

/** Alle Ereignisse mit Höhepunkt zwischen fromUt und toUt, nach Datum sortiert. */
export function findEvents(fromUt: number, toUt: number): SkyEvent[] {
  return [...eclipseEvents(fromUt, toUt), ...planetEvents(fromUt, toUt)].sort(
    (a, b) => a.ut - b.ut,
  );
}
