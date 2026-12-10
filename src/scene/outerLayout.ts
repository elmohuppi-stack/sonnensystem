/**
 * Kamerarahmen für Heliosphäre, Oortsche Wolke und Raumsonden.
 */
import { type Feature, OORT_OUTER_AU } from '../data/outer';
import { sceneDistance, sunRadius } from './layout';
import { world } from './world';

/**
 * Bei einer Sonde dieser Anteil ihres Sonnenabstands: Die Kamera zeigt sie mit ihrer
 * Umgebung, bei Voyager 1 also mit der Heliopause dahinter.
 */
const PROBE_FRAME = 0.3;

/** Die Sonne füllt das Bild nicht ganz; so viele Sonnenradien zeigt die Kamera. */
const SUN_FRAME = 1.4;

/** Halbe Breite dessen, was die Kamera beim Anflug zeigt, in Szeneneinheiten. */
export function featureExtent(feature: Feature, level: number): number {
  // Die Sonne mit etwas Korona drumherum
  if (feature.kind === 'star') return sunRadius(level) * SUN_FRAME;
  if (feature.kind === 'region') return sceneDistance(level, feature.frameAu ?? 0);
  const au = world.bodies.get(feature.id)?.au;
  const r = au ? Math.hypot(au.x, au.y, au.z) : 0;
  // Am Starttag steht die Sonde bei der Erde; mindestens eine AE Rahmen
  return PROBE_FRAME * sceneDistance(level, Math.max(r, 1 / PROBE_FRAME));
}

/** So weit reicht alles, was gezeichnet wird: bis zum Rand der Oortschen Wolke. */
export function outermostRadius(level: number): number {
  return sceneDistance(level, OORT_OUTER_AU);
}
