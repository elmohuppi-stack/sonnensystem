/**
 * Eigendrehung der Planeten.
 *
 * In echter Zeit dreht sich die Erde bei 1× (ein Jahr in zehn Sekunden) 36-mal pro
 * Sekunde. Das flimmert nur. Die Darstellung verlangsamt deshalb alle Drehungen um
 * denselben Faktor, damit das Verhältnis zwischen den Planeten erhalten bleibt, und
 * begrenzt sie bei hoher Geschwindigkeit.
 */
import { TWO_PI } from './orbit';

/** Bei 1× dreht sich die Erde damit etwa einmal in fünf Sekunden. */
export const SPIN_SLOWDOWN = 180;
export const MAX_SPIN_REV_PER_SECOND = 1;

/**
 * Drehung in Radiant pro echter Sekunde.
 *
 * Immer positiv: Rückläufige Planeten (Venus, Uranus) haben eine Achsneigung über 90°,
 * die Drehrichtung ergibt sich daraus. Das Vorzeichen der Rotationsperiode wird
 * deshalb ignoriert, sonst würde die Richtung doppelt umgekehrt.
 */
export function spinRadiansPerSecond(rotationPeriodHours: number, daysPerSecond: number): number {
  const revolutionsPerDay = 24 / Math.abs(rotationPeriodHours);
  const revolutionsPerSecond = (revolutionsPerDay * Math.abs(daysPerSecond)) / SPIN_SLOWDOWN;
  return Math.min(revolutionsPerSecond, MAX_SPIN_REV_PER_SECOND) * TWO_PI;
}

export function degToRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}
