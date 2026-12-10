import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Line,
  LineBasicMaterial,
  Points,
  PointsMaterial,
} from 'three';
import { MAX_FRAME_MS } from '../sim/clock';
import { beamFraction } from '../sim/light';
import { beamClock, useSim } from '../store';
import { createGlowTexture } from './glowTexture';
import { scenePosition } from './layout';
import { world } from './world';

/** Heller als 1, damit der Bloom-Effekt die Spitze leuchten lässt. */
const HEAD_COLOR = new Color(2.4, 2.1, 1.6);
const HEAD_PX = 18;
/** So lange bleibt der Strahl nach der Ankunft stehen und blinkt am Ziel. */
const ARRIVAL_SHOW_MS = 4000;

/**
 * Ein Lichtstrahl, der mit Lichtgeschwindigkeit (oder einem Vielfachen) von der Sonne
 * zum gewählten Körper läuft. Er läuft in echter Zeit, nicht im Zeitraffer, und steht
 * bei Pause still. Die Spitze liegt auf der Linie von der Sonne zum Körper; weil jeder
 * Maßstab Abstände nur entlang dieser Linie verändert, stimmt die Richtung immer.
 */
export function LightBeam() {
  const dpr = useThree((s) => s.viewport.dpr);
  const objects = useMemo(() => {
    const lineGeometry = new BufferGeometry();
    lineGeometry.setAttribute('position', new BufferAttribute(new Float32Array(6), 3));
    // Bei additiver Mischung ist Schwarz unsichtbar: Der Strahl wird zur Spitze hin hell
    lineGeometry.setAttribute(
      'color',
      new BufferAttribute(new Float32Array([0.05, 0.04, 0.02, 1.3, 1.15, 0.8]), 3),
    );
    const line = new Line(
      lineGeometry,
      new LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const headGeometry = new BufferGeometry();
    headGeometry.setAttribute('position', new BufferAttribute(new Float32Array(3), 3));
    const headMaterial = new PointsMaterial({
      color: HEAD_COLOR,
      // Rund und weich statt eines Quadrats
      map: createGlowTexture(),
      size: HEAD_PX,
      sizeAttenuation: false,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const head = new Points(headGeometry, headMaterial);
    // Die Lage ändert sich jedes Frame; die Hülle für das Abschneiden wäre immer veraltet
    line.frustumCulled = false;
    head.frustumCulled = false;
    line.visible = false;
    head.visible = false;
    return { line, head, headMaterial, au: { x: 0, y: 0, z: 0 }, pos: { x: 0, y: 0, z: 0 } };
  }, []);

  useEffect(
    () => () => {
      objects.line.geometry.dispose();
      (objects.line.material as LineBasicMaterial).dispose();
      objects.head.geometry.dispose();
      objects.headMaterial.map?.dispose();
      objects.headMaterial.dispose();
    },
    [objects],
  );

  // Nach der Uhr und den Positionen, vor dem Zeichnen
  useFrame((_, delta) => {
    const { beam, playing, stopBeam } = useSim.getState();
    const frame = beam ? world.bodies.get(beam.targetId) : undefined;
    const { line, head, headMaterial, au, pos } = objects;
    if (!beam || !frame) {
      line.visible = false;
      head.visible = false;
      return;
    }
    const r = Math.hypot(frame.au.x, frame.au.y, frame.au.z);
    beamClock.distanceAu = r;
    if (playing && beamClock.arrivedAtMs === null) {
      beamClock.elapsed += Math.min(delta, MAX_FRAME_MS / 1000) * beam.speed;
    }
    const fraction = beamFraction(beamClock.elapsed, r);
    const now = performance.now();
    if (fraction >= 1 && beamClock.arrivedAtMs === null) beamClock.arrivedAtMs = now;
    const sinceArrival = beamClock.arrivedAtMs === null ? null : now - beamClock.arrivedAtMs;
    if (sinceArrival !== null && sinceArrival > ARRIVAL_SHOW_MS) {
      stopBeam();
      return;
    }

    au.x = frame.au.x * fraction;
    au.y = frame.au.y * fraction;
    au.z = frame.au.z * fraction;
    scenePosition(world.level, au, pos);
    const o = world.origin;
    const linePos = line.geometry.attributes.position as BufferAttribute;
    linePos.setXYZ(0, -o.x, -o.y, -o.z);
    linePos.setXYZ(1, pos.x - o.x, pos.y - o.y, pos.z - o.z);
    linePos.needsUpdate = true;
    const headPos = head.geometry.attributes.position as BufferAttribute;
    headPos.setXYZ(0, pos.x - o.x, pos.y - o.y, pos.z - o.z);
    headPos.needsUpdate = true;

    // Am Ziel pulsiert die Spitze zweimal pro Sekunde und blendet dann aus
    const pulse =
      sinceArrival === null
        ? 1
        : (1 + 1.5 * Math.abs(Math.sin((sinceArrival / 1000) * Math.PI * 2))) *
          (1 - sinceArrival / ARRIVAL_SHOW_MS);
    headMaterial.size = HEAD_PX * dpr * Math.max(pulse, 0.2);
    line.visible = true;
    head.visible = true;
  }, -0.4);

  return (
    <>
      <primitive object={objects.line} />
      <primitive object={objects.head} />
    </>
  );
}
