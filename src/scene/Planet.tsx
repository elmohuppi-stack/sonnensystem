import { Html, useCursor } from '@react-three/drei';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferGeometry, Float32BufferAttribute, type Group, type Mesh, Vector3 } from 'three';
import type { HelioBody } from '../data/bodies';
import { useSim } from '../store';
import { EarthLayers } from './Earth';
import { Ring } from './Ring';
import { createRingShadow } from './ringShadow';
import { Surface } from './Surface';
import { createSpinner } from './spin';
import { placeRelative, solarLabelsVisible, world } from './world';

/** Trefferfläche: mindestens dieser Anteil des Kameraabstands, also ein paar Pixel. */
const HIT_FRACTION = 0.03;
/** Punkt in Planetenfarbe, sichtbar auch wenn der Planet kleiner als ein Pixel ist. */
const MARKER_PX = 3;
/**
 * Dauerhafte Namen weichen, solange der Planet im Bild so nah an der Sonne steht. Sonst
 * überdecken sich bei echten Abständen die Namen der inneren Planeten.
 */
const LABEL_MIN_PX_FROM_SUN = 45;

/** Ein Punkt im Ursprung, für die Markierung. */
export function useMarkerGeometry() {
  return useMemo(
    () => new BufferGeometry().setAttribute('position', new Float32BufferAttribute([0, 0, 0], 3)),
    [],
  );
}

export function Planet({ planet }: { planet: HelioBody }) {
  const root = useRef<Group>(null);
  const pole = useRef<Group>(null);
  const body = useRef<Mesh>(null);
  const hit = useRef<Mesh>(null);
  const labelAnchor = useRef<Group>(null);
  const label = useRef<HTMLSpanElement>(null);
  const screen = useMemo(() => ({ planet: new Vector3(), sun: new Vector3() }), []);
  const hovered = useSim((s) => s.hoveredId === planet.id);
  const selected = useSim((s) => s.selectedId === planet.id);
  const alwaysLabel = useSim((s) => s.scaleMode !== 'schoen');
  const dpr = useThree((s) => s.viewport.dpr);
  const size = useThree((s) => s.size);
  const marker = useMarkerGeometry();
  const spin = useMemo(
    () => createSpinner(planet.id, planet.rotationPeriodHours),
    [planet.id, planet.rotationPeriodHours],
  );
  const [ex, ey, polar] = planet.display.shape ?? [1, 1, 1];
  const shape: [number, number, number] = [ex, polar, ey];
  const ring = planet.display.ring;
  // Gemeinsam für Kugel und Ring: Der Ring trägt seine Karte ein, die Kugel liest sie
  // für den Schatten. Abhängig von den Zahlen, nicht vom (jedes Mal neuen) shape-Array.
  const ringShadow = useMemo(
    () => (ring ? createRingShadow(ring, [ex, polar, ey]) : null),
    [ring, ex, polar, ey],
  );
  useCursor(hovered);
  // Der ausgewählte Körper braucht keinen Namen im Bild; das Infofeld nennt ihn.
  const emphasized = hovered && !selected;
  const showLabel = emphasized || (alwaysLabel && !selected);

  // Priorität −0,5: nach Uhr und Kamera, aber vor den Namensschildern (Html, Priorität 0).
  // Sonst stünde der Name bei schnellen Monden einen Frame hinter dem Körper.
  useFrame(({ camera }, delta) => {
    const frame = world.bodies.get(planet.id);
    if (!frame || !root.current || !pole.current || !body.current) return;
    placeRelative(frame.pos, root.current.position);
    pole.current.scale.setScalar(frame.radius);
    spin(pole.current, body.current, delta);
    const distance = camera.position.distanceTo(root.current.position);
    hit.current?.scale.setScalar(Math.max(frame.extent * 1.3, distance * HIT_FRACTION));
    labelAnchor.current?.position.set(0, frame.extent, 0);

    if (label.current) {
      let crowded = false;
      if (!emphasized) {
        screen.planet.copy(root.current.position).project(camera);
        screen.sun.set(-world.origin.x, -world.origin.y, -world.origin.z).project(camera);
        const px = Math.hypot(
          ((screen.planet.x - screen.sun.x) * size.width) / 2,
          ((screen.planet.y - screen.sun.y) * size.height) / 2,
        );
        crowded = px < LABEL_MIN_PX_FROM_SUN;
      }
      label.current.style.visibility = crowded || !solarLabelsVisible() ? 'hidden' : 'visible';
    }
  }, -0.5);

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
    <group ref={root}>
      {/* Echte Lage der Drehachse, Größe je nach Maßstab; Kugel und Ring haben Radius 1 */}
      <group ref={pole}>
        {/* Unförmige Körper wie Haumea: lange Achse am Äquator, sie dreht sich mit */}
        <mesh ref={body} scale={shape}>
          {planet.id === 'earth' ? (
            <>
              <sphereGeometry args={[1, 96, 48]} />
              <EarthLayers />
            </>
          ) : (
            <>
              <sphereGeometry args={[1, 48, 24]} />
              <Surface
                texture={planet.display.texture}
                color={planet.display.surfaceColor ?? planet.display.color}
                ringShadow={ringShadow}
              />
            </>
          )}
        </mesh>
        {ring && <Ring ring={ring} planetRadius={1} body={body} ringShadow={ringShadow} />}
      </group>

      <points geometry={marker}>
        <pointsMaterial
          color={planet.display.color}
          size={MARKER_PX * dpr}
          sizeAttenuation={false}
          depthWrite={false}
        />
      </points>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: Three.js-Objekt, kein DOM-Element; per Tastatur geht es über die Planetenliste */}
      <mesh ref={hit} onPointerOver={onPointerOver} onPointerOut={onPointerOut} onClick={onClick}>
        <sphereGeometry args={[1, 16, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      <group ref={labelAnchor}>
        {showLabel && (
          <Html zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <span
              ref={label}
              className={`block -translate-x-1/2 -translate-y-full rounded px-1.5 py-0.5 text-xs whitespace-nowrap ${
                emphasized ? 'bg-black/50 font-semibold text-white' : 'text-white/70'
              }`}
            >
              {planet.name}
            </span>
          </Html>
        )}
      </group>
    </group>
  );
}
