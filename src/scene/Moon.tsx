import { Html, useCursor } from '@react-three/drei';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  type Group,
  type Mesh,
  type MeshStandardMaterial,
  type PointsMaterial,
  Vector3,
} from 'three';
import type { Moon as MoonData } from '../data/moons';
import { useSim } from '../store';
import { moonVisibility } from './moonVisibility';
import { useMarkerGeometry } from './Planet';
import { createMoonOrienter } from './spin';
import { useColorTexture } from './textures';
import { placeRelative, world } from './world';

const HIT_FRACTION = 0.03;
const MARKER_PX = 2;
/** Namen weichen, solange der Mond im Bild so nah am Planeten steht. */
const LABEL_MIN_PX_FROM_PARENT = 30;
/** Ebene für ausgeblendete Trefferflächen: Der Raycaster prüft nur Ebene 0. */
const HIDDEN_LAYER = 31;

export function Moon({ moon }: { moon: MoonData }) {
  const root = useRef<Group>(null);
  const pole = useRef<Group>(null);
  const body = useRef<Mesh>(null);
  const material = useRef<MeshStandardMaterial>(null);
  const markerMaterial = useRef<PointsMaterial>(null);
  const hit = useRef<Mesh>(null);
  const labelAnchor = useRef<Group>(null);
  const label = useRef<HTMLSpanElement>(null);
  const screen = useMemo(() => ({ moon: new Vector3(), parent: new Vector3() }), []);
  const hovered = useSim((s) => s.hoveredId === moon.id);
  const selected = useSim((s) => s.selectedId === moon.id);
  const dpr = useThree((s) => s.viewport.dpr);
  const size = useThree((s) => s.size);
  const marker = useMarkerGeometry();
  const orient = useMemo(() => createMoonOrienter(moon.id), [moon.id]);
  const shape = moon.display.shape ?? [1, 1, 1];
  useCursor(hovered);
  const emphasized = hovered && !selected;

  // Priorität −0,5: nach Uhr und Kamera, aber vor den Namensschildern (Html, Priorität 0).
  // Sonst stünde der Name bei schnellen Monden einen Frame hinter dem Körper.
  useFrame(({ camera }) => {
    const frame = world.bodies.get(moon.id);
    if (!frame || !root.current || !pole.current || !body.current) return;
    const fade = moonVisibility(moon, camera, useSim.getState().selectedId);
    root.current.visible = fade > 0.01;
    hit.current?.layers.set(fade > 0.2 ? 0 : HIDDEN_LAYER);
    if (!root.current.visible) return;

    placeRelative(frame.pos, root.current.position);
    orient(pole.current);
    pole.current.scale.set(
      frame.radius * shape[0],
      frame.radius * shape[1],
      frame.radius * shape[2],
    );
    if (material.current) material.current.opacity = fade;
    if (markerMaterial.current) markerMaterial.current.opacity = fade;
    const distance = camera.position.distanceTo(root.current.position);
    hit.current?.scale.setScalar(Math.max(frame.extent * 1.3, distance * HIT_FRACTION));
    labelAnchor.current?.position.set(0, frame.extent, 0);

    if (label.current) {
      let hidden = fade < 0.5;
      if (!hidden && !emphasized) {
        const parent = world.bodies.get(moon.parentId);
        if (parent) {
          screen.moon.copy(root.current.position).project(camera);
          placeRelative(parent.pos, screen.parent);
          screen.parent.project(camera);
          const px = Math.hypot(
            ((screen.moon.x - screen.parent.x) * size.width) / 2,
            ((screen.moon.y - screen.parent.y) * size.height) / 2,
          );
          hidden = px < LABEL_MIN_PX_FROM_PARENT;
        }
      }
      label.current.style.visibility = hidden && !emphasized ? 'hidden' : 'visible';
    }
  }, -0.5);

  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    useSim.getState().hover(moon.id);
  };
  const onPointerOut = () => {
    if (useSim.getState().hoveredId === moon.id) useSim.getState().hover(null);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useSim.getState().select(moon.id);
  };

  return (
    <group ref={root} visible={false}>
      {/* Gebunden rotierend: die Achsen kommen aus der Bahn, Länge 0° zeigt zum Planeten */}
      <group ref={pole}>
        <mesh ref={body}>
          <sphereGeometry args={[1, 32, 16]} />
          {moon.display.texture ? (
            <TexturedSurface ref={material} texture={moon.display.texture} />
          ) : (
            <meshStandardMaterial
              ref={material}
              color={moon.display.color}
              roughness={1}
              metalness={0}
              transparent
            />
          )}
        </mesh>
      </group>

      <points geometry={marker}>
        <pointsMaterial
          ref={markerMaterial}
          color={moon.display.color}
          size={MARKER_PX * dpr}
          sizeAttenuation={false}
          depthWrite={false}
          transparent
        />
      </points>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: Three.js-Objekt, kein DOM-Element; per Tastatur geht es über die Planetenliste */}
      <mesh ref={hit} onPointerOver={onPointerOver} onPointerOut={onPointerOut} onClick={onClick}>
        <sphereGeometry args={[1, 16, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      <group ref={labelAnchor}>
        {!selected && (
          <Html zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <span
              ref={label}
              className={`block -translate-x-1/2 -translate-y-full rounded px-1.5 py-0.5 text-[11px] whitespace-nowrap ${
                emphasized ? 'bg-black/50 font-semibold text-white' : 'text-white/60'
              }`}
              style={{ visibility: 'hidden' }}
            >
              {moon.name}
            </span>
          </Html>
        )}
      </group>
    </group>
  );
}

function TexturedSurface({
  ref,
  texture,
}: {
  ref: React.Ref<MeshStandardMaterial>;
  texture: string;
}) {
  const map = useColorTexture(texture);
  return <meshStandardMaterial ref={ref} map={map} roughness={1} metalness={0} transparent />;
}
