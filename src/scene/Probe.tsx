import { Html, useCursor } from '@react-three/drei';
import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  type Group,
  Line,
  LineBasicMaterial,
  type Mesh,
  Vector3,
} from 'three';
import type { Feature } from '../data/outer';
import { MAX_UT } from '../sim/clock';
import { probeStart, probeState } from '../sim/probe';
import { simTime, useSim } from '../store';
import { scenePosition } from './layout';
import { placeRelative, solarLabelsVisible, world } from './world';

/** Bis 15 Jahre nach dem Start alle zwei Tage (Vorbeiflüge), danach alle 60 Tage. */
const DENSE_DAYS = 15 * 365.25;
const DENSE_STEP = 2;
const SPARSE_STEP = 60;
/** Punktgröße als Anteil des Kameraabstands: etwa vier Pixel. */
const MARKER_FRACTION = 0.0035;
const HIT_FRACTION = 0.03;
const LABEL_MIN_PX_FROM_SUN = 45;

/** Zeitpunkte und Orte (AE, Ekliptik) der Bahnlinie, vom Start bis zum Ende. */
function samplePath(id: string): { t: Float64Array; au: Float64Array } {
  const start = probeStart(id);
  const times: number[] = [];
  for (let t = start; t < MAX_UT; t += t - start < DENSE_DAYS ? DENSE_STEP : SPARSE_STEP) {
    times.push(t);
  }
  times.push(MAX_UT);
  const au = new Float64Array(times.length * 3);
  const p = { x: 0, y: 0, z: 0 };
  times.forEach((t, k) => {
    probeState(id, t, p);
    au[k * 3] = p.x;
    au[k * 3 + 1] = p.y;
    au[k * 3 + 2] = p.z;
  });
  return { t: Float64Array.from(times), au };
}

/** Letzter Index mit `t[k] <= ut`. */
function lastBefore(t: Float64Array, ut: number): number {
  let lo = 0;
  let hi = t.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((t[mid] ?? 0) <= ut) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * Eine Raumsonde: leuchtender Punkt mit Namen und der Weg seit dem Start. Die Linie
 * endet genau an der Sonde; dafür wird jedes Frame der Punkt hinter der letzten
 * Stützstelle auf die aktuelle Position gesetzt.
 */
export function Probe({ probe }: { probe: Feature }) {
  const root = useRef<Group>(null);
  const marker = useRef<Mesh>(null);
  const hit = useRef<Mesh>(null);
  const label = useRef<HTMLSpanElement>(null);
  const size = useThree((s) => s.size);
  const [hovered, setHovered] = useState(false);
  const selected = useSim((s) => s.selectedId === probe.id);
  useCursor(hovered);

  const path = useMemo(() => samplePath(probe.id), [probe.id]);
  const line = useMemo(() => {
    const count = path.t.length + 1;
    const geometry = new BufferGeometry();
    const position = new BufferAttribute(new Float32Array(count * 3), 3);
    geometry.setAttribute('position', position);
    geometry.setDrawRange(0, 0);
    const material = new LineBasicMaterial({
      color: probe.display.color,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const l = new Line(geometry, material);
    l.frustumCulled = false;
    return l;
  }, [path, probe.display.color]);
  const state = useMemo(
    () => ({
      level: Number.NaN,
      /** Szenenpositionen der Stützstellen beim aktuellen Maßstab. */
      base: new Float32Array(path.t.length * 3),
      /** Index des überschriebenen Punkts. */
      patched: -1,
      screen: { probe: new Vector3(), sun: new Vector3() },
    }),
    [path],
  );

  useEffect(
    () => () => {
      line.geometry.dispose();
      (line.material as LineBasicMaterial).dispose();
    },
    [line],
  );

  useFrame(({ camera }) => {
    const group = root.current;
    const frame = world.bodies.get(probe.id);
    if (!group || !frame) return;
    const ut = simTime.ut;
    const launched = ut >= (path.t[0] ?? Number.POSITIVE_INFINITY);
    group.visible = launched;
    line.visible = launched;
    if (!launched) return;

    const attribute = line.geometry.getAttribute('position') as BufferAttribute;
    const positions = attribute.array as Float32Array;
    if (world.level !== state.level) {
      const au = { x: 0, y: 0, z: 0 };
      const p = { x: 0, y: 0, z: 0 };
      for (let k = 0; k < path.t.length; k++) {
        au.x = path.au[k * 3] ?? 0;
        au.y = path.au[k * 3 + 1] ?? 0;
        au.z = path.au[k * 3 + 2] ?? 0;
        scenePosition(world.level, au, p);
        state.base[k * 3] = p.x;
        state.base[k * 3 + 1] = p.y;
        state.base[k * 3 + 2] = p.z;
      }
      positions.set(state.base);
      state.patched = -1;
      state.level = world.level;
    }

    // Bis zur letzten Stützstelle die Bahn, dahinter die Sonde selbst
    const k = lastBefore(path.t, ut) + 1;
    if (state.patched !== k) {
      if (state.patched >= 0 && state.patched < path.t.length) {
        positions.set(
          state.base.subarray(state.patched * 3, state.patched * 3 + 3),
          state.patched * 3,
        );
      }
      state.patched = k;
    }
    positions[k * 3] = frame.pos.x;
    positions[k * 3 + 1] = frame.pos.y;
    positions[k * 3 + 2] = frame.pos.z;
    attribute.needsUpdate = true;
    line.geometry.setDrawRange(0, k + 1);
    line.position.set(-world.origin.x, -world.origin.y, -world.origin.z);
    const { hoveredId, selectedId } = useSim.getState();
    (line.material as LineBasicMaterial).opacity =
      hoveredId === probe.id || selectedId === probe.id ? 0.8 : 0.22;

    placeRelative(frame.pos, group.position);
    const distance = camera.position.distanceTo(group.position);
    marker.current?.scale.setScalar(distance * MARKER_FRACTION);
    hit.current?.scale.setScalar(distance * HIT_FRACTION);

    if (label.current) {
      state.screen.probe.copy(group.position).project(camera);
      state.screen.sun.set(-world.origin.x, -world.origin.y, -world.origin.z).project(camera);
      const px = Math.hypot(
        ((state.screen.probe.x - state.screen.sun.x) * size.width) / 2,
        ((state.screen.probe.y - state.screen.sun.y) * size.height) / 2,
      );
      label.current.style.visibility =
        px < LABEL_MIN_PX_FROM_SUN || !solarLabelsVisible() ? 'hidden' : 'visible';
    }
  }, -0.5);

  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    useSim.getState().hover(probe.id);
  };
  const onPointerOut = () => {
    setHovered(false);
    if (useSim.getState().hoveredId === probe.id) useSim.getState().hover(null);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useSim.getState().select(probe.id);
  };

  return (
    <>
      <primitive object={line} />
      <group ref={root} visible={false}>
        <mesh ref={marker}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial color={probe.display.color} toneMapped={false} />
        </mesh>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: Three.js-Objekt, kein DOM-Element; per Tastatur geht es über die Liste */}
        <mesh ref={hit} onPointerOver={onPointerOver} onPointerOut={onPointerOut} onClick={onClick}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        {!selected && (
          <Html zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <span
              ref={label}
              className={`block translate-x-2 -translate-y-1/2 rounded px-1.5 py-0.5 text-xs whitespace-nowrap ${
                hovered ? 'bg-black/50 font-semibold text-white' : 'text-white/70'
              }`}
            >
              {probe.name}
            </span>
          </Html>
        )}
      </group>
    </>
  );
}
