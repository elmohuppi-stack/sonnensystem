import { CameraControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { type PerspectiveCamera, Spherical, Vector3 } from 'three';
import { MILKY_WAY_ID } from '../data/milkyWay';
import { featureById } from '../data/outer';
import { eclipticToScene, type Vec3 } from '../sim/ephemeris';
import { GALACTIC_NORTH, GALAXY_VIEW } from '../sim/galaxy';
import { LOCAL_GROUP_VIEW } from '../sim/localGroup';
import { type Stage, simTime, useSim } from '../store';
import {
  easeInOutCubic,
  FLIGHT_SECONDS,
  focalOffsetY,
  focusDistance,
  overviewDistance,
} from './camera';
import { ionTailScene } from './cometView';
import { bodyExtent, findBody, systemRadius } from './layout';
import { featureExtent, stageRadius } from './outerLayout';
import { LOCAL_GROUP_CENTER_ID, world } from './world';

/** Unterhalb dieser Breite liegt das Infofeld unten (Tailwind `md`). */
const PANEL_AT_BOTTOM_BELOW_PX = 768;
const SUN: Vec3 = { x: 0, y: 0, z: 0 };
/** Blickrichtung auf die Milchstraße in Szenenachsen, vom Zentrum zur Kamera. */
const GALAXY_VIEW_SCENE = eclipticToScene(GALAXY_VIEW);
const LOCAL_GROUP_VIEW_SCENE = eclipticToScene(LOCAL_GROUP_VIEW);
/** Mitte der Übersicht, wenn es nicht die Sonne ist. */
const STAGE_CENTER: Partial<Record<Stage, string>> = {
  galaxis: MILKY_WAY_ID,
  gruppe: LOCAL_GROUP_CENTER_ID,
};
/**
 * „Oben“ der Kamera: sonst der Nordpol der Ekliptik, bei der Milchstraße ihr eigener.
 * Dann liegt die Scheibe gerade im Bild, und Ziehen dreht um ihre Achse.
 */
const ECLIPTIC_UP = new Vector3(0, 1, 0);
/** Blickrichtung beim Start (SolarCanvas): schräg von oben auf die Ekliptik. */
const START_VIEW: Vec3 = { x: 0, y: 70 / Math.hypot(70, 50), z: 50 / Math.hypot(70, 50) };
const GALACTIC_UP = (() => {
  const n = eclipticToScene(GALACTIC_NORTH);
  return new Vector3(n.x, n.y, n.z);
})();
/** Während der Tour kreist die Kamera so langsam um den Körper: einmal in gut zwei Minuten. */
const TOUR_SPIN_RAD_PER_S = 0.05;
/** So lange nach dem letzten eigenen Drehen oder Zoomen bleibt die Kamera stehen. */
const TOUR_SPIN_PAUSE_MS = 5000;
const REDUCED_MOTION =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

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
  const focusRequest = useSim((s) => s.focusRequest);
  const touring = useSim((s) => s.tourStop !== null);
  const stage = useSim((s) => s.stage);
  const userAt = useRef(Number.NEGATIVE_INFINITY);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const flight = useMemo(
    () => ({ from: { x: 0, y: 0, z: 0 }, startedAt: Number.NEGATIVE_INFINITY, level: 0 }),
    [],
  );
  const target = useMemo(() => new Vector3(), []);
  const scratch = useMemo(() => ({ spherical: new Spherical(), offset: new Vector3() }), []);

  const aspect = width / height;
  const panelAtBottom = width < PANEL_AT_BOTTOM_BELOW_PX;
  const selected = selectedId ? findBody(selectedId) : undefined;
  const feature = selectedId ? featureById.get(selectedId) : undefined;

  // biome-ignore lint/correctness/useExhaustiveDependencies: focusRequest löst das Neuausrichten aus, ohne gelesen zu werden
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
    const up = stage === 'galaxis' || stage === 'gruppe' ? GALACTIC_UP : ECLIPTIC_UP;
    // Zurück von der Milchstraße: wieder aus der gewohnten Richtung, sonst läge das
    // Sonnensystem schief im Bild
    let view: Vec3 | undefined;
    if (!camera.up.equals(up)) {
      camera.up.copy(up);
      c.updateCameraUp();
      if (up === ECLIPTIC_UP) view = START_VIEW;
    }
    const approach = (distance: number) =>
      view ? lookFrom(c, view, distance) : void c.dollyTo(distance, true);
    flight.from = { ...world.origin };
    flight.startedAt = performance.now();
    flight.level = world.level;

    if (selected) {
      const extent = bodyExtent(selected, world.level);
      c.minDistance = extent * 1.5;
      // Ein Komet mit Schweif kommt ganz ins Bild, von der Seite gesehen
      const tail =
        selected.kind === 'comet' ? ionTailScene(selected.id, simTime.ut, world.level) : undefined;
      if (tail && tail.length > extent * 4) {
        const distance = focusDistance(tail.length * 0.5, camera.fov, aspect);
        const { x, y, z } = sideView(tail.dir);
        void c.setLookAt(x * distance, y * distance, z * distance, 0, 0, 0, true);
        void c.setFocalOffset(0, focalOffsetY(distance, panelAtBottom), 0, true);
      } else {
        const distance = focusDistance(extent, camera.fov, aspect);
        approach(distance);
        void c.setFocalOffset(0, focalOffsetY(distance, panelAtBottom), 0, true);
      }
    } else if (feature) {
      const distance = focusDistance(featureExtent(feature, world.level), camera.fov, aspect);
      const pos = world.bodies.get(feature.id)?.pos;
      if (feature.id === MILKY_WAY_ID) {
        lookFrom(c, GALAXY_VIEW_SCENE, distance);
      } else if (feature.kind === 'galaxy' && pos) {
        // Eine andere Galaxie so, wie wir sie von hier aus sehen
        const r = Math.hypot(pos.x, pos.y, pos.z) || 1;
        lookFrom(c, { x: -pos.x / r, y: -pos.y / r, z: -pos.z / r }, distance);
      } else if (feature.kind === 'probe' && pos) {
        // Quer zur Linie von der Sonne: So sieht man, ob die Sonde schon draußen ist
        const { x, y, z } = probeView(pos);
        void c.setLookAt(x * distance, y * distance, z * distance, 0, 0, 0, true);
      } else {
        // Heliosphäre oder Oortsche Wolke: von weit draußen, die Sonne in der Mitte
        approach(distance);
      }
      void c.setFocalOffset(0, focalOffsetY(distance, panelAtBottom), 0, true);
    } else {
      const distance = overviewDistance(stageRadius(stage, world.level), camera.fov, aspect);
      // Die Milchstraße liegt schräg zur Ekliptik: von oben auf ihre Scheibe sehen
      if (stage === 'galaxis') lookFrom(c, GALAXY_VIEW_SCENE, distance);
      else if (stage === 'gruppe') lookFrom(c, LOCAL_GROUP_VIEW_SCENE, distance);
      else approach(distance);
      void c.setFocalOffset(0, 0, 0, true);
    }
  }, [selected, feature, stage, focusRequest, aspect, panelAtBottom, camera.fov, flight, target]);

  // Eigenes Drehen oder Zoomen merken: Dann hält das Kreisen der Tour kurz an
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const onControl = () => {
      userAt.current = performance.now();
    };
    c.addEventListener('control', onControl);
    return () => c.removeEventListener('control', onControl);
  }, []);

  // Priorität −1,5: nach der Uhr (−2), aber vor dem Update von CameraControls (−1). Sonst
  // hinge die Kamera einen Frame hinterher, und schnelle Planeten liefen aus dem Bild.
  useFrame((_, delta) => {
    const c = controls.current;
    if (!c) return;
    const level = world.level;
    if (touring && !REDUCED_MOTION && performance.now() - userAt.current > TOUR_SPIN_PAUSE_MS) {
      void c.rotate(Math.min(delta, 0.1) * TOUR_SPIN_RAD_PER_S, 0, false);
    }
    const frame = selectedId ? world.bodies.get(selectedId) : undefined;
    // Sonden haben keine Größe; man kommt bis auf den Punkt heran
    c.minDistance =
      feature?.kind === 'probe' ? 0.01 : frame ? frame.extent * 1.5 : world.sunRadius * 1.5;
    // Herauszoomen bis zur ganzen Milchstraße
    c.maxDistance = Math.max(
      overviewDistance(systemRadius(level), camera.fov, aspect) * 4,
      overviewDistance(stageRadius('gruppe', level), camera.fov, aspect) * 1.5,
    );
    world.view.distance = c.distance;
    world.view.fovDeg = camera.fov;
    world.view.heightPx = height;

    // Maßstabswechsel: Abstand im selben Verhältnis mitnehmen, wie der Körper oder das
    // System wächst oder schrumpft. So bleibt der eigene Zoom erhalten. Aktueller Abstand
    // und Ziel werden getrennt skaliert: Ein Anflug, der gerade läuft (etwa weil mit dem
    // Maßstab zugleich ein Körper gewählt wurde), läuft so weiter und bricht nicht ab.
    if (level !== flight.level) {
      const ratio = selected
        ? bodyExtent(selected, level) / bodyExtent(selected, flight.level)
        : feature
          ? featureExtent(feature, level) / featureExtent(feature, flight.level)
          : stageRadius(stage, level) / stageRadius(stage, flight.level);
      const end = c.getSpherical(scratch.spherical, true).radius * ratio;
      const now = c.distance * ratio;
      c.getFocalOffset(scratch.offset, false).multiplyScalar(ratio);
      void c.dollyTo(now, false);
      void c.setFocalOffset(scratch.offset.x, scratch.offset.y, scratch.offset.z, false);
      if (Math.abs(end - now) > now * 1e-6) void c.dollyTo(end, true);
      if (selected || feature) {
        void c.setFocalOffset(0, focalOffsetY(end, panelAtBottom), 0, true);
      }
      flight.level = level;
    }

    const progress = easeInOutCubic((performance.now() - flight.startedAt) / 1000 / FLIGHT_SECONDS);
    // Die Übersichten von Milchstraße und Lokaler Gruppe blicken auf deren Mitte, alle
    // anderen auf die Sonne
    const center = STAGE_CENTER[stage];
    const goal = frame?.pos ?? (center ? world.bodies.get(center)?.pos : undefined) ?? SUN;
    world.origin.x = flight.from.x + (goal.x - flight.from.x) * progress;
    world.origin.y = flight.from.y + (goal.y - flight.from.y) * progress;
    world.origin.z = flight.from.z + (goal.z - flight.from.z) * progress;
  }, -1.5);

  return <CameraControls ref={controls} makeDefault smoothTime={0.35} />;
}

