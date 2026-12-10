import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, type Group, type Mesh } from 'three';
import { sun } from '../data/bodies';
import { useMarkerGeometry } from './Planet';
import { createSpinner } from './spin';
import { useColorTexture } from './textures';
import { world } from './world';

/** Heller als 1, damit der Bloom-Effekt die Sonne leuchten lässt. */
const GLOW = new Color(1.8, 1.5, 1.2);

export function Sun() {
  const map = useColorTexture(sun.display.texture);
  const root = useRef<Group>(null);
  const pole = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const dpr = useThree((s) => s.viewport.dpr);
  const marker = useMarkerGeometry();
  const spin = useMemo(() => createSpinner('sun', sun.rotationPeriodHours), []);

  useFrame((_, delta) => {
    if (!root.current || !pole.current || !mesh.current) return;
    root.current.position.set(-world.origin.x, -world.origin.y, -world.origin.z);
    pole.current.scale.setScalar(world.sunRadius);
    spin(pole.current, mesh.current, delta);
  });

  return (
    <group ref={root}>
      <group ref={pole}>
        <mesh ref={mesh}>
          <sphereGeometry args={[1, 64, 32]} />
          <meshBasicMaterial map={map} color={GLOW} toneMapped={false} />
        </mesh>
      </group>
      <points geometry={marker}>
        <pointsMaterial
          color={GLOW}
          size={5 * dpr}
          sizeAttenuation={false}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
      {/* decay 0: Die Planeten sind unabhängig vom Abstand gleich hell. Intensität π
          ergibt bei senkrechtem Licht genau die Texturfarbe. */}
      <pointLight intensity={Math.PI} decay={0} />
    </group>
  );
}
