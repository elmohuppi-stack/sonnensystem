import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Color, type Mesh } from 'three';
import { sun } from '../data/bodies';
import { useSim } from '../store';
import { SCENE_SCALE } from './layout';
import { useColorTexture } from './textures';

/** Heller als 1, damit der Bloom-Effekt die Sonne leuchten lässt. */
const GLOW = new Color(1.8, 1.5, 1.2);
const RADIUS = sun.display.radius * SCENE_SCALE;

export function Sun() {
  const map = useColorTexture(sun.display.texture);
  const mesh = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (mesh.current && useSim.getState().playing) mesh.current.rotation.y += delta * 0.05;
  });

  return (
    <group>
      <mesh ref={mesh}>
        <sphereGeometry args={[RADIUS, 64, 32]} />
        <meshBasicMaterial map={map} color={GLOW} toneMapped={false} />
      </mesh>
      {/* decay 0: Die Planeten sind unabhängig vom Abstand gleich hell. Intensität π
          ergibt bei senkrechtem Licht genau die Texturfarbe. */}
      <pointLight intensity={Math.PI} decay={0} />
    </group>
  );
}
