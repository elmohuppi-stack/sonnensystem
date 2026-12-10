import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type Group,
  ShaderMaterial,
  Vector3,
} from 'three';
import { NEAR_STARS } from '../data/nearStars';
import { namedStars } from '../data/stars';
import { SUN_COLOR } from '../data/sunInfo';
import { eclipticToScene } from '../sim/ephemeris';
import { starRgb } from '../sim/starColor';
import { useSim } from '../store';
import { sceneUnitsPerLy } from './layout';
import { smoothstep } from './smoothstep';
import { world } from './world';

/** Ab dieser Entfernung der Kamera von der Sonne (Lichtjahre) erscheinen die Sterne … */
const STARS_FADE_IN_LY: readonly [number, number] = [0.15, 1];
/** Abstandsringe in der Ekliptik, in Lichtjahren. */
const RINGS_LY = [10, 25, 50] as const;
const RING_SEGMENTS = 128;

interface LabelSpec {
  id: string;
  name: string;
  color: string;
  /** Ort in der Gruppe, also in Lichtjahren mit Szenenachsen. */
  local: Vector3;
  /** Geschätzte Breite in Pixeln, für das Entflechten. */
  widthPx: number;
}

/**
 * Wichtigere Namen zuerst: Liegen zwei Namen übereinander, bleibt der vordere stehen.
 * Danach die übrigen Sterne nach Entfernung.
 */
const LABEL_PRIORITY = ['sun', 'alpha-cen-a', 'proxima', 'sirius', 'vega', 'arcturus'];

function labelSpec(
  id: string,
  name: string,
  color: string,
  ly: { x: number; y: number; z: number },
) {
  const p = eclipticToScene(ly);
  return { id, name, color, local: new Vector3(p.x, p.y, p.z), widthPx: name.length * 6.2 + 14 };
}

const LABELS: readonly LabelSpec[] = [
  labelSpec('sun', 'Sonne', SUN_COLOR, { x: 0, y: 0, z: 0 }),
  ...namedStars.map((s) => labelSpec(s.id, s.name, s.display.color, s.ly)),
].sort((a, b) => {
  const rank = (id: string) => {
    const k = LABEL_PRIORITY.indexOf(id);
    return k < 0 ? LABEL_PRIORITY.length : k;
  };
  return rank(a.id) - rank(b.id);
});

/** Rechteck auf dem Bildschirm: links, oben, rechts, unten in Pixeln. */
type Rect = [number, number, number, number];

