export const TWO_PI = Math.PI * 2;

/** Bahnwinkel in Radiant (0 … 2π) nach `simDays` Tagen auf einer Kreisbahn. */
export function orbitAngle(startAngle: number, orbitalPeriodDays: number, simDays: number): number {
  const angle = startAngle + (TWO_PI * simDays) / orbitalPeriodDays;
  return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

export interface Point {
  x: number;
  y: number;
}

export function pointOnCircle(center: Point, radius: number, angle: number): Point {
  return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius };
}
