/**
 * Form der Heliosphäre, vereinfacht: Abstand von Heliopause und Termination Shock zur
 * Sonne, je nach Richtung.
 *
 *   r = r_Nase · (1 + c · q³) · (1 + A · z),   q = (1 − cos θ) / 2
 *
 * θ ist der Winkel zur Nase (gegen den interstellaren Wind), z der nördliche Anteil
 * der Richtung (Ekliptik). Bis etwa 55° um die Nase bleibt die Form fast eine Kugel,
 * dahinter wächst der Schweif auf das 3-Fache (Heliopause) bzw. 2,2-Fache. Der Süden
 * liegt näher als der Norden. Damit treffen die Werte die vier Durchgänge der
 * Voyager-Sonden auf wenige AE (siehe heliosphere.test.ts); wie lang der Schweif
 * wirklich ist, ist offen.
 */
import { HELIOPAUSE_NOSE_AU, INTERSTELLAR_UPWIND, TERMINATION_SHOCK_NOSE_AU } from '../data/outer';
import type { Vec3 } from './ephemeris';

interface Boundary {
  noseAu: number;
  /** Wachstum zum Schweif. */
  tail: number;
  /** Nord-Süd-Unterschied. */
  north: number;
}

export const HELIOPAUSE: Boundary = { noseAu: HELIOPAUSE_NOSE_AU, tail: 2, north: 0.03 };
export const TERMINATION_SHOCK: Boundary = {
  noseAu: TERMINATION_SHOCK_NOSE_AU,
  tail: 1.2,
  north: 0.1,
};

const RAD = Math.PI / 180;

/** Einheitsvektor zur Nase der Heliosphäre (Ekliptik J2000). */
export const UPWIND: Readonly<Vec3> = {
  x: Math.cos(INTERSTELLAR_UPWIND.latDeg * RAD) * Math.cos(INTERSTELLAR_UPWIND.lonDeg * RAD),
  y: Math.cos(INTERSTELLAR_UPWIND.latDeg * RAD) * Math.sin(INTERSTELLAR_UPWIND.lonDeg * RAD),
  z: Math.sin(INTERSTELLAR_UPWIND.latDeg * RAD),
};

/** Abstand der Grenze zur Sonne in AE, in Richtung `dir` (Einheitsvektor, Ekliptik). */
export function boundaryAu(boundary: Boundary, dir: Vec3): number {
  const cos = dir.x * UPWIND.x + dir.y * UPWIND.y + dir.z * UPWIND.z;
  const q = (1 - cos) / 2;
  return boundary.noseAu * (1 + boundary.tail * q ** 3) * (1 + boundary.north * dir.z);
}
