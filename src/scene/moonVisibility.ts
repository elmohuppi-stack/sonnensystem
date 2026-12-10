import type { Camera } from 'three';
import type { Moon } from '../data/moons';
import { moonDistance } from './layout';
import { smoothstep } from './smoothstep';
import { world } from './world';

/**
 * Wie deutlich ein Mond zu sehen ist, 0 … 1: voll, solange die Kamera nicht weiter als
 * sechs Mondabstände vom Planeten entfernt ist, ab dem Zwölffachen gar nicht. In der
 * Übersicht drängen sich die Monde sonst als Pünktchen um ihre Planeten.
 */
export function moonVisibility(moon: Moon, camera: Camera, selectedId: string | null): number {
  if (selectedId === moon.id) return 1;
  const parent = world.bodies.get(moon.parentId);
  if (!parent) return 0;
  const d = moonDistance(moon, world.level);
  const distance = Math.hypot(
    camera.position.x - (parent.pos.x - world.origin.x),
    camera.position.y - (parent.pos.y - world.origin.y),
    camera.position.z - (parent.pos.z - world.origin.z),
  );
  return 1 - smoothstep(distance, d * 6, d * 12);
}
