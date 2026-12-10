import { CameraControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type PerspectiveCamera, Vector3 } from 'three';
import { planets } from '../data/bodies';
import type { Vec3 } from '../sim/ephemeris';
import { useSim } from '../store';
import {
  easeInOutCubic,
  FLIGHT_SECONDS,
  focalOffsetY,
  focusDistance,
  overviewDistance,
} from './camera';
import { planetExtent, systemRadius } from './layout';
import { world } from './world';

/** Unterhalb dieser Breite liegt das Infofeld unten (Tailwind `md`). */
const PANEL_AT_BOTTOM_BELOW_PX = 768;
const planetById = new Map(planets.map((p) => [p.id, p]));
const SUN: Vec3 = { x: 0, y: 0, z: 0 };

/**
 * Kamera: Übersicht schräg von oben, nach einer Auswahl ein Anflug zum Körper, der
 * danach verfolgt wird. Ziehen dreht, Mausrad oder zwei Finger zoomen.
 *
 * Die Kamera selbst blickt immer auf den Nullpunkt der Grafik. Beim Anflug wandert
 * stattdessen der schwebende Ursprung (world.ts) vom alten Blickpunkt zur *aktuellen*
 * Position des Körpers. So kommt die Kamera auch bei schnellen Planeten genau an, und
 * der Planet bleibt auch bei echten Größen ruhig im Bild.
 */
export function CameraRig() {
  const controls = useRef<CameraControls>(null);
  const selectedId = useSim((s) => s.selectedId);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const flight = useMemo(
    () => ({ from: { x: 0, y: 0, z: 0 }, startedAt: Number.NEGATIVE_INFINITY, level: 0 }),
    [],
  );
  const target = useMemo(() => new Vector3(), []);

  const aspect = width / height;
  const panelAtBottom = width < PANEL_AT_BOTTOM_BELOW_PX;
  const selected = selectedId ? planetById.get(selectedId) : undefined;

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    // Bisherigen Blickpunkt (etwa nach Verschieben mit rechter Maustaste) in den Ursprung
    // übernehmen. Das Bild bleibt gleich, und die Kamera blickt wieder auf den Nullpunkt.
    c.getTarget(target);
    world.origin.x += target.x;
    world.origin.y += target.y;
    world.origin.z += target.z;
    void c.moveTo(0, 0, 0, false);
    flight.from = { ...world.origin };
    flight.startedAt = performance.now();
    flight.level = world.level;

    if (selected) {
      const extent = planetExtent(selected, world.level);
      const distance = focusDistance(extent, camera.fov, aspect);
      c.minDistance = extent * 1.5;
      void c.dollyTo(distance, true);
      void c.setFocalOffset(0, focalOffsetY(distance, panelAtBottom), 0, true);
    } else {
      void c.dollyTo(overviewDistance(systemRadius(world.level), camera.fov, aspect), true);
      void c.setFocalOffset(0, 0, 0, true);
    }
  }, [selected, aspect, panelAtBottom, camera.fov, flight, target]);

  // Priorität −1,5: nach der Uhr (−2), aber vor dem Update von CameraControls (−1). Sonst
  // hinge die Kamera einen Frame hinterher, und schnelle Planeten liefen aus dem Bild.
  useFrame(() => {
    const c = controls.current;
    if (!c) return;
    const level = world.level;
    const frame = selected ? world.bodies.get(selected.id) : undefined;
    c.minDistance = frame ? frame.extent * 1.5 : world.sunRadius * 1.5;
    c.maxDistance = overviewDistance(systemRadius(level), camera.fov, aspect) * 4;

    // Maßstabswechsel: Abstand im selben Verhältnis mitnehmen, wie der Körper oder das
    // System wächst oder schrumpft. So bleibt der eigene Zoom erhalten.
    if (level !== flight.level) {
      const ratio = selected
        ? planetExtent(selected, level) / planetExtent(selected, flight.level)
        : systemRadius(level) / systemRadius(flight.level);
      const distance = c.distance * ratio;
      void c.dollyTo(distance, false);
      if (selected) void c.setFocalOffset(0, focalOffsetY(distance, panelAtBottom), 0, false);
      flight.level = level;
    }

    const progress = easeInOutCubic((performance.now() - flight.startedAt) / 1000 / FLIGHT_SECONDS);
    const goal = frame?.pos ?? SUN;
    world.origin.x = flight.from.x + (goal.x - flight.from.x) * progress;
    world.origin.y = flight.from.y + (goal.y - flight.from.y) * progress;
    world.origin.z = flight.from.z + (goal.z - flight.from.z) * progress;
  }, -1.5);

  return <CameraControls ref={controls} makeDefault smoothTime={0.35} />;
}
