/**
 * Schweif eines Kometen, vereinfacht: Wie lang und hell er ist, hängt nur vom Abstand
 * zur Sonne ab. Erst innerhalb von etwa 3 AE verdampft genug Eis für einen sichtbaren
 * Schweif, am stärksten im Perihel.
 *
 * - Der **Ionenschweif** (bläulich) zeigt genau von der Sonne weg; der Sonnenwind
 *   bläst das Gas mit Hunderten km/s davon.
 * - Der **Staubschweif** (weißlich) ist gebogen: Der Staub wird langsamer vom Licht
 *   der Sonne weggedrückt und bleibt hinter der Bahnbewegung zurück.
 *
 * Halleys Schweif war 1910 rund 30 Millionen km lang, 1986 deutlich kürzer.
 */
import type { Vec3 } from './ephemeris';

/** Ab hier beginnt der Schweif, in AE. */
export const TAIL_START_AU = 3;
/** Ab hier ist er voll ausgebildet. */
export const TAIL_FULL_AU = 0.7;
/** Längen bei voller Aktivität in AE (0,2 AE ≈ 30 Mio. km). */
export const ION_TAIL_AU = 0.2;
export const DUST_TAIL_AU = 0.12;
/** So weit biegt der Staubschweif am Ende gegen die Bewegung zurück. */
const DUST_LAG_RAD = (35 * Math.PI) / 180;

/** Aktivität 0 … 1 im Abstand `rAu` zur Sonne. */
export function cometActivity(rAu: number): number {
  const t = Math.min(Math.max((TAIL_START_AU - rAu) / (TAIL_START_AU - TAIL_FULL_AU), 0), 1);
  return t * t * (3 - 2 * t);
}

export interface CometTail {
  activity: number;
  /** Spitze des Ionenschweifs relativ zum Kern, in AE (Ekliptik). */
  ion: Vec3;
  /** Kontrollpunkt und Ende des Staubschweifs (quadratische Bézierkurve ab dem Kern). */
  dustControl: Vec3;
  dustEnd: Vec3;
}

export function emptyTail(): CometTail {
  return {
    activity: 0,
    ion: { x: 0, y: 0, z: 0 },
    dustControl: { x: 0, y: 0, z: 0 },
    dustEnd: { x: 0, y: 0, z: 0 },
  };
}

/**
 * Schweif für Position `pos` (AE) und Bewegungsrichtung `velocity` (beliebige Länge),
 * beides heliozentrisch, Ekliptik.
 */
export function cometTail(pos: Vec3, velocity: Vec3, out: CometTail = emptyTail()): CometTail {
  const r = Math.hypot(pos.x, pos.y, pos.z) || 1;
  const ax = pos.x / r;
  const ay = pos.y / r;
  const az = pos.z / r;
  const activity = cometActivity(r);
  out.activity = activity;

  const ion = ION_TAIL_AU * activity;
  out.ion.x = ax * ion;
  out.ion.y = ay * ion;
  out.ion.z = az * ion;

  // Gegen die Bewegung, senkrecht zur Sonnenrichtung
  const along = velocity.x * ax + velocity.y * ay + velocity.z * az;
  let bx = -(velocity.x - along * ax);
  let by = -(velocity.y - along * ay);
  let bz = -(velocity.z - along * az);
  const b = Math.hypot(bx, by, bz);
  if (b > 0) {
    bx /= b;
    by /= b;
    bz /= b;
  }
  const dust = DUST_TAIL_AU * activity;
  const c = Math.cos(DUST_LAG_RAD) * dust;
  const s = Math.sin(DUST_LAG_RAD) * dust;
  out.dustControl.x = ax * dust * 0.5;
  out.dustControl.y = ay * dust * 0.5;
  out.dustControl.z = az * dust * 0.5;
  out.dustEnd.x = ax * c + bx * s;
  out.dustEnd.y = ay * c + by * s;
  out.dustEnd.z = az * c + bz * s;
  return out;
}
