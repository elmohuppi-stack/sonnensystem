/** Kameraabstände, unabhängig von Three.js gerechnet. */
import { degToRad } from '../sim/rotation';

/**
 * Abstand, aus dem eine Kugel mit `radius` vollständig ins Bild passt, bei vertikalem
 * Öffnungswinkel `fovDeg` und Seitenverhältnis `aspect` (Breite / Höhe).
 */
export function fitDistance(radius: number, fovDeg: number, aspect: number): number {
  const vertical = degToRad(fovDeg);
  const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * aspect);
  return radius / Math.sin(Math.min(vertical, horizontal) / 2);
}

/**
 * So nah fliegt die Kamera an einen ausgewählten Planeten heran: Er füllt knapp die
 * Hälfte der kürzeren Bildseite, im Hoch- wie im Querformat. Bei echten Größen sind
 * das nur Tausendstel Szeneneinheiten.
 */
export function focusDistance(extent: number, fovDeg: number, aspect: number): number {
  return fitDistance(extent * 2.2, fovDeg, aspect);
}

/** Abstand der Übersicht; etwas näher als nötig, die Ecken dürfen angeschnitten sein. */
export function overviewDistance(systemRadius: number, fovDeg: number, aspect: number): number {
  return fitDistance(systemRadius, fovDeg, aspect) * 0.9;
}

/**
 * Wenn das Infofeld unten liegt (Handy), soll der Planet in der oberen Bildhälfte stehen.
 * Ergebnis: Fokusverschiebung für CameraControls in Szeneneinheiten. Ein positiver Wert
 * schiebt den Planeten im Bild nach oben (im Browser geprüft).
 */
export function focalOffsetY(distance: number, panelAtBottom: boolean): number {
  return panelAtBottom ? distance * 0.2 : 0;
}

/** Dauer des Anflugs auf einen Planeten in Sekunden. */
export const FLIGHT_SECONDS = 1.2;

/** Weicher Anfang und weiches Ende, 0 … 1 → 0 … 1. */
export function easeInOutCubic(t: number): number {
  const x = Math.min(Math.max(t, 0), 1);
  return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
}
