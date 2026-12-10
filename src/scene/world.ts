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
import { localGalaxyInfos } from '../data/localGroupInfo';
import { LY_PER_KPC, MILKY_WAY_ID } from '../data/milkyWay';
import { moons } from '../data/moons';
import { probes } from '../data/outer';
import { smallBodies } from '../data/smallBodies';
import { namedStars } from '../data/stars';
import { eclipticToScene, helioEcliptic, moonOffsetEcliptic, type Vec3 } from '../sim/ephemeris';
import { GALACTIC_CENTER_LY } from '../sim/galaxy';
import { localGalaxyById, localGroupCenter } from '../sim/localGroup';
import { probeState } from '../sim/probe';
import {
  AU_PER_LY,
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
  sceneUnitsPerLy,
  sunRadius,
} from './layout';

/** Mitte der Lokalen Gruppe: Ziel ihrer Übersicht, keine Auswahl. */
export const LOCAL_GROUP_CENTER_ID = 'local-group';

/** Orte jenseits der Milchstraße in Lichtjahren, Ekliptik: Galaxien und die Mitte der Gruppe. */
const FAR_LY = new Map<string, Vec3>([
  ...localGalaxyInfos.map((g) => {
    const p = localGalaxyById.get(g.id)?.pos ?? { x: 0, y: 0, z: 0 };
    return [g.id, { x: p.x * LY_PER_KPC, y: p.y * LY_PER_KPC, z: p.z * LY_PER_KPC }] as const;
  }),
  [
    LOCAL_GROUP_CENTER_ID,
    (() => {
      const c = localGroupCenter();
      return { x: c.x * LY_PER_KPC, y: c.y * LY_PER_KPC, z: c.z * LY_PER_KPC };
    })(),
  ],
]);

/** So nah kommt die Kamera an einen Stern heran, in Lichtjahren. */
const STAR_MIN_EXTENT_LY = 0.0005;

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
    // Sterne stehen still; ihr Ort in AE ist fest, nur der Maßstab ändert die Szene
    ...namedStars.map(
      (s) =>
        [
          s.id,
          {
            au: { x: s.ly.x * AU_PER_LY, y: s.ly.y * AU_PER_LY, z: s.ly.z * AU_PER_LY },
            pos: zero(),
            radius: 0,
            extent: 0,
          },
        ] as const,
    ),
    // Die Milchstraße hat ihren Ort im Zentrum; die Kamera rahmt sie über featureExtent
    [
      MILKY_WAY_ID,
      {
        au: {
          x: GALACTIC_CENTER_LY.x * AU_PER_LY,
          y: GALACTIC_CENTER_LY.y * AU_PER_LY,
          z: GALACTIC_CENTER_LY.z * AU_PER_LY,
        },
        pos: zero(),
        radius: 0,
        extent: 0,
      },
    ],
    ...[...FAR_LY].map(
      ([id, ly]) =>
        [
          id,
          {
            au: { x: ly.x * AU_PER_LY, y: ly.y * AU_PER_LY, z: ly.z * AU_PER_LY },
            pos: zero(),
            radius: 0,
            extent: 0,
          },
        ] as const,
    ),
  ]),
  /**
   * Kamera in diesem Frame: Abstand zum Blickpunkt und Blickwinkel für die
   * Maßstabsleiste, Abstand zur Sonne in Lichtjahren für das Überblenden zu den Sternen.
   */
  view: { distance: 1, fovDeg: 45, heightPx: 1, sunDistanceLy: 0 },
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
  // Wie NearStars.tsx: ein Faktor für alle Sterne, damit die Kamera genau auf dem Punkt landet
  const perLy = sceneUnitsPerLy(level);
  for (const star of namedStars) {
    const frame = world.bodies.get(star.id);
    if (!frame) continue;
    eclipticToScene(star.ly, frame.pos);
    frame.pos.x *= perLy;
    frame.pos.y *= perLy;
    frame.pos.z *= perLy;
    frame.extent = STAR_MIN_EXTENT_LY * perLy;
  }
  const center = world.bodies.get(MILKY_WAY_ID);
  if (center) {
    eclipticToScene(GALACTIC_CENTER_LY, center.pos);
    center.pos.x *= perLy;
    center.pos.y *= perLy;
    center.pos.z *= perLy;
    center.extent = STAR_MIN_EXTENT_LY * perLy;
  }
  for (const [id, ly] of FAR_LY) {
    const frame = world.bodies.get(id);
    if (!frame) continue;
    eclipticToScene(ly, frame.pos);
    frame.pos.x *= perLy;
    frame.pos.y *= perLy;
    frame.pos.z *= perLy;
    frame.extent = STAR_MIN_EXTENT_LY * perLy;
  }
}

/**
 * Weiter draußen als so viele Lichtjahre schrumpft das Sonnensystem auf einen Punkt;
 * die Namen von Planeten, Monden, Sonden und Heliosphäre blenden dann aus.
 */
const SOLAR_LABELS_MAX_LY = 0.2;

/** Namen im Sonnensystem zeigen? Liest den Abstand, den NearStars in diesem Frame rechnet. */
export function solarLabelsVisible(): boolean {
  return world.view.sunDistanceLy < SOLAR_LABELS_MAX_LY;
}

/** Setzt `target` auf die Szenenposition minus Ursprung. */
export function placeRelative(pos: Vec3, target: Vec3) {
  target.x = pos.x - world.origin.x;
  target.y = pos.y - world.origin.y;
  target.z = pos.z - world.origin.z;
}