/** Kamera aus Richtung `dir` (Einheitsvektor) im Abstand `distance` auf den Nullpunkt. */
function lookFrom(c: CameraControls, dir: Vec3, distance: number) {
  void c.setLookAt(dir.x * distance, dir.y * distance, dir.z * distance, 0, 0, 0, true);
}

/**
 * Blickrichtung (vom Ziel zur Kamera) bei einer Sonde: senkrecht zur Linie von der
 * Sonne, möglichst von oben, und ein wenig von außen, mit der Heliosphäre dahinter.
 */
function probeView(pos: Vec3): Vec3 {
  const r = Math.hypot(pos.x, pos.y, pos.z);
  if (r === 0) return { x: 0, y: 1, z: 0 };
  const rx = pos.x / r;
  const ry = pos.y / r;
  const rz = pos.z / r;
  // „Oben“ ohne den Anteil entlang der Linie
  let vx = -ry * rx;
  let vy = 1 - ry * ry;
  let vz = -ry * rz;
  if (Math.hypot(vx, vy, vz) < 1e-6) {
    vx = 1;
    vy = 0;
    vz = 0;
  }
  const v = { x: vx + 0.3 * rx, y: vy + 0.3 * ry, z: vz + 0.3 * rz };
  const l = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

/**
 * Blickrichtung (vom Ziel zur Kamera) senkrecht zum Schweif und etwas von oben, damit
 * er in voller Länge zu sehen ist.
 */
function sideView(dir: Vec3): Vec3 {
  // Senkrecht zu Schweif und Szenen-Oben (+y); liegt der Schweif senkrecht, nimm +x
  let sx = -dir.z;
  let sz = dir.x;
  if (Math.hypot(sx, sz) < 1e-6) {
    sx = 1;
    sz = 0;
  }
  const v = { x: sx, y: 0.6 * Math.hypot(sx, sz), z: sz };
  const l = Math.hypot(v.x, v.y, v.z);
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}
