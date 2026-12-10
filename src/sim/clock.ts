/**
 * Simulationszeit.
 *
 * Die Simulation zählt vergangene Tage. Alle Positionen werden daraus berechnet,
 * nicht Bild für Bild aufaddiert. Dadurch läuft sie auf 60-Hz- und 120-Hz-Displays
 * gleich schnell.
 */

/** Bei Geschwindigkeit 1× dauert ein Erdjahr rund zehn Sekunden. */
export const DAYS_PER_SECOND_AT_1X = 36.525;

/** Längere Pausen zwischen zwei Frames (Tab im Hintergrund) erzeugen keinen Sprung. */
export const MAX_FRAME_MS = 100;

export const MIN_SPEED = 0.1;
export const MAX_SPEED = 100;

/** Rechnet die Simulationszeit um einen Frame weiter. */
export function advanceDays(simDays: number, frameMs: number, speed: number): number {
  const ms = Math.min(Math.max(frameMs, 0), MAX_FRAME_MS);
  return simDays + (ms / 1000) * DAYS_PER_SECOND_AT_1X * speed;
}

/** Logarithmischer Regler: Position 0…1 ↔ Geschwindigkeit MIN_SPEED…MAX_SPEED. */
export function speedFromSlider(position: number): number {
  const p = Math.min(Math.max(position, 0), 1);
  return MIN_SPEED * (MAX_SPEED / MIN_SPEED) ** p;
}

export function sliderFromSpeed(speed: number): number {
  const s = Math.min(Math.max(speed, MIN_SPEED), MAX_SPEED);
  return Math.log(s / MIN_SPEED) / Math.log(MAX_SPEED / MIN_SPEED);
}
