import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, Color, LineBasicMaterial, LineSegments } from 'three';
import type { Vec3 } from '../sim/ephemeris';
import { useSim } from '../store';
import { findBody } from './layout';
import { world } from './world';

const MAX_LINES = 6;
const SUN: Vec3 = { x: 0, y: 0, z: 0 };
const SUN_COLOR = '#ffd27a';
/** Etwas über den fernsten Körper hinaus, damit man die Richtungen vergleichen kann. */
const OVERSHOOT = 1.15;

function colorOf(id: string): string {
  if (id === 'sun') return SUN_COLOR;
  return findBody(id)?.display.color ?? '#ffffff';
}

/**
 * Sichtlinien von der Erde zu den Körpern des gewählten Ereignisses, alle gleich lang.
 * Fallen zwei Linien zusammen, stehen die Körper von der Erde aus am selben Fleck des
 * Himmels. Die Richtung stimmt nur bei echten Abständen; beim gestauchten Maßstab zeigen
 * die Linien auf die gezeichneten Körper.
 */
export function SightLines() {
  const objects = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(MAX_LINES * 6), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(MAX_LINES * 6), 3));
    const lines = new LineSegments(
      geometry,
      new LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    lines.frustumCulled = false;
    lines.visible = false;
    return { lines, geometry, color: new Color() };
  }, []);

  useEffect(
    () => () => {
      objects.geometry.dispose();
      (objects.lines.material as LineBasicMaterial).dispose();
    },
    [objects],
  );

  useFrame(() => {
    const event = useSim.getState().activeEvent;
    const earth = world.bodies.get('earth')?.pos;
    const { lines, geometry, color } = objects;
    if (!event || !earth) {
      lines.visible = false;
      return;
    }
    const targets = event.bodies
      .map((id) => ({ id, pos: id === 'sun' ? SUN : world.bodies.get(id)?.pos }))
      .filter((t): t is { id: string; pos: Vec3 } => t.pos !== undefined)
      .slice(0, MAX_LINES);
    const length =
      OVERSHOOT *
      Math.max(
        ...targets.map((t) => Math.hypot(t.pos.x - earth.x, t.pos.y - earth.y, t.pos.z - earth.z)),
      );
    const position = geometry.attributes.position as BufferAttribute;
    const colors = geometry.attributes.color as BufferAttribute;
    const o = world.origin;
    targets.forEach((t, k) => {
      const dx = t.pos.x - earth.x;
      const dy = t.pos.y - earth.y;
      const dz = t.pos.z - earth.z;
      const scale = length / (Math.hypot(dx, dy, dz) || 1);
      position.setXYZ(2 * k, earth.x - o.x, earth.y - o.y, earth.z - o.z);
      position.setXYZ(
        2 * k + 1,
        earth.x + dx * scale - o.x,
        earth.y + dy * scale - o.y,
        earth.z + dz * scale - o.z,
      );
      color.set(colorOf(t.id));
      colors.setXYZ(2 * k, color.r, color.g, color.b);
      colors.setXYZ(2 * k + 1, color.r * 0.3, color.g * 0.3, color.b * 0.3);
    });
    position.needsUpdate = true;
    colors.needsUpdate = true;
    geometry.setDrawRange(0, targets.length * 2);
    lines.visible = targets.length > 0;
  }, -0.4);

  return <primitive object={objects.lines} />;
}
