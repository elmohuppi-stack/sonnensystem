/**
 * Kamerarahmen für Heliosphäre, Oortsche Wolke, Raumsonden, Sterne und Galaxien.
 */
import { LY_PER_KPC, MILKY_WAY_FRAME_LY } from '../data/milkyWay';
import { NEAR_STARS_MAX_LY } from '../data/nearStars';
import { type Feature, OORT_OUTER_AU } from '../data/outer';
import type { Stage } from '../store';
import { sceneDistance, sceneUnitsPerLy, sunRadius, systemRadius } from './layout';
import { world } from './world';

/**
 * Bei einer Sonde dieser Anteil ihres Sonnenabstands: Die Kamera zeigt sie mit ihrer
 * Umgebung, bei Voyager 1 also mit der Heliopause dahinter.
 */
const PROBE_FRAME = 0.3;

/** Die Sonne füllt das Bild nicht ganz; so viele Sonnenradien zeigt die Kamera. */
const SUN_FRAME = 1.4;

/** Um einen Nachbarstern zeigt die Kamera so viele Lichtjahre: Proxima neben Alpha Centauri. */
const NEAR_STAR_FRAME_LY = 0.4;

/** Die Übersicht der Lokalen Gruppe: um ihre Mitte so viele kpc. */
export const LOCAL_GROUP_FRAME_KPC = 750;

/** Halbe Breite dessen, was die Kamera beim Anflug zeigt, in Szeneneinheiten. */
export function featureExtent(feature: Feature, level: number): number {
  if (feature.kind === 'galaxy') return sceneUnitsPerLy(level) * (feature.frameLy ?? 0);
  // Die Sonne mit etwas Korona drumherum
  if (feature.kind === 'star') return sunRadius(level) * SUN_FRAME;
  if (feature.kind === 'nearStar') return sceneUnitsPerLy(level) * NEAR_STAR_FRAME_LY;
  if (feature.kind === 'region') return sceneDistance(level, feature.frameAu ?? 0);
  const au = world.bodies.get(feature.id)?.au;
  const r = au ? Math.hypot(au.x, au.y, au.z) : 0;
  // Am Starttag steht die Sonde bei der Erde; mindestens eine AE Rahmen
  return PROBE_FRAME * sceneDistance(level, Math.max(r, 1 / PROBE_FRAME));
}

/** Rand der Oortschen Wolke. */
export function outermostRadius(level: number): number {
  return sceneDistance(level, OORT_OUTER_AU);
}

/** Radius, den die Übersicht einer Stufe zeigt. */
export function stageRadius(stage: Stage, level: number): number {
  if (stage === 'oort') return outermostRadius(level);
  if (stage === 'sterne') return NEAR_STARS_MAX_LY * sceneUnitsPerLy(level);
  if (stage === 'galaxis') return MILKY_WAY_FRAME_LY * sceneUnitsPerLy(level);
  if (stage === 'gruppe') return LOCAL_GROUP_FRAME_KPC * LY_PER_KPC * sceneUnitsPerLy(level);
  return systemRadius(level);
}
