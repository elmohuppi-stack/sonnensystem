import { CameraControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type PerspectiveCamera, Vector3 } from 'three';
import { planets } from '../data/bodies';
import { simTime, startAngles, useSim } from '../store';
import { easeInOutCubic, FLIGHT_SECONDS, fitDistance, focalOffsetY, focusDistance } from './camera';
import { planetExtent, planetPosition, SYSTEM_RADIUS } from './layout';

/** Unterhalb dieser Breite liegt das Infofeld unten (Tailwind `md`). */
const PANEL_AT_BOTTOM_BELOW_PX = 768;
const planetById = new Map(planets.map((p) => [p.id, p]));

/**
 * Kamera: Übersicht schräg von oben, nach einer Auswahl ein Anflug zum Planeten, der
 * danach starr verfolgt wird. Ziehen dreht, Mausrad oder zwei Finger zoomen.
 *
 * Der Anflug blendet vom alten Blickpunkt zur *aktuellen* Planetenposition über. So
 * kommt die Kamera auch bei schnellen Planeten genau an; eine gedämpfte Verfolgung
 * würde hinterherhängen und den Planeten aus dem Bild verlieren.
 */
export function CameraRig() {
  const controls = useRef<CameraControls>(null);
  const selectedId = useSim((s) => s.selectedId);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const flight = useMemo(() => ({ from: new Vector3(), startedAt: 0 }), []);
  const target = useMemo(() => new Vector3(), []);

  const overview = fitDistance(SYSTEM_RADIUS, camera.fov, width / height) * 0.9;
  const panelAtBottom = width < PANEL_AT_BOTTOM_BELOW_PX;
  const selected = selectedId ? planetById.get(selectedId) : undefined;
  const minDistance = selected ? planetExtent(selected) * 1.5 : 5;

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    c.getTarget(flight.from);
    flight.startedAt = performance.now();
    if (selected) {
      const distance = focusDistance(planetExtent(selected), camera.fov, width / height);
      void c.dollyTo(distance, true);
      void c.setFocalOffset(0, focalOffsetY(distance, panelAtBottom), 0, true);
    } else {
      void c.dollyTo(overview, true);
      void c.setFocalOffset(0, 0, 0, true);
    }
  }, [selected, overview, panelAtBottom, flight, camera.fov, width, height]);

  // Priorität −1,5: nach der Uhr (−2), aber vor dem Update von CameraControls (−1). Sonst
  // hinge die Kamera einen Frame hinterher, und schnelle Planeten liefen aus dem Bild.
  useFrame(() => {
    const c = controls.current;
    if (!c) return;
    const progress = easeInOutCubic((performance.now() - flight.startedAt) / 1000 / FLIGHT_SECONDS);
    if (selected) {
      planetPosition(selected, startAngles.get(selected.id) ?? 0, simTime.days, target);
    } else if (progress < 1) {
      target.set(0, 0, 0);
    } else {
      return; // Übersicht erreicht: Die Kamera gehört dem Nutzer.
    }
    target.lerpVectors(flight.from, target, progress);
    void c.moveTo(target.x, target.y, target.z, false);
  }, -1.5);

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={minDistance}
      maxDistance={400}
      smoothTime={0.35}
    />
  );
}
