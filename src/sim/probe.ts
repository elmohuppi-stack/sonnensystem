/**
 * Raumsonden auf ihren echten Bahnen: Ort und Geschwindigkeit aus den Stützstellen in
 * `data/voyagerPath.ts`, kubisch (Hermite) interpoliert. Vor dem Start gibt es keine
 * Position.
 */
import { type ProbePath, VOYAGER_PATHS } from '../data/voyagerPath';
import type { Vec3 } from './ephemeris';

function pathOf(id: string): ProbePath {
  const path = VOYAGER_PATHS[id];
  if (!path) throw new Error(`Keine Bahn für ${id}`);
  return path;
}

/** Erster Zeitpunkt der Bahn (Start) in Tagen seit J2000. */
export function probeStart(id: string): number {
  return pathOf(id).t[0] ?? Number.POSITIVE_INFINITY;
}

/** Index der Stützstelle, hinter der `ut` liegt (binäre Suche), höchstens die vorletzte. */
function segmentAt(t: readonly number[], ut: number): number {
  let lo = 0;
  let hi = t.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((t[mid] ?? 0) <= ut) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * Heliozentrischer Ort in AE (Ekliptik J2000) und, wenn `velocity` übergeben wird, die
 * Geschwindigkeit in AE/Tag. Vor dem Start `false`; nach dem letzten Punkt bleibt die
 * Sonde dort stehen (der erlaubte Zeitraum endet ohnehin 2400).
 */
export function probeState(id: string, ut: number, out: Vec3, velocity?: Vec3): boolean {
  const { t, state } = pathOf(id);
  const t0 = t[0];
  if (t0 === undefined || ut < t0) return false;
  const k = segmentAt(t, ut);
  const ta = t[k] ?? 0;
  const h = (t[k + 1] ?? ta) - ta;
  const s = Math.min(Math.max((ut - ta) / h, 0), 1);
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  // Ableitungen nach s, für die Geschwindigkeit
  const d00 = 6 * s2 - 6 * s;
  const d10 = 3 * s2 - 4 * s + 1;
  const d01 = -6 * s2 + 6 * s;
  const d11 = 3 * s2 - 2 * s;
  const a = k * 6;
  const b = a + 6;
  const keys = ['x', 'y', 'z'] as const;
  for (let c = 0; c < 3; c++) {
    const pa = state[a + c] ?? 0;
    const va = state[a + 3 + c] ?? 0;
    const pb = state[b + c] ?? 0;
    const vb = state[b + 3 + c] ?? 0;
    const key = keys[c] ?? 'x';
    out[key] = h00 * pa + h10 * h * va + h01 * pb + h11 * h * vb;
    if (velocity) velocity[key] = (d00 * pa + d01 * pb) / h + d10 * va + d11 * vb;
  }
  return true;
}
