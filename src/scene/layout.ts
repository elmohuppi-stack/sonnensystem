/**
 * Wo steht was in der 3D-Szene, und wie groß ist es.
 *
 * Die Richtung jedes Körpers kommt immer aus seiner echten Position. Der Maßstab
 * bestimmt nur, wie weit er von der Sonne entfernt gezeichnet wird und wie groß:
 *
 * - **Schön** (Stufe 0): Abstände gestaucht, Körper stark vergrößert. Alles passt in
 *   ein Bild und ist gut zu erkennen.
 * - **Echte Abstände** (Stufe 1): 1 AE = 10 Szeneneinheiten, Körper noch vergrößert.
 * - **Echte Größen** (Stufe 2): Abstände und Größen maßstabsgetreu.
 *
 * Übergänge laufen über eine Zahl zwischen 0 und 2. Schön → Echte Größen führt also
 * über Echte Abstände: erst wandern die Planeten nach außen, dann schrumpfen sie.
 */
import { AU_KM, type HelioBody, planets, sun } from '../data/bodies';
import { type Moon, moons } from '../data/moons';
import { smallBodies } from '../data/smallBodies';
import { eclipticToScene, type Vec3 } from '../sim/ephemeris';
import { easeInOutCubic } from './camera';

export type { Vec3 };

export type ScaleMode = 'schoen' | 'abstand' | 'echt';

export const SCALE_LEVEL: Record<ScaleMode, number> = { schoen: 0, abstand: 1, echt: 2 };

/** Darstellungseinheiten aus `data/bodies.ts` → Szeneneinheiten. */
export const SCENE_SCALE = 0.1;

/**
 * Planeten werden bei „Schön“ etwas größer gezeichnet als die Bahnen, damit sie in der
 * Übersicht erkennbar bleiben. Grenze: Nachbarn dürfen sich nicht berühren.
 */
export const PLANET_SIZE_SCALE = 0.13;

/** Bei echten Abständen. */
export const SCENE_UNITS_PER_AU = 10;

/**
 * Bei echten Abständen sind die Körper halb so groß wie bei „Schön“. Größer, und Merkur
 * streift im Perihel die Sonne.
 */
export const ABSTAND_SIZE_FACTOR = 0.5;

/** Mittlere Entfernung zur Sonne in AE. */
export function meanDistanceAu(planet: HelioBody): number {
  return (planet.distanceFromSunMioKm * 1e6) / AU_KM;
}

/**
 * Stützstellen für „Schön“: mittlere Entfernung in AE → Bahnradius aus den
 * Darstellungsdaten. Dazwischen linear, jenseits von Pluto mit der letzten Steigung.
 */
export const KNOTS: readonly (readonly [number, number])[] = [
  [0, 0],
  ...[...planets]
    .sort((a, b) => a.distanceFromSunMioKm - b.distanceFromSunMioKm)
    .map((p) => [meanDistanceAu(p), p.display.orbitRadius * SCENE_SCALE] as const),
];

/** Abstand zur Sonne bei „Schön“, für eine echte Entfernung in AE. */
export function schoenDistance(au: number): number {
  for (let i = 1; i < KNOTS.length; i++) {
    const [a1, d1] = KNOTS[i] ?? [1, 1];
    if (au <= a1 || i === KNOTS.length - 1) {
      const [a0, d0] = KNOTS[i - 1] ?? [0, 0];
      return d0 + ((au - a0) * (d1 - d0)) / (a1 - a0);
    }
  }
  return 0;
}

/** Abstand zur Sonne in Szeneneinheiten auf Maßstabsstufe `level` (0 … 2). */
export function sceneDistance(level: number, au: number): number {
  const real = au * SCENE_UNITS_PER_AU;
  if (level >= 1) return real;
  return schoenDistance(au) + (real - schoenDistance(au)) * Math.max(level, 0);
}

/** Astronomische Einheiten pro Lichtjahr (IAU: 9.460.730.472.580,8 km). */
export const AU_PER_LY = 9_460_730_472_580.8 / AU_KM;

/**
 * Szeneneinheiten pro Lichtjahr, weit draußen. Jenseits von Pluto ist auch „Schön“
 * linear; Oortsche Wolke und Nachbarsterne behalten so in jedem Maßstab ihr echtes
 * Verhältnis zueinander, nur alles zusammen ist bei „Schön“ kleiner.
 */
export function sceneUnitsPerLy(level: number): number {
  return sceneDistance(level, 10 * AU_PER_LY) / 10;
}

/**
 * Szenenposition für eine Position in AE (Ekliptik). Die Richtung bleibt erhalten,
 * nur der Abstand zur Sonne wird umgerechnet.
 */
export function scenePosition(level: number, au: Vec3, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  const r = Math.hypot(au.x, au.y, au.z);
  const k = r > 0 ? sceneDistance(level, r) / r : 0;
  out.x = au.x * k;
  out.y = au.y * k;
  out.z = au.z * k;
  return eclipticToScene(out, out);
}

