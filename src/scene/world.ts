/**
 * Zustand der Szene in diesem Frame: Maßstab, Positionen, Größen und der schwebende
 * Ursprung. Die Uhr füllt ihn einmal pro Frame; alle anderen lesen nur.
 *
 * Schwebender Ursprung: Bei echten Größen ist die Erde 0,0004 Szeneneinheiten groß und
 * Pluto 400 Einheiten entfernt. Grafikkarten rechnen mit 32-Bit-Zahlen, die so weit
 * draußen nur auf etwa 0,00003 genau sind; der Planet würde zittern. Deshalb liegt der
 * betrachtete Körper im Nullpunkt der Grafik, und alles andere wird relativ zu ihm
 * gezeichnet. JavaScript rechnet die Differenz in 64 Bit.
 */
import { planets } from '../data/bodies';
import { moons } from '../data/moons';
import { probes } from '../data/outer';
import { smallBodies } from '../data/smallBodies';
import { helioEcliptic, moonOffsetEcliptic, type Vec3 } from '../sim/ephemeris';
import { probeState } from '../sim/probe';
import {
  moonExtent,
  moonRadius,
  moonScenePosition,
  planetExtent,
  planetRadius,
  SCALE_LEVEL,
  type ScaleMode,
  type ScaleTransition,
  scaleLevelAt,
  scenePosition,
  sunRadius,
} from './layout';

export interface BodyFrame {
  /** Heliozentrisch in AE, Ekliptik. Bei Monden relativ zum Planeten. */
  au: Vec3;
  /** In der Szene, vor Abzug des Ursprungs. */
  pos: Vec3;
  radius: number;
  extent: number;
}

const zero = (): Vec3 => ({ x: 0, y: 0, z: 0 });

export const world = {
  /** Maßstabsstufe in diesem Frame, 0 … 2 (siehe layout.ts). */
  level: 0,
  transition: { from: 0, to: 0, startedAt: 0 } as ScaleTransition,
  /** Szenenpunkt, der im Nullpunkt der Grafik liegt. */
  origin: zero(),
  sunRadius: sunRadius(0),
  bodies: new Map<string, BodyFrame>([
    ...planets.map(
      (p) =>
        [
          p.id,
          { au: zero(), pos: zero(), radius: planetRadius(p, 0), extent: planetExtent(p, 0) },
        ] as const,
    ),
    ...smallBodies.map(
      (b) =>
        [
          b.id,
          { au: zero(), pos: zero(), radius: planetRadius(b, 0), extent: planetExtent(b, 0) },
        ] as const,
    ),
    ...moons.map(
      (m) =>
        [
          m.id,
          { au: zero(), pos: zero(), radius: moonRadius(m, 0), extent: moonExtent(m, 0) },
        ] as const,
    ),
    // Raumsonden haben keine Größe; die Kamera rahmt sie über featureExtent ein
    ...probes.map((p) => [p.id, { au: zero(), pos: zero(), radius: 0, extent: 0 }] as const),
  ]),
};

/** Rechnet Maßstab, Positionen und Größen für diesen Frame. */
export function updateWorld(ut: number, mode: ScaleMode, nowMs: number) {
  const target = SCALE_LEVEL[mode];
  if (target !== world.transition.to) {
    // Auch mitten in einem Übergang: von der aktuellen Stufe aus weiter, ohne Sprung
    world.transition = { from: world.level, to: target, startedAt: nowMs };
  }
  const level = scaleLevelAt(world.transition, nowMs);
  world.level = level;
  world.sunRadius = sunRadius(level);
  for (const planet of [...planets, ...smallBodies]) {
    const frame = world.bodies.get(planet.id);
    if (!frame) continue;
    helioEcliptic(planet.id, ut, frame.au);
    scenePosition(level, frame.au, frame.pos);
    frame.radius = planetRadius(planet, level);
    frame.extent = planetExtent(planet, level);
  }
  for (const moon of moons) {
    const frame = world.bodies.get(moon.id);
    const parent = world.bodies.get(moon.parentId);
    if (!frame || !parent) continue;
    moonOffsetEcliptic(moon.id, ut, frame.au);
    moonScenePosition(moon, level, frame.au, frame.pos);
    frame.pos.x += parent.pos.x;
    frame.pos.y += parent.pos.y;
    frame.pos.z += parent.pos.z;
    frame.radius = moonRadius(moon, level);
    frame.extent = moonExtent(moon, level);
  }
  for (const probe of probes) {
    const frame = world.bodies.get(probe.id);
    if (!frame) continue;
    // Vor dem Start an der Sonne; Probe.tsx blendet die Sonde dann aus
    if (!probeState(probe.id, ut, frame.au)) {
      frame.au.x = 0;
      frame.au.y = 0;
      frame.au.z = 0;
    }
    scenePosition(level, frame.au, frame.pos);
  }
}

/** Setzt `target` auf die Szenenposition minus Ursprung. */
export function placeRelative(pos: Vec3, target: Vec3) {
  target.x = pos.x - world.origin.x;
  target.y = pos.y - world.origin.y;
  target.z = pos.z - world.origin.z;
}
