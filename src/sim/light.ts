/** Sekunden, die das Licht für eine Astronomische Einheit braucht. */
export const LIGHT_SECONDS_PER_AU = 499.004784;

/** Wie lange das Licht für einen Abstand in AE braucht, in Sekunden. */
export function lightSeconds(au: number): number {
  return au * LIGHT_SECONDS_PER_AU;
}

/** Wie weit das Licht nach so vielen Sekunden ist, als Anteil des Wegs, 0 … 1. */
export function beamFraction(elapsedSeconds: number, distanceAu: number): number {
  if (distanceAu <= 0) return 1;
  return Math.min(Math.max(elapsedSeconds / lightSeconds(distanceAu), 0), 1);
}