/** Größe auf Stufe `level`: logarithmisch zwischen den drei Maßstäben überblendet. */
function sizeAt(level: number, schoen: number, real: number): number {
  const abstand = schoen * ABSTAND_SIZE_FACTOR;
  const l = Math.min(Math.max(level, 0), 2);
  if (l <= 1) return schoen * ABSTAND_SIZE_FACTOR ** l;
  return abstand * (real / abstand) ** (l - 1);
}

const kmToScene = (km: number) => (km / AU_KM) * SCENE_UNITS_PER_AU;

/**
 * Kometenschweife sind bei „Schön“ dreimal so lang wie echt, bei „Echte Abstände“ 1,7-mal,
 * bei „Echte Größen“ maßstabsgetreu. Sonst wäre Halleys Schweif bei „Schön“ kaum länger
 * als die vergrößerte Erde.
 */
export function tailBoost(level: number): number {
  return 3 ** (1 - Math.min(Math.max(level, 0), 2) / 2);
}

export function planetRadius(planet: HelioBody, level: number): number {
  return sizeAt(level, planet.display.radius * PLANET_SIZE_SCALE, kmToScene(planet.diameterKm / 2));
}

/** Radius inklusive Ring und Verformung, für Kameraabstand und Trefferfläche. */
export function planetExtent(planet: HelioBody, level: number): number {
  const { ring, shape } = planet.display;
  return planetRadius(planet, level) * Math.max(ring?.outerRadius ?? 1, ...(shape ?? [1]));
}

/**
 * Monde: Größe und Abstand zum Planeten folgen bis „Echte Abstände“ dem Planeten, als
 * säße das ganze Mondsystem auf einem Modell. Bis „Echte Größen“ wachsen die Abstände
 * dann auf ihren echten Wert, gemessen am Planeten das 4- (Phobos) bis 60-Fache (Mond).
 */
export function moonRadius(moon: Moon, level: number): number {
  return sizeAt(level, moon.display.radius * PLANET_SIZE_SCALE, kmToScene(moon.diameterKm / 2));
}

/** Radius inklusive Verformung, für Kameraabstand und Trefferfläche. */
export function moonExtent(moon: Moon, level: number): number {
  return moonRadius(moon, level) * Math.max(...(moon.display.shape ?? [1]));
}

/** Mittlerer Abstand zum Planeten in Szeneneinheiten. */
export function moonDistance(moon: Moon, level: number): number {
  return sizeAt(
    level,
    moon.display.orbitRadius * PLANET_SIZE_SCALE,
    kmToScene(moon.semiMajorAxisKm),
  );
}

/**
 * Position eines Monds relativ zum Planeten in Szeneneinheiten, für seine echte Lage
 * `offsetAu` (AE, Ekliptik). Richtung und Exzentrizität bleiben erhalten.
 */
export function moonScenePosition(
  moon: Moon,
  level: number,
  offsetAu: Vec3,
  out: Vec3 = { x: 0, y: 0, z: 0 },
): Vec3 {
  const k = moonDistance(moon, level) / (moon.semiMajorAxisKm / AU_KM);
  out.x = offsetAu.x * k;
  out.y = offsetAu.y * k;
  out.z = offsetAu.z * k;
  return eclipticToScene(out, out);
}

const bodyById = new Map<string, HelioBody | Moon>([
  ...planets.map((p) => [p.id, p] as const),
  ...smallBodies.map((b) => [b.id, b] as const),
  ...moons.map((m) => [m.id, m] as const),
]);

/** Planet, Zwergplanet, Asteroid oder Mond. */
export function findBody(id: string): HelioBody | Moon | undefined {
  return bodyById.get(id);
}

export function bodyExtent(body: HelioBody | Moon, level: number): number {
  return body.kind === 'moon' ? moonExtent(body, level) : planetExtent(body, level);
}

export function sunRadius(level: number): number {
  return sizeAt(level, sun.display.radius * SCENE_SCALE, kmToScene(sun.radiusKm));
}

const neptune = planets.find((p) => p.id === 'neptune');

/**
 * Radius, den die Übersicht zeigt: bis Neptun. Pluto ragt im Aphel hinaus; wer ihn
 * ganz sehen will, zoomt heraus.
 */
export function systemRadius(level: number): number {
  if (!neptune) return 50;
  // Neptuns Bahn ist fast kreisförmig; 2 % decken das Aphel ab.
  return sceneDistance(level, meanDistanceAu(neptune) * 1.02) + planetExtent(neptune, level);
}

/** Dauer eines Übergangs um eine Stufe. */
export const SCALE_SECONDS_PER_LEVEL = 1.6;

export interface ScaleTransition {
  from: number;
  to: number;
  /** Startzeit in Millisekunden (`performance.now()`). */
  startedAt: number;
}

/** Aktuelle Stufe eines Übergangs, weich beschleunigt und abgebremst. */
export function scaleLevelAt(transition: ScaleTransition, nowMs: number): number {
  const { from, to, startedAt } = transition;
  const duration = Math.abs(to - from) * SCALE_SECONDS_PER_LEVEL * 1000;
  if (duration === 0) return to;
  return from + (to - from) * easeInOutCubic((nowMs - startedAt) / duration);
}
