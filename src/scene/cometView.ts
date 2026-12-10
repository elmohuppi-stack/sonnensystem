/**
 * Kometenschweif in Szeneneinheiten, ohne Three.js: für den Schweif selbst
 * (CometTail.tsx) und für die Kamera, die den ganzen Kometen ins Bild nimmt.
 */
import { type CometTail, cometTail, emptyTail } from '../sim/comet';
import { helioEcliptic, type Vec3 } from '../sim/ephemeris';
import { scenePosition, tailBoost } from './layout';

const scratch = {
  au: { x: 0, y: 0, z: 0 },
  scene: { x: 0, y: 0, z: 0 },
  head: { x: 0, y: 0, z: 0 },
};

/**
 * Punkt `head + offset` (beides AE, Ekliptik) in Szeneneinheiten relativ zum Kern,
 * verlängert wie in `tailBoost`. `headScene` ist die Szenenposition des Kerns.
 */
export function tailOffsetScene(
  level: number,
  head: Vec3,
  headScene: Vec3,
  offset: Vec3,
  out: Vec3 = { x: 0, y: 0, z: 0 },
): Vec3 {
  scratch.au.x = head.x + offset.x;
  scratch.au.y = head.y + offset.y;
  scratch.au.z = head.z + offset.z;
  scenePosition(level, scratch.au, scratch.scene);
  const boost = tailBoost(level);
  out.x = (scratch.scene.x - headScene.x) * boost;
  out.y = (scratch.scene.y - headScene.y) * boost;
  out.z = (scratch.scene.z - headScene.z) * boost;
  return out;
}

/** Schweif zum Datum `ut`; `later` und `out` werden wiederverwendet. */
export function tailAt(id: string, ut: number, au: Vec3, out: CometTail = emptyTail()): CometTail {
  const later = helioEcliptic(id, ut + 1, scratch.head);
  return cometTail(au, { x: later.x - au.x, y: later.y - au.y, z: later.z - au.z }, out);
}

/**
 * Richtung und Länge des Ionenschweifs in Szeneneinheiten, oder `undefined`, wenn der
 * Komet keinen Schweif hat.
 */
export function ionTailScene(
  id: string,
  ut: number,
  level: number,
): { length: number; dir: Vec3 } | undefined {
  const au = helioEcliptic(id, ut);
  const tail = tailAt(id, ut, au);
  if (tail.activity <= 0.005) return undefined;
  const head = scenePosition(level, au);
  const v = tailOffsetScene(level, au, head, tail.ion);
  const length = Math.hypot(v.x, v.y, v.z);
  if (length === 0) return undefined;
  return { length, dir: { x: v.x / length, y: v.y / length, z: v.z / length } };
}
