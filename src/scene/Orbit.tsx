import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ComponentRef, useMemo, useRef } from 'react';
import type { Planet } from '../data/bodies';
import { sampleOrbit } from '../sim/ephemeris';
import { simTime, useSim } from '../store';
import { scenePosition, systemRadius } from './layout';
import { world } from './world';

/** Punkte pro Umlauf. */
const SAMPLES = 512;
/** Die Bahnen ändern sich langsam; alle zehn Jahre Simulationszeit neu abtasten. */
const RESAMPLE_DAYS = 3652.5;
/** Platzhalter, bis der erste Frame die echte Bahn einsetzt. */
const PLACEHOLDER: [number, number, number][] = [
  [0, 0, 0],
  [0, 0, 0],
];

/**
 * Bahnlinie aus echten Positionen über einen Umlauf. Sie wird neu abgetastet, wenn das
 * Datum weit genug springt, und neu umgerechnet, solange der Maßstab wechselt.
 *
 * Aus der Nähe weicht ein Linienzug von der echten Bahn ab (bei echten Größen um ein
 * Vielfaches des Planeten). Die Linie blendet deshalb aus, wenn die Kamera so nah ist,
 * dass man das sähe.
 */
export function Orbit({ planet }: { planet: Planet }) {
  const line = useRef<ComponentRef<typeof Line>>(null);
  const highlighted = useSim((s) => s.hoveredId === planet.id || s.selectedId === planet.id);
  const state = useMemo(
    () => ({
      bucket: Number.NaN,
      level: Number.NaN,
      au: new Float64Array(0),
      positions: new Float32Array((SAMPLES + 1) * 3),
      /** Größter Abstand zwischen Linienzug und echter Bahn, in Szeneneinheiten. */
      sagitta: 0,
    }),
    [],
  );

  useFrame(({ camera }) => {
    const l = line.current;
    if (!l) return;
    const bucket = Math.round(simTime.ut / RESAMPLE_DAYS);
    if (bucket !== state.bucket) {
      state.au = sampleOrbit(planet.id, planet.orbitalPeriodDays, bucket * RESAMPLE_DAYS, SAMPLES);
      state.bucket = bucket;
      state.level = Number.NaN;
    }
    if (world.level !== state.level) {
      const au = { x: 0, y: 0, z: 0 };
      const p = { x: 0, y: 0, z: 0 };
      let maxR = 0;
      for (let i = 0; i <= SAMPLES; i++) {
        const j = (i % SAMPLES) * 3; // der letzte Punkt schließt die Bahn
        au.x = state.au[j] ?? 0;
        au.y = state.au[j + 1] ?? 0;
        au.z = state.au[j + 2] ?? 0;
        scenePosition(world.level, au, p);
        state.positions[i * 3] = p.x;
        state.positions[i * 3 + 1] = p.y;
        state.positions[i * 3 + 2] = p.z;
        maxR = Math.max(maxR, Math.hypot(p.x, p.y, p.z));
      }
      l.geometry.setPositions(state.positions);
      l.computeLineDistances();
      // Pfeilhöhe eines Kreisbogens zwischen zwei Stützpunkten
      state.sagitta = (Math.PI ** 2 * maxR) / (2 * SAMPLES ** 2);
      state.level = world.level;
      const dash = systemRadius(world.level) * 0.011;
      l.material.dashSize = dash;
      l.material.gapSize = dash;
    }
    l.position.set(-world.origin.x, -world.origin.y, -world.origin.z);

    const fade = smoothstep(camera.position.length(), state.sagitta * 20, state.sagitta * 60);
    const { hoveredId, selectedId } = useSim.getState();
    const base = hoveredId === planet.id || selectedId === planet.id ? 0.55 : 0.18;
    l.material.opacity = base * fade;
    l.visible = fade > 0;
  });

  return (
    <Line
      ref={line}
      points={PLACEHOLDER}
      color="white"
      transparent
      opacity={0.18}
      lineWidth={highlighted ? 1.5 : 1}
      dashed={!highlighted}
    />
  );
}

function smoothstep(x: number, edge0: number, edge1: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}