/** Halbe Höhe eines Namens in Pixeln und Abstand zum Stern. */
const LABEL_HALF_HEIGHT_PX = 9;
const LABEL_OFFSET_PX = 8;
/** Halbe Breite von „25 Lichtjahre“ in 10 px Schrift. */
const RING_LABEL_HALF_WIDTH_PX = 34;

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float uPixelRatio;
  attribute vec3 aColor;
  attribute float aSize;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio;
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uOpacity;
  varying vec3 vColor;

  void main() {
    // Heller Kern mit weichem Schein
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float core = 1.0 - smoothstep(0.0, 0.45, r);
    float glow = pow(1.0 - r, 2.0) * 0.6;
    gl_FragColor = vec4(vColor * (core + glow), uOpacity);
    #include <logdepthbuf_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Punktgröße in Pixeln aus der absoluten Helligkeit: Leuchtkräftige Sterne wie Arktur
 * sind groß, Rote Zwerge wie Proxima klein, aber noch zu sehen.
 */
function pointSize(absMag: number): number {
  return Math.min(Math.max(1.6 + (9 - absMag) * 0.42, 1.4), 8);
}

/** Leuchtkraft als Helligkeit der Farbe: Rote Zwerge glimmen nur. */
function brightness(absMag: number): number {
  return Math.min(Math.max(0.45 + (11 - absMag) * 0.09, 0.35), 1.6);
}

function useStarGeometry() {
  const geometry = useMemo(() => {
    const n = NEAR_STARS.length;
    const position = new Float32Array(n * 3);
    const color = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const scene = { x: 0, y: 0, z: 0 };
    NEAR_STARS.forEach(([x, y, z, absMag, bv], i) => {
      eclipticToScene({ x, y, z }, scene);
      position.set([scene.x, scene.y, scene.z], i * 3);
      const k = brightness(absMag);
      const [r, g, b] = starRgb(bv);
      color.set([r * k, g * k, b * k], i * 3);
      size[i] = pointSize(absMag);
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('aColor', new BufferAttribute(color, 3));
    g.setAttribute('aSize', new BufferAttribute(size, 1));
    g.computeBoundingSphere();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

function useRingGeometry() {
  const geometry = useMemo(() => {
    const points: number[] = [];
    for (const r of RINGS_LY) {
      for (let k = 0; k < RING_SEGMENTS; k++) {
        for (const j of [k, k + 1]) {
          const a = (j / RING_SEGMENTS) * Math.PI * 2;
          points.push(r * Math.cos(a), 0, r * Math.sin(a));
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

/**
 * Die Sterne im Umkreis von 50 Lichtjahren an ihrem echten Ort (HYG-Katalog). Sie
 * erscheinen, sobald die Kamera die Oortsche Wolke hinter sich lässt; vorher zeigt das
 * Panorama des Sternhimmels dieselben Sterne, von der Erde aus gesehen.
 */
export function NearStars() {
  const root = useRef<Group>(null);
  const ringLabels = useRef<HTMLDivElement[]>([]);
  const starLabels = useRef(new Map<string, HTMLDivElement>());
  const scratch = useMemo(() => ({ v: new Vector3(), placed: [] as Rect[] }), []);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const selectedId = useSim((s) => s.selectedId);
  const stars = useStarGeometry();
  const rings = useRingGeometry();
  const uniforms = useMemo(() => ({ uPixelRatio: { value: 1 }, uOpacity: { value: 0 } }), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [uniforms],
  );
  useEffect(() => () => material.dispose(), [material]);
  const ringMaterial = useRef<{ opacity: number }>(null);

  // Priorität −0,4: nach der Kamera (−1), damit der Abstand zur Sonne für diesen Frame gilt
  useFrame(({ camera }) => {
    const group = root.current;
    if (!group) return;
    const perLy = sceneUnitsPerLy(world.level);
    group.position.set(-world.origin.x, -world.origin.y, -world.origin.z);
    group.scale.setScalar(perLy);

    const p = camera.position;
    const fromSun = Math.hypot(p.x + world.origin.x, p.y + world.origin.y, p.z + world.origin.z);
    world.view.sunDistanceLy = fromSun / perLy;
    const opacity = smoothstep(world.view.sunDistanceLy, STARS_FADE_IN_LY[0], STARS_FADE_IN_LY[1]);
    uniforms.uOpacity.value = opacity;
    uniforms.uPixelRatio.value = dpr;
    if (ringMaterial.current) ringMaterial.current.opacity = opacity * 0.18;
    group.visible = opacity > 0.001;
    const visible = opacity > 0.5;

    // Namen entflechten: auf den Bildschirm projizieren, wer einen wichtigeren
    // überdeckt, bleibt aus. Der gewählte Stern geht allen vor.
    group.updateMatrixWorld();
    const { v, placed } = scratch;
    placed.length = 0;
    const selected = useSim.getState().selectedId;
    const ordered = selected
      ? [...LABELS].sort((a, b) => +(b.id === selected) - +(a.id === selected))
      : LABELS;
    for (const spec of ordered) {
      const el = starLabels.current.get(spec.id);
      if (!el) continue;
      if (!visible) {
        setVisible(el, false);
        continue;
      }
      v.copy(spec.local).applyMatrix4(group.matrixWorld).project(camera);
      const x = ((v.x + 1) / 2) * size.width + LABEL_OFFSET_PX;
      const y = ((1 - v.y) / 2) * size.height;
      const rect: Rect = [x, y - LABEL_HALF_HEIGHT_PX, x + spec.widthPx, y + LABEL_HALF_HEIGHT_PX];
      const onScreen = v.z < 1 && x < size.width && rect[2] > 0 && y > 0 && y < size.height;
      const free = onScreen && placed.every((r) => !overlaps(r, rect));
      if (free) placed.push(rect);
      setVisible(el, free);
    }
    // Die Ringe zuletzt: Ihre Beschriftung weicht jedem Sternnamen
    RINGS_LY.forEach((r, k) => {
      const el = ringLabels.current[k];
      if (!el) return;
      v.set(r, 0, 0).applyMatrix4(group.matrixWorld).project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const rect: Rect = [
        x - RING_LABEL_HALF_WIDTH_PX,
        y,
        x + RING_LABEL_HALF_WIDTH_PX,
        y + 2 * LABEL_HALF_HEIGHT_PX,
      ];
      const onScreen = v.z < 1 && rect[0] > 0 && rect[2] < size.width && y < size.height;
      setVisible(el, visible && onScreen && placed.every((p) => !overlaps(p, rect)));
    });
  }, -0.4);

  const select = (id: string) => useSim.getState().select(id);

  return (
    <group ref={root} visible={false}>
      <points geometry={stars} material={material} frustumCulled={false} />
      <lineSegments geometry={rings} frustumCulled={false}>
        <lineBasicMaterial ref={ringMaterial} color="#7fa8ff" transparent depthWrite={false} />
      </lineSegments>
      {RINGS_LY.map((r, k) => (
        <group key={r} position={[r, 0, 0]}>
          <Html zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
            <div
              ref={(el) => {
                if (el) ringLabels.current[k] = el;
              }}
              className="-translate-x-1/2 text-[10px] whitespace-nowrap text-blue-200/50"
            >
              {r} Lichtjahre
            </div>
          </Html>
        </group>
      ))}
      {LABELS.map((spec) => (
        <StarLabel
          key={spec.id}
          position={spec.local}
          name={spec.name}
          color={spec.color}
          emphasized={spec.id === selectedId || spec.id === 'sun'}
          onSelect={() => select(spec.id)}
          refCallback={(el) => {
            starLabels.current.set(spec.id, el);
          }}
        />
      ))}
    </group>
  );
}

function setVisible(el: HTMLElement, visible: boolean) {
  const value = visible ? 'visible' : 'hidden';
  if (el.style.visibility !== value) el.style.visibility = value;
}

function overlaps(a: Rect, b: Rect): boolean {
  return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
}

function StarLabel({
  position,
  name,
  color,
  emphasized,
  onSelect,
  refCallback,
}: {
  position: Vector3;
  name: string;
  color: string;
  emphasized: boolean;
  onSelect: () => void;
  refCallback: (el: HTMLDivElement) => void;
}) {
  return (
    <group position={position}>
      <Html zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
        <div
          ref={(el) => {
            if (el) refCallback(el);
          }}
          style={{ visibility: 'hidden' }}
        >
          <button
            type="button"
            onClick={onSelect}
            className={`pointer-events-auto block translate-x-2 -translate-y-1/2 rounded px-1 text-[11px] whitespace-nowrap transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400 ${
              emphasized ? 'bg-black/50 font-semibold text-white' : 'text-white/75'
            }`}
            style={{ borderLeft: `2px solid ${color}` }}
          >
            {name}
          </button>
        </div>
      </Html>
    </group>
  );
}
