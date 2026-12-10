import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  type Group,
  ShaderMaterial,
  Vector3,
} from 'three';
import { HELIOPAUSE_NOSE_AU } from '../data/outer';
import { eclipticToScene, type Vec3 } from '../sim/ephemeris';
import { boundaryAu, HELIOPAUSE, TERMINATION_SHOCK, UPWIND } from '../sim/heliosphere';
import { useSim } from '../store';
import { sceneDistance } from './layout';
import { SCALE_GLSL, scaleUniforms } from './scaleGlsl';
import { smoothstep } from './smoothstep';
import { solarLabelsVisible, world } from './world';

/** Ringe vom Bug zum Heck und Punkte je Ring. */
const RINGS = 64;
const SEGMENTS = 96;
/** Bei Auswahl dieser Einträge ist die Heliosphäre immer zu sehen. */
const SHOWN_WITH = new Set(['heliosphere', 'voyager1', 'voyager2']);

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  ${SCALE_GLSL}
  uniform vec3 uOrigin;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vAu;

  void main() {
    // position: Punkt der Hülle in AE, schon in Szenenrichtung; der Maßstab staucht ihn
    float r = length(position);
    vec3 p = position * (sceneDistance(r) / r) - uOrigin;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = -mv.xyz;
    vAu = r;
    gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vAu;

  void main() {
    // Am Rand, wo man schräg durch die Hülle blickt, leuchtet sie; von vorn kaum
    float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
    float a = uOpacity * (0.12 + 0.88 * pow(rim, 3.0));
    // Der Schweif ist unsicher und wird nach hinten blasser
    a *= 1.0 - 0.75 * smoothstep(160.0, 340.0, vAu);
    gl_FragColor = vec4(uColor, a);
    #include <logdepthbuf_fragment>
  }
`;

/** Hülle um die Achse zur Nase, Punkte in AE und in Szenenrichtung. */
function shellGeometry(radiusAu: (dir: Vec3) => number): BufferGeometry {
  // Zwei Achsen senkrecht zur Nase
  const n = UPWIND;
  const u = { x: -n.y, y: n.x, z: 0 };
  const lu = Math.hypot(u.x, u.y);
  u.x /= lu;
  u.y /= lu;
  const v = { x: n.y * u.z - n.z * u.y, y: n.z * u.x - n.x * u.z, z: n.x * u.y - n.y * u.x };

  const positions = new Float32Array((RINGS + 1) * SEGMENTS * 3);
  const dir = { x: 0, y: 0, z: 0 };
  const scene = { x: 0, y: 0, z: 0 };
  for (let i = 0; i <= RINGS; i++) {
    const theta = (i / RINGS) * Math.PI;
    for (let j = 0; j < SEGMENTS; j++) {
      const phi = (j / SEGMENTS) * Math.PI * 2;
      const s = Math.sin(theta);
      const c = Math.cos(theta);
      dir.x = c * n.x + s * (Math.cos(phi) * u.x + Math.sin(phi) * v.x);
      dir.y = c * n.y + s * (Math.cos(phi) * u.y + Math.sin(phi) * v.y);
      dir.z = c * n.z + s * (Math.cos(phi) * u.z + Math.sin(phi) * v.z);
      const r = radiusAu(dir);
      eclipticToScene({ x: dir.x * r, y: dir.y * r, z: dir.z * r }, scene);
      const k = (i * SEGMENTS + j) * 3;
      positions[k] = scene.x;
      positions[k + 1] = scene.y;
      positions[k + 2] = scene.z;
    }
  }
  const index: number[] = [];
  for (let i = 0; i < RINGS; i++) {
    for (let j = 0; j < SEGMENTS; j++) {
      const a = i * SEGMENTS + j;
      const b = i * SEGMENTS + ((j + 1) % SEGMENTS);
      index.push(a, a + SEGMENTS, b, b, a + SEGMENTS, b + SEGMENTS);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function shellMaterial(color: string): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: {
      ...scaleUniforms(),
      uOrigin: { value: new Vector3() },
      uColor: { value: new Color(color) },
      uOpacity: { value: 0 },
    },
  });
}

/**
 * Seitlich der Nase, in der Ekliptik: Dort stehen die Namen der Grenzen, nicht an der
 * Nase, wo die Voyager-Sonden fliegen. Die beiden Namen stehen auf entgegengesetzten
 * Seiten, sonst lägen sie im Bild fast übereinander.
 */
const FLANK: Vec3 = (() => {
  const l = Math.hypot(UPWIND.x, UPWIND.y);
  return { x: UPWIND.y / l, y: -UPWIND.x / l, z: 0 };
})();

/** Punkt einer Grenze an der Flanke (`side` = ±1), in AE, Ekliptik. */
function flankAu(boundary: typeof HELIOPAUSE, side: number): Vec3 {
  const dir = { x: FLANK.x * side, y: FLANK.y * side, z: 0 };
  const r = boundaryAu(boundary, dir);
  return { x: dir.x * r, y: dir.y * r, z: 0 };
}

/**
 * Heliosphäre: Heliopause (blau) und Termination Shock (orange) als durchscheinende
 * Hüllen. Aus der Übersicht über die Planeten ist sie ausgeblendet; sie erscheint,
 * wenn man weit herauszoomt oder sie, Voyager 1 oder Voyager 2 auswählt.
 */
export function Heliosphere() {
  const shells = useMemo(
    () => [
      {
        geometry: shellGeometry((d) => boundaryAu(HELIOPAUSE, d)),
        material: shellMaterial('#6fa8ff'),
        opacity: 0.32,
      },
      {
        geometry: shellGeometry((d) => boundaryAu(TERMINATION_SHOCK, d)),
        material: shellMaterial('#ffb070'),
        opacity: 0.16,
      },
    ],
    [],
  );
  const labels = useRef<Group>(null);
  const texts = useRef<(HTMLSpanElement | null)[]>([]);
  const meshes = useRef<Group>(null);
  const anchors = useMemo(
    () => [
      { name: 'Heliopause', au: flankAu(HELIOPAUSE, 1) },
      { name: 'Termination Shock', au: flankAu(TERMINATION_SHOCK, -1) },
    ],
    [],
  );
  const state = useMemo(() => ({ fade: 0, scene: { x: 0, y: 0, z: 0 } }), []);

  useEffect(
    () => () => {
      for (const s of shells) {
        s.geometry.dispose();
        s.material.dispose();
      }
    },
    [shells],
  );

  useFrame(({ camera }, delta) => {
    const level = world.level;
    // Abstand der Kamera zur Sonne, verglichen mit der Nase der Heliopause
    const sunDistance = Math.hypot(
      camera.position.x + world.origin.x,
      camera.position.y + world.origin.y,
      camera.position.z + world.origin.z,
    );
    const nose = sceneDistance(level, HELIOPAUSE_NOSE_AU);
    const selected = SHOWN_WITH.has(useSim.getState().selectedId ?? '');
    const target = selected ? 1 : smoothstep(sunDistance, nose * 1.5, nose * 2.5);
    // Weich ein- und ausblenden, auch beim Wechsel der Auswahl
    state.fade += (target - state.fade) * Math.min(1, delta * 3);

    for (const s of shells) {
      const u = s.material.uniforms;
      if (u.uLevel) u.uLevel.value = level;
      if (u.uOrigin)
        (u.uOrigin.value as Vector3).set(world.origin.x, world.origin.y, world.origin.z);
      if (u.uOpacity) u.uOpacity.value = s.opacity * state.fade;
    }

    if (meshes.current) meshes.current.visible = state.fade > 0.002;

    const group = labels.current;
    if (group) {
      // Html von drei beachtet `visible` nicht; deshalb an den Elementen selbst
      for (const t of texts.current) {
        if (t) t.style.visibility = state.fade > 0.3 && solarLabelsVisible() ? 'visible' : 'hidden';
      }
      anchors.forEach((n, k) => {
        const anchor = group.children[k];
        if (!anchor) return;
        const r = Math.hypot(n.au.x, n.au.y, n.au.z);
        const d = sceneDistance(level, r) / r;
        eclipticToScene({ x: n.au.x * d, y: n.au.y * d, z: n.au.z * d }, state.scene);
        anchor.position.set(
          state.scene.x - world.origin.x,
          state.scene.y - world.origin.y,
          state.scene.z - world.origin.z,
        );
      });
    }
  });

  return (
    <>
      <group ref={meshes} visible={false}>
        {shells.map((s) => (
          <mesh
            key={s.material.uuid}
            geometry={s.geometry}
            material={s.material}
            frustumCulled={false}
            renderOrder={-1}
          />
        ))}
      </group>
      <group ref={labels} visible={false}>
        {anchors.map((n, k) => (
          <group key={n.name}>
            <Html zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
              <span
                ref={(el) => {
                  texts.current[k] = el;
                }}
                style={{ visibility: 'hidden' }}
                className="block -translate-x-1/2 -translate-y-full text-[11px] whitespace-nowrap text-blue-100/60"
              >
                {n.name}
              </span>
            </Html>
          </group>
        ))}
      </group>
    </>
  );
}
