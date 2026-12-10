/**
 * Planet Neun, hypothetisch: Bahnen, die zu den Beobachtungen passen, nach Brown &
 * Batygin (2021), „The Orbit of Planet Nine“, AJ 162, 219. Die Werte sind Median sowie
 * 16. und 84. Perzentil.
 *
 * Wo der Planet auf seiner Bahn steht, sagt die Arbeit nicht; deshalb gibt es hier
 * keine Position, nur eine Schar von Bahnen. Die Elemente werden unabhängig
 * voneinander gezogen (geteilte Normalverteilung je Element). Die Arbeit kennt
 * Abhängigkeiten zwischen ihnen; für ein Bild der möglichen Lage genügt das.
 */
import type { Vec3 } from './ephemeris';
import { seededRandom } from './random';

/** [16. Perzentil, Median, 84. Perzentil] */
type Range = readonly [number, number, number];

export const PLANET_NINE = {
  massEarths: [4.9, 6.2, 8.4] as Range,
  aAu: [300, 380, 520] as Range,
  qAu: [240, 300, 385] as Range,
  iDeg: [11, 16, 21] as Range,
  /** Länge des Perihels ϖ = Ω + ω. */
  varpiDeg: [231.6, 246.7, 261.8] as Range,
  /** Länge des aufsteigenden Knotens. */
  nodeDeg: [81.4, 96.9, 114.2] as Range,
} as const;

export interface OrbitShape {
  /** AE */
  a: number;
  e: number;
  /** Radiant */
  i: number;
  node: number;
  /** Argument des Perihels ω, Radiant. */
  w: number;
}

const RAD = Math.PI / 180;

/** Höchste Exzentrizität, die eine gezogene Bahn haben darf. */
const MAX_E = 0.6;

function shape(a: number, q: number, iDeg: number, varpiDeg: number, nodeDeg: number) {
  return { a, e: 1 - q / a, i: iDeg * RAD, node: nodeDeg * RAD, w: (varpiDeg - nodeDeg) * RAD };
}

/** Die Bahn aus den Medianwerten. */
export const MEDIAN_ORBIT: OrbitShape = shape(
  PLANET_NINE.aAu[1],
  PLANET_NINE.qAu[1],
  PLANET_NINE.iDeg[1],
  PLANET_NINE.varpiDeg[1],
  PLANET_NINE.nodeDeg[1],
);

/** Geteilte Normalverteilung: unten und oben mit eigener Breite. */
function draw(range: Range, random: () => number): number {
  // Box-Muller
  const z = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const [low, mid, high] = range;
  return mid + z * (z < 0 ? mid - low : high - mid);
}

/** `count` mögliche Bahnen, immer dieselben. */
export function sampleOrbits(count: number, seed = 2016): OrbitShape[] {
  // Fester Anfang: Das Band sieht bei jedem Laden gleich aus
  const random = seededRandom(seed);
  const out: OrbitShape[] = [];
  while (out.length < count) {
    const a = draw(PLANET_NINE.aAu, random);
    const q = draw(PLANET_NINE.qAu, random);
    const i = Math.max(0, draw(PLANET_NINE.iDeg, random));
    const varpi = draw(PLANET_NINE.varpiDeg, random);
    const node = draw(PLANET_NINE.nodeDeg, random);
    const e = 1 - q / a;
    if (e < 0 || e > MAX_E) continue;
    out.push(shape(a, q, i, varpi, node));
  }
  return out;
}

/** Ort auf der Bahn bei exzentrischer Anomalie `E` (Radiant), AE, Ekliptik. */
export function orbitPoint(o: OrbitShape, E: number, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  const xp = o.a * (Math.cos(E) - o.e);
  const yp = o.a * Math.sqrt(1 - o.e * o.e) * Math.sin(E);
  const cw = Math.cos(o.w);
  const sw = Math.sin(o.w);
  const co = Math.cos(o.node);
  const so = Math.sin(o.node);
  const ci = Math.cos(o.i);
  const si = Math.sin(o.i);
  out.x = (co * cw - so * sw * ci) * xp + (-co * sw - so * cw * ci) * yp;
  out.y = (so * cw + co * sw * ci) * xp + (-so * sw + co * cw * ci) * yp;
  out.z = sw * si * xp + cw * si * yp;
  return out;
}

/** Umlaufzeit in Jahren für eine große Halbachse in AE (Masse des Planeten vernachlässigt). */
export function periodYears(aAu: number): number {
  return aAu ** 1.5;
}
