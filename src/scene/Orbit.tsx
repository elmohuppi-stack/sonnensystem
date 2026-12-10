import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import type { Planet } from '../data/bodies';
import { TWO_PI } from '../sim/orbit';
import { useSim } from '../store';
import { SCENE_SCALE } from './layout';

const SEGMENTS = 192;

export function Orbit({ planet }: { planet: Planet }) {
  const highlighted = useSim((s) => s.hoveredId === planet.id || s.selectedId === planet.id);

  const points = useMemo(() => {
    const r = planet.display.orbitRadius * SCENE_SCALE;
    return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
      const a = (i / SEGMENTS) * TWO_PI;
      return [Math.cos(a) * r, 0, -Math.sin(a) * r] as [number, number, number];
    });
  }, [planet.display.orbitRadius]);

  return (
    <Line
      points={points}
      color="white"
      transparent
      opacity={highlighted ? 0.55 : 0.18}
      lineWidth={highlighted ? 1.5 : 1}
      dashed={!highlighted}
      dashSize={0.5}
      gapSize={0.5}
    />
  );
}
