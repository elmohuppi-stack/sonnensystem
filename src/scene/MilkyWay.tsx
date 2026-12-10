import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type Group,
  Matrix4,
  ShaderMaterial,
  Vector3,
} from 'three';
import { ARMS, LY_PER_KPC, MILKY_WAY_ID, R0_KPC } from '../data/milkyWay';
import { SUN_COLOR } from '../data/sunInfo';
import { eclipticToScene, type Vec3 } from '../sim/ephemeris';
import { armLabelPoint, galacticToEcliptic, generateGalaxy } from '../sim/galaxy';
import { useSim } from '../store';
import { overlaps, projectToScreen, type Rect, setVisible } from './labelLayout';
import { sceneUnitsPerLy } from './layout';
import { smoothstep } from './smoothstep';
import { world } from './world';

/** Ab dieser Entfernung der Kamera von der Sonne (Lichtjahre) erscheint die Milchstraße. */
const FADE_IN_LY: readonly [number, number] = [1500, 8000];
/** Punkte im Modell; auf schwächeren Geräten die Hälfte. */
const POINTS_HIGH = 140_000;
const POINTS_LOW = 70_000;

/** Wo der Name eines Arms steht: Winkel β am Zentrum, im vermessenen Bereich. */
const ARM_LABEL_BETA: Record<string, number> = {
  norma: 40,
  scutum: -20,
  sagittarius: 70,
  local: 25,
  perseus: 100,
  outer: 40,
};

interface LabelSpec {
  id: string;
  /** Ort in der Gruppe, heliozentrisch galaktisch in kpc. */
  local: Vector3;
  widthPx: number;
}

const ARM_LABELS: readonly (LabelSpec & { name: string })[] = ARMS.map((arm) => {
  const p = armLabelPoint(arm, ARM_LABEL_BETA[arm.id] ?? 0, { x: 0, y: 0, z: 0 });
  return {
    id: arm.id,
    name: arm.name,
    local: new Vector3(p.x, p.y, p.z),
    widthPx: arm.name.length * 6 + 8,
  };
});

/** Sonne und Zentrum gehen den Armen vor. */
const SUN_LABEL: LabelSpec = { id: 'sun', local: new Vector3(0, 0, 0), widthPx: 120 };
const CENTER_LABEL: LabelSpec = {
  id: 'center',
  local: new Vector3(R0_KPC, 0, 0),
  widthPx: 150,
};

