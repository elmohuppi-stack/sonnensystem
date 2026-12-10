/**
 * Simulationszeit.
 *
 * Die Simulation führt ein Datum: Tage seit J2000 (1. Januar 2000, 12:00 UT), so wie
 * astronomy-engine sie erwartet. Alle Positionen werden aus diesem Datum berechnet,
 * nicht Bild für Bild aufaddiert. Dadurch läuft sie auf 60-Hz- und 120-Hz-Displays
 * gleich, und jedes Datum lässt sich direkt anspringen.
 */

export const MS_PER_DAY = 86_400_000;
export const J2000_MS = Date.UTC(2000, 0, 1, 12);

export const DAYS_PER_YEAR = 365.25;
export const DAYS_PER_MONTH = DAYS_PER_YEAR / 12;

/** Datum → Tage seit J2000. */
export function utFromMs(ms: number): number {
  return (ms - J2000_MS) / MS_PER_DAY;
}

/** Tage seit J2000 → Millisekunden für `new Date(…)`. */
export function msFromUt(ut: number): number {
  return J2000_MS + ut * MS_PER_DAY;
}

/**
 * Erlaubter Zeitraum. Die Bahnmodelle von astronomy-engine reichen weiter; der Rahmen
 * hält die Datumswahl übersichtlich. Genau geprüft ist 1900 bis 2100 (ephemeris.test.ts).
 */
export const MIN_UT = utFromMs(Date.UTC(1600, 0, 1));
export const MAX_UT = utFromMs(Date.UTC(2400, 11, 31));

export function clampUt(ut: number): number {
  return Math.min(Math.max(ut, MIN_UT), MAX_UT);
}

/** Längere Pausen zwischen zwei Frames (Tab im Hintergrund) erzeugen keinen Sprung. */
export const MAX_FRAME_MS = 100;

/** Zeitfaktor in Tagen pro Sekunde: von Echtzeit bis zehn Jahre pro Sekunde. */
export const REAL_TIME = 1 / 86_400;
export const MAX_RATE = 10 * DAYS_PER_YEAR;
export const DEFAULT_RATE = DAYS_PER_MONTH;

/**
 * Rechnet das Datum um einen Frame weiter. `daysPerSecond` ist negativ, wenn die Zeit
 * rückwärts läuft. Das Ergebnis bleibt im erlaubten Zeitraum.
 */
export function advanceUt(ut: number, frameMs: number, daysPerSecond: number): number {
  const ms = Math.min(Math.max(frameMs, 0), MAX_FRAME_MS);
  return clampUt(ut + (ms / 1000) * daysPerSecond);
}

/** Steht die Uhr am Rand des Zeitraums und würde weiter hinauslaufen? */
export function atLimit(ut: number, daysPerSecond: number): boolean {
  return (ut <= MIN_UT && daysPerSecond < 0) || (ut >= MAX_UT && daysPerSecond > 0);
}

/** Logarithmischer Regler: Position 0…1 ↔ Zeitfaktor REAL_TIME…MAX_RATE. */
export function rateFromSlider(position: number): number {
  const p = Math.min(Math.max(position, 0), 1);
  return REAL_TIME * (MAX_RATE / REAL_TIME) ** p;
}

export function sliderFromRate(rate: number): number {
  const r = Math.min(Math.max(rate, REAL_TIME), MAX_RATE);
  return Math.log(r / REAL_TIME) / Math.log(MAX_RATE / REAL_TIME);
}

export const RATE_PRESETS = [REAL_TIME, 1, DAYS_PER_MONTH, DAYS_PER_YEAR] as const;
