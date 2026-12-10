/** Helfer, um Namen in der Szene zu entflechten: Wer einen wichtigeren überdeckt, bleibt aus. */
import type { Camera, Vector3 } from 'three';

/** Rechteck auf dem Bildschirm: links, oben, rechts, unten in Pixeln. */
export type Rect = [number, number, number, number];

export function overlaps(a: Rect, b: Rect): boolean {
  return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
}

/** Schaltet die Sichtbarkeit nur um, wenn sie sich ändert; das spart Layoutarbeit. */
export function setVisible(el: HTMLElement, visible: boolean) {
  const value = visible ? 'visible' : 'hidden';
  if (el.style.visibility !== value) el.style.visibility = value;
}

/**
 * Projiziert `v` (Weltkoordinaten) auf den Bildschirm, in Normalkoordinaten −1 … 1, und
 * sagt, ob der Punkt vor der Kamera liegt. Geprüft wird im Kameraraum: Bei sehr weiten
 * Abständen rundet die projizierte Tiefe auf genau 1, und `z < 1` wäre Zufall.
 */
export function projectToScreen(v: Vector3, camera: Camera): boolean {
  v.applyMatrix4(camera.matrixWorldInverse);
  const front = v.z < 0;
  v.applyMatrix4(camera.projectionMatrix);
  return front;
}
