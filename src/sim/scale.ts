/**
 * Faktor, mit dem Darstellungseinheiten in CSS-Pixel umgerechnet werden, damit
 * ein System der Ausdehnung `extent` vollständig in die Fläche passt.
 */
export function fitScale(width: number, height: number, extent: number, margin = 16): number {
  const available = Math.min(width, height) / 2 - margin;
  return Math.max(available, 0) / extent;
}

/** Kleine Planeten bleiben auch auf kleinen Bildschirmen sichtbar und anklickbar. */
export const MIN_PLANET_RADIUS_PX = 2.5;

export function planetRadiusPx(radius: number, scale: number): number {
  return Math.max(radius * scale, MIN_PLANET_RADIUS_PX);
}
