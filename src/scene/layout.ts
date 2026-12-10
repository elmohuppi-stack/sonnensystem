/**
 * Wo steht was in der 3D-Szene.
 *
 * Darstellungseinheiten aus `data/bodies.ts` werden mit SCENE_SCALE in Szeneneinheiten
 * umgerechnet. Die Bahnen liegen in der x-z-Ebene, +y zeigt nach „Norden“; von oben
 * gesehen laufen die Planeten wie in echt gegen den Uhrzeigersinn.
 */
import { type Planet, SYSTEM_EXTENT } from '../data/bodies';
import { orbitAngle, TWO_PI } from '../sim/orbit';

export const SCENE_SCALE = 0.1;

/**
 * Planeten werden etwas größer gezeichnet als die Bahnen, damit sie in der Übersicht
 * erkennbar bleiben. Grenze: Jupiter und Saturn mit Ring dürfen sich nicht berühren.
 */
export const PLANET_SIZE_SCALE = 0.13;

export const SYSTEM_RADIUS = SYSTEM_EXTENT * SCENE_SCALE;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Zufällige Startwinkel, bis Phase 2 echte Positionen zu einem Datum liefert. */
export function randomStartAngles(
  planets: readonly Planet[],
  random: () => number = Math.random,
): Map<string, number> {
  return new Map(planets.map((p) => [p.id, random() * TWO_PI]));
}

export function planetPosition(
  planet: Planet,
  startAngle: number,
  simDays: number,
  out: Vec3 = { x: 0, y: 0, z: 0 },
): Vec3 {
  const angle = orbitAngle(startAngle, planet.orbitalPeriodDays, simDays);
  const r = planet.display.orbitRadius * SCENE_SCALE;
  out.x = Math.cos(angle) * r;
  out.y = 0;
  out.z = -Math.sin(angle) * r;
  return out;
}

export function planetRadius(planet: Planet): number {
  return planet.display.radius * PLANET_SIZE_SCALE;
}

/** Radius inklusive Ring, für Kameraabstand und Trefferfläche. */
export function planetExtent(planet: Planet): number {
  return planetRadius(planet) * (planet.display.ring?.outerRadius ?? 1);
}