/** Galaktische Achsen in Szenenachsen: Spalten der Drehung. */
const AXES: readonly Vec3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
].map((v) => eclipticToScene(galacticToEcliptic(v)));

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  // Pixel pro kpc in der Entfernung 1 und kleinste Punktgröße in Pixeln
  uniform float uPointScale;
  uniform float uMinPx;
  attribute vec3 aColor;
  attribute float aSize;
  varying vec3 vColor;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float px = aSize * uPointScale / max(-mv.z, 1e-6);
    gl_PointSize = max(px, uMinPx);
    // Ein Fleck, der kleiner wäre als die kleinste Größe, wird dunkler statt kleiner:
    // gleiche Lichtmenge. Einzelne Sterne (unter 0,05 kpc) bleiben hell.
    float dim = min(px * px / (uMinPx * uMinPx), 1.0);
    vColor = aColor * mix(dim, 1.0, step(aSize, 0.05));
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uOpacity;
  varying vec3 vColor;

  void main() {
    // Weicher Fleck: Viele übereinander ergeben das Leuchten der Scheibe
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float a = exp(-r * r * 3.5);
    gl_FragColor = vec4(vColor * a * uOpacity, 1.0);
    #include <logdepthbuf_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function useGalaxyGeometry(count: number) {
  const geometry = useMemo(() => {
    const { positions, colors, sizes } = generateGalaxy(count);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(positions, 3));
    g.setAttribute('aColor', new BufferAttribute(colors, 3));
    g.setAttribute('aSize', new BufferAttribute(sizes, 1));
    g.computeBoundingSphere();
    return g;
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
}

/**
 * Die Milchstraße als Modell nach Messungen: Spiralarme nach Reid u. a. 2019, Balken,
 * Bulge und Scheibe als Punktwolke, dazu die Namen der Arme, das Zentrum und die Sonne.
 * Sie erscheint, wenn die Kamera weit hinter den Nachbarsternen steht.
 */
export function MilkyWay() {
  const root = useRef<Group>(null);
  const labels = useRef(new Map<string, HTMLDivElement>());
  const quality = useSim((s) => s.quality);
  const geometry = useGalaxyGeometry(quality === 'high' ? POINTS_HIGH : POINTS_LOW);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const scratch = useMemo(() => ({ v: new Vector3(), m: new Matrix4(), placed: [] as Rect[] }), []);
  const uniforms = useMemo(
    () => ({ uPointScale: { value: 1 }, uMinPx: { value: 1.5 }, uOpacity: { value: 0 } }),
    [],
  );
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

  // Nach NearStars (−0,4), das den Abstand der Kamera zur Sonne rechnet
  useFrame(({ camera }) => {
    const group = root.current;
    if (!group) return;
    const opacity = smoothstep(world.view.sunDistanceLy, FADE_IN_LY[0], FADE_IN_LY[1]);
    group.visible = opacity > 0.001;
    uniforms.uOpacity.value = opacity;
    if (!group.visible) {
      for (const el of labels.current.values()) setVisible(el, false);
      return;
    }

    // Galaktisch in kpc → Szene: drehen, auf Lichtjahre und Szeneneinheiten strecken
    const k = LY_PER_KPC * sceneUnitsPerLy(world.level);
    const [x, y, z] = AXES as [Vec3, Vec3, Vec3];
    group.matrix.set(
      x.x * k,
      y.x * k,
      z.x * k,
      -world.origin.x,
      x.y * k,
      y.y * k,
      z.y * k,
      -world.origin.y,
      x.z * k,
      y.z * k,
      z.z * k,
      -world.origin.z,
      0,
      0,
      0,
      1,
    );
    group.matrixWorldNeedsUpdate = true;
    group.updateMatrixWorld();
    // Größe in kpc → Pixel: Brennweite in Pixeln mal Szeneneinheiten pro kpc
    const fov = (camera as { fov?: number }).fov ?? 45;
    const focalPx = (size.height * dpr) / 2 / Math.tan((fov * Math.PI) / 360);
    uniforms.uPointScale.value = focalPx * k;
    uniforms.uMinPx.value = 1.5 * dpr;

    // Namen entflechten, wichtigere zuerst; erst bei kräftiger Milchstraße
    const show = opacity > 0.6;
    const { v, placed } = scratch;
    placed.length = 0;
    for (const spec of [SUN_LABEL, CENTER_LABEL, ...ARM_LABELS]) {
      const el = labels.current.get(spec.id);
      if (!el) continue;
      const front = projectToScreen(v.copy(spec.local).applyMatrix4(group.matrixWorld), camera);
      const px = ((v.x + 1) / 2) * size.width;
      const py = ((1 - v.y) / 2) * size.height;
      const half = spec.widthPx / 2;
      const rect: Rect = [px - half, py - 10, px + half, py + 10];
      const onScreen = front && rect[0] > 0 && rect[2] < size.width && py > 0 && py < size.height;
      const free = show && onScreen && placed.every((r) => !overlaps(r, rect));
      if (free) placed.push(rect);
      setVisible(el, free);
    }
  }, -0.35);

  const register = (id: string) => (el: HTMLDivElement | null) => {
    if (el) labels.current.set(id, el);
  };
  const { select, goToStage } = useSim.getState();

  return (
    <group ref={root} visible={false} matrixAutoUpdate={false}>
      <points geometry={geometry} material={material} frustumCulled={false} />
      {ARM_LABELS.map((spec) => (
        <group key={spec.id} position={spec.local}>
          <Html center zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
            <div
              ref={register(spec.id)}
              style={{ visibility: 'hidden' }}
              className="rounded bg-black/45 px-1 text-[11px] whitespace-nowrap text-blue-100/85 italic"
            >
              {spec.name}
            </div>
          </Html>
        </group>
      ))}
      <group position={CENTER_LABEL.local}>
        <Html center zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
          <div ref={register(CENTER_LABEL.id)} style={{ visibility: 'hidden' }}>
            <button
              type="button"
              onClick={() => select(MILKY_WAY_ID)}
              className="pointer-events-auto rounded bg-black/40 px-1.5 text-[11px] whitespace-nowrap text-amber-100 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              Zentrum · Sagittarius A*
            </button>
          </div>
        </Html>
      </group>
      <group position={SUN_LABEL.local}>
        <Html zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
          <div ref={register(SUN_LABEL.id)} style={{ visibility: 'hidden' }}>
            {/* Punkt genau auf der Sonne, der Name rechts daneben */}
            <span
              className="absolute block size-2 -translate-1/2 rounded-full ring-2 ring-white/80"
              style={{ backgroundColor: SUN_COLOR }}
            />
            <button
              type="button"
              onClick={() => goToStage('sterne')}
              title="Zu den Nachbarsternen"
              className="pointer-events-auto block translate-x-2.5 -translate-y-1/2 rounded bg-black/50 px-1.5 text-[11px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              Sonne · Sie sind hier
            </button>
          </div>
        </Html>
      </group>
    </group>
  );
}
