import { Html, useCursor } from '@react-three/drei';
import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Mesh } from 'three';
import type { Planet as PlanetData } from '../data/bodies';
import { DAYS_PER_SECOND_AT_1X } from '../sim/clock';
import { degToRad, spinRadiansPerSecond } from '../sim/rotation';
import { simTime, startAngles, useSim } from '../store';
import { planetExtent, planetPosition, planetRadius } from './layout';
import { Ring } from './Ring';
import { useColorTexture } from './textures';

/** Kleine Planeten bekommen eine größere unsichtbare Trefferfläche. */
const HIT_PADDING = 0.8;

export function Planet({ planet }: { planet: PlanetData }) {
  const map = useColorTexture(planet.display.texture);
  const orbitGroup = useRef<Group>(null);
  const body = useRef<Mesh>(null);
  const hovered = useSim((s) => s.hoveredId === planet.id);
  const selected = useSim((s) => s.selectedId === planet.id);
  useCursor(hovered);

  const radius = planetRadius(planet);
  const extent = planetExtent(planet);
  const startAngle = startAngles.get(planet.id) ?? 0;

  useFrame((_, delta) => {
    if (!orbitGroup.current || !body.current) return;
    planetPosition(planet, startAngle, simTime.days, orbitGroup.current.position);
    const { playing, speed } = useSim.getState();
    if (playing) {
      const rate = spinRadiansPerSecond(planet.rotationPeriodHours, DAYS_PER_SECOND_AT_1X * speed);
      body.current.rotation.y += rate * delta;
    }
  });

  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    useSim.getState().hover(planet.id);
  };
  const onPointerOut = () => {
    if (useSim.getState().hoveredId === planet.id) useSim.getState().hover(null);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useSim.getState().select(planet.id);
  };

  return (
    <group ref={orbitGroup}>
      {/* Achsneigung; über 90° heißt rückläufige Drehung (Venus, Uranus) */}
      <group rotation={[0, 0, degToRad(planet.axialTiltDeg)]}>
        <mesh ref={body}>
          <sphereGeometry args={[radius, 48, 24]} />
          <meshStandardMaterial map={map} roughness={1} metalness={0} />
        </mesh>
        {planet.display.ring && <Ring ring={planet.display.ring} planetRadius={radius} />}
      </group>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: Three.js-Objekt, kein DOM-Element; per Tastatur geht es über die Planetenliste */}
      <mesh onPointerOver={onPointerOver} onPointerOut={onPointerOut} onClick={onClick}>
        <sphereGeometry args={[extent + HIT_PADDING, 16, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {(hovered || selected) && (
        <Html position={[0, extent + 0.5, 0]} center style={{ pointerEvents: 'none' }}>
          <span className="rounded bg-black/50 px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap text-white">
            {planet.name}
          </span>
        </Html>
      )}
    </group>
  );
}
