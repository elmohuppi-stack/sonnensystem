/**
 * Die Gürtel: rund 33.000 Asteroiden, Jupiter-Trojaner und Kuipergürtel-Objekte mit
 * ihren echten Bahnelementen aus der JPL Small-Body Database
 * (scripts/fetch-small-bodies.py). Die Szene rechnet ihre Positionen im Shader
 * (scene/Belts.tsx); `beltPosition` ist dieselbe Rechnung in JavaScript, für Tests.
 *
 * Die Bahnen sind ungestörte Ellipsen mit den Elementen von 2026. Über Jahrhunderte
 * verschieben sich die Körper deshalb auf ihren Bahnen; der Gürtel als Ganzes bleibt
 * richtig. Nur die Trojaner laufen mit Jupiters mittlerer Bewegung um, sonst lösten
 * sich ihre Schwärme vor und hinter Jupiter mit der Zeit zu einem Ring auf.
 */
import type { Vec3 } from './ephemeris';
import { eccentricAnomaly, GAUSS_K } from './kepler';

/** Epoche der mittleren Anomalien in der Datei (JD, TDB). */
export const BELT_EPOCH_JD = 2461200.5;
const JD_J2000 = 2451545.0;

export const BELT_GROUPS = ['hauptgürtel', 'trojaner', 'kuipergürtel'] as const;
export const TROJAN_GROUP = 1;

/** Jupiters mittlere Bewegung in Radiant pro Tag (Umlauf 4332,59 Tage). */
export const JUPITER_MEAN_MOTION = (2 * Math.PI) / 4332.59;

export interface BeltData {
  count: number;
  /** Große Halbachse in AE. */
  a: Float32Array;
  /** Exzentrizität · 65535. */
  e: Uint16Array;
  /** Je Körper i, Ω, ω, M als Bruchteil von 65536 einer vollen Drehung. */
  angles: Uint16Array;
  group: Uint8Array;
}

/** Liest public/data/small-bodies.bin, Format siehe scripts/fetch-small-bodies.py. */
export function decodeBelt(buffer: ArrayBuffer): BeltData {
  if (buffer.byteLength % 15 !== 0) throw new Error('small-bodies.bin hat eine falsche Länge');
  const count = buffer.byteLength / 15;
  return {
    count,
    a: new Float32Array(buffer, 0, count),
    e: new Uint16Array(buffer, 4 * count, count),
    angles: new Uint16Array(buffer, 6 * count, 4 * count),
    group: new Uint8Array(buffer, 14 * count, count),
  };
}

const TURN = (2 * Math.PI) / 65536;

/** Heliozentrische Position von Körper `index` in AE (Ekliptik), wie im Shader. */
export function beltPosition(
  data: BeltData,
  index: number,
  ut: number,
  out: Vec3 = { x: 0, y: 0, z: 0 },
): Vec3 {
  const a = data.a[index] ?? 1;
  const e = (data.e[index] ?? 0) / 65535;
  const angle = (k: number) => (data.angles[index * 4 + k] ?? 0) * TURN;
  const [i, om, w, m0] = [angle(0), angle(1), angle(2), angle(3)];
  const n = data.group[index] === TROJAN_GROUP ? JUPITER_MEAN_MOTION : GAUSS_K / a ** 1.5;
  const big = eccentricAnomaly(m0 + n * (ut + JD_J2000 - BELT_EPOCH_JD), e);
  const xp = a * (Math.cos(big) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(big);
  const [cw, sw, co, so, ci, si] = [
    Math.cos(w),
    Math.sin(w),
    Math.cos(om),
    Math.sin(om),
    Math.cos(i),
    Math.sin(i),
  ];
  out.x = (co * cw - so * sw * ci) * xp + (-co * sw - so * cw * ci) * yp;
  out.y = (so * cw + co * sw * ci) * xp + (-so * sw + co * cw * ci) * yp;
  out.z = sw * si * xp + cw * si * yp;
  return out;
}
