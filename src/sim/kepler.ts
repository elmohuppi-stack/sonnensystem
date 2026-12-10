/**
 * Kepler-Bahnen für Körper, die astronomy-engine nicht kennt: Zwergplaneten und
 * Asteroiden. Die Bahn ist eine feste Ellipse um die Sonne; Störungen durch die
 * Planeten fehlen. Damit das über Jahrhunderte trägt, sind die Elemente der
 * einzeln gezeigten Körper an JPL Horizons angepasst (scripts/fit-small-bodies.py).
 *
 * Dieselbe Rechnung steckt als GLSL im Shader der Gürtel (scene/Belts.tsx).
 */
import type { Vec3 } from './ephemeris';

/** Gaußsche Gravitationskonstante: mittlere Bewegung bei a = 1 AE in Radiant pro Tag. */
export const GAUSS_K = 0.01720209895;

/** Bahnelemente, Winkel in Grad, ekliptikal J2000. */
export interface KeplerElements {
  /** Große Halbachse in AE. */
  a: number;
  e: number;
  /** Neigung. */
  i: number;
  /** Länge des aufsteigenden Knotens Ω. */
  om: number;
  /** Argument des Perihels ω. */
  w: number;
  /** Mittlere Anomalie zur Epoche. */
  ma: number;
  /** Mittlere Bewegung in Grad pro Tag. Fehlt sie, folgt sie aus a. */
  n?: number;
  /** Epoche als julianisches Datum. */
  epochJd: number;
  /**
   * Pendeln um die mittlere Position, etwa bei Mimas in Resonanz mit Tethys: Zur
   * mittleren Anomalie kommt `amplitude · sin(2π · Tage / periodDays + phase)`, Grad.
   */
  libration?: { amplitude: number; periodDays: number; phase: number };
}

const JD_J2000 = 2451545.0;
const RAD = Math.PI / 180;

/** Löst M = E − e·sin E nach E (Newton-Verfahren). */
export function eccentricAnomaly(meanAnomaly: number, e: number): number {
  const m = meanAnomaly - 2 * Math.PI * Math.floor(meanAnomaly / (2 * Math.PI));
  let ecc = e < 0.8 ? m : Math.PI;
  for (let k = 0; k < 30; k++) {
    const step = (ecc - e * Math.sin(ecc) - m) / (1 - e * Math.cos(ecc));
    ecc -= step;
    if (Math.abs(step) < 1e-13) break;
  }
  return ecc;
}

/** Mittlere Bewegung in Grad pro Tag. */
export function meanMotion(el: KeplerElements): number {
  return el.n ?? GAUSS_K / RAD / el.a ** 1.5;
}

/** Umlaufzeit in Tagen. */
export function periodDays(el: KeplerElements): number {
  return 360 / meanMotion(el);
}

/** Heliozentrische Position in AE, Ekliptik J2000. `ut`: Tage seit J2000. */
export function keplerPosition(
  el: KeplerElements,
  ut: number,
  out: Vec3 = { x: 0, y: 0, z: 0 },
): Vec3 {
  const days = ut + JD_J2000 - el.epochJd;
  let ma = el.ma + meanMotion(el) * days;
  const lib = el.libration;
  if (lib) ma += lib.amplitude * Math.sin((2 * Math.PI * days) / lib.periodDays + lib.phase * RAD);
  const big = eccentricAnomaly(ma * RAD, el.e);
  const xp = el.a * (Math.cos(big) - el.e);
  const yp = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(big);
  const cw = Math.cos(el.w * RAD);
  const sw = Math.sin(el.w * RAD);
  const co = Math.cos(el.om * RAD);
  const so = Math.sin(el.om * RAD);
  const ci = Math.cos(el.i * RAD);
  const si = Math.sin(el.i * RAD);
  out.x = (co * cw - so * sw * ci) * xp + (-co * sw - so * cw * ci) * yp;
  out.y = (so * cw + co * sw * ci) * xp + (-so * sw + co * cw * ci) * yp;
  out.z = sw * si * xp + cw * si * yp;
  return out;
}

/** Einheitsvektor senkrecht zur Bahn (rechtshändig zur Bewegung), Ekliptik J2000. */
export function orbitNormal(el: KeplerElements): Vec3 {
  const si = Math.sin(el.i * RAD);
  return {
    x: si * Math.sin(el.om * RAD),
    y: -si * Math.cos(el.om * RAD),
    z: Math.cos(el.i * RAD),
  };
}

/**
 * Eine Ellipse, gültig bis `until` (Tage seit J2000), danach die nächste. Für Kometen
 * wie Halley, deren Bahn sich von Umlauf zu Umlauf merklich ändert.
 */
export interface OrbitSegment {
  until: number;
  elements: KeplerElements;
}

/** Index der Ellipse, die zu `ut` gilt. */
export function segmentIndex(segments: readonly OrbitSegment[], ut: number): number {
  const k = segments.findIndex((s) => ut < s.until);
  return k < 0 ? segments.length - 1 : k;
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1);
  return t * t * (3 - 2 * t);
};

const scratch: Vec3 = { x: 0, y: 0, z: 0 };

/**
 * Position aus aufeinanderfolgenden Ellipsen. Im Umkreis von `blendDays` um eine Grenze
 * wird zwischen beiden weich übergeblendet, sonst spränge der Körper.
 */
export function segmentedPosition(
  segments: readonly OrbitSegment[],
  blendDays: number,
  ut: number,
  out: Vec3 = { x: 0, y: 0, z: 0 },
): Vec3 {
  const k = segmentIndex(segments, ut);
  for (const j of [k - 1, k]) {
    const a = segments[j];
    const b = segments[j + 1];
    if (!a || !b || Math.abs(ut - a.until) >= blendDays) continue;
    const w = smoothstep(a.until - blendDays, a.until + blendDays, ut);
    keplerPosition(a.elements, ut, out);
    keplerPosition(b.elements, ut, scratch);
    out.x += (scratch.x - out.x) * w;
    out.y += (scratch.y - out.y) * w;
    out.z += (scratch.z - out.z) * w;
    return out;
  }
  const s = segments[k];
  if (!s) throw new Error('Keine Bahn');
  return keplerPosition(s.elements, ut, out);
}

/** Zeitpunkt des Periheldurchgangs, der `ut` am nächsten liegt (Tage seit J2000). */
export function nearestPerihelion(el: KeplerElements, ut: number): number {
  const n = meanMotion(el);
  const period = 360 / n;
  const tp = el.epochJd - JD_J2000 - el.ma / n;
  return tp + Math.round((ut - tp) / period) * period;
}

/**
 * `count` Zeitpunkte über einen Umlauf, gleichmäßig in der exzentrischen Anomalie
 * statt in der Zeit, beginnend im Aphel vor `perihelionUt`. Bei sehr exzentrischen
 * Bahnen liegen so auch in der schnellen Sonnennähe genug Punkte für die Bahnlinie.
 */
export function anomalySampleTimes(
  el: KeplerElements,
  perihelionUt: number,
  count: number,
): Float64Array {
  const n = meanMotion(el) * RAD;
  const out = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const big = -Math.PI + (2 * Math.PI * i) / count;
    out[i] = perihelionUt + (big - el.e * Math.sin(big)) / n;
  }
  return out;
}
