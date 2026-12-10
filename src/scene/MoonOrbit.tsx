import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ComponentRef, useMemo, useRef } from 'react';
import { AU_KM } from '../data/bodies';
import type { Moon } from '../data/moons';
import { eclipticToScene, sampleMoonOrbit } from '../sim/ephemeris';
import { simTime, useSim } from '../store';
import { moonDistance } from './layout';
import { moonVisibility } from './moonVisibility';
import { smoothstep } from './smoothstep';
import { world } from './world';

const SAMPLES = 128;
const PLACEHOLDER: [number, number, number][] = [
  [0, 0, 0],
  [0, 0, 0],
];

/**
 * Bahn eines Monds um seinen Planeten, aus echten Positionen über einen Umlauf.
 *
 * Gestörte Bahnen wie die des Erdmonds schließen sich nicht. Die Linie wird deshalb
 * alle halben Umläufe um das aktuelle Datum herum neu abgetastet: Dann liegt der Mond
 * genau auf ihr, und die Naht liegt gegenüber. Gerechnet wird nur, solange der Mond zu
 * sehen ist.
 *
 * Die Punkte sind in Bahnradien gespeichert (≈ 1); der Maßstab steckt in `scale`.
 */
export function MoonOrbit({ moon }: { moon: Moon }) {
  const line = useRef<ComponentRef<typeof Line>>(null);
  const state = useMemo(
    () => ({ bucket: Number.NaN, positions: new Float32Array((SAMPLES + 1) * 3) }),
    [],
  );
  const half = moon.orbitalPeriodDays / 2;
  const a = moon.semiMajorAxisKm / AU_KM;

  useFrame(({ camera }) => {
    const l = line.current;
    if (!l) return;
    const { selectedId, hoveredId } = useSim.getState();
    const fade = moonVisibility(moon, camera, selectedId);
    l.visible = fade > 0.01;
    if (!l.visible) return;

    const bucket = Math.round(simTime.ut / half);
    if (bucket !== state.bucket) {
      const au = sampleMoonOrbit(moon.id, moon.orbitalPeriodDays, bucket * half, SAMPLES);
      const p = { x: 0, y: 0, z: 0 };
      for (let i = 0; i <= SAMPLES; i++) {
        const j = (i % SAMPLES) * 3;
        p.x = (au[j] ?? 0) / a;
        p.y = (au[j + 1] ?? 0) / a;
        p.z = (au[j + 2] ?? 0) / a;
        eclipticToScene(p, p);
        state.positions[i * 3] = p.x;
        state.positions[i * 3 + 1] = p.y;
        state.positions[i * 3 + 2] = p.z;
      }
      l.geometry.setPositions(state.positions);
      state.bucket = bucket;
    }

    const parent = world.bodies.get(moon.parentId);
    const frame = world.bodies.get(moon.id);
    if (!parent || !frame) return;
    const d = moonDistance(moon, world.level);
    l.scale.setScalar(d);
    l.position.set(
      parent.pos.x - world.origin.x,
      parent.pos.y - world.origin.y,
      parent.pos.z - world.origin.z,
    );

    // Aus der Nähe weicht der Linienzug sichtbar von der Bahn ab, wie bei den Planeten
    const sagitta = (Math.PI ** 2 * d) / (2 * SAMPLES ** 2);
    const toMoon = Math.hypot(
      camera.position.x - (frame.pos.x - world.origin.x),
      camera.position.y - (frame.pos.y - world.origin.y),
      camera.position.z - (frame.pos.z - world.origin.z),
    );
    const near = smoothstep(toMoon, sagitta * 20, sagitta * 60);
    const base = hoveredId === moon.id || selectedId === moon.id ? 0.5 : 0.2;
    l.material.opacity = base * fade * near;
  });

  return (
    <Line ref={line} points={PLACEHOLDER} color="white" transparent opacity={0.2} lineWidth={1} />
  );
}
