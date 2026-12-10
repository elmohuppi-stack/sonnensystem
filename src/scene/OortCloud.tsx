import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type Points,
  ShaderMaterial,
  Vector3,
} from 'three';
import { OORT_HILLS_OUTER_AU, OORT_INNER_AU, OORT_OUTER_AU } from '../data/outer';
import { seededRandom } from '../sim/random';
import { useSim } from '../store';
import { sceneDistance } from './layout';
import { SCALE_GLSL, scaleUniforms } from './scaleGlsl';
import { smoothstep } from './smoothstep';
import { world } from './world';

const COUNT = 40_000;
/** Punktgröße in CSS-Pixeln. */
const POINT_PX = 1.5;
/** Innen ist die Wolke so flach (Dicke zu Radius), nach außen wird sie rund. */
const INNER_FLATTENING = 0.3;

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  ${SCALE_GLSL}
  uniform vec3 uOrigin;
  uniform float uPointSize;
  attribute float aBrightness;
  varying float vBrightness;

  void main() {
    float r = length(position);
    vec3 p = position * (sceneDistance(r) / r) - uOrigin;
    vBrightness = aBrightness;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uPointSize;
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uOpacity;
  varying float vBrightness;

  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    gl_FragColor = vec4(vec3(0.66, 0.77, 0.9), uOpacity * vBrightness * (1.0 - r * r));
    #include <logdepthbuf_fragment>
  }
`;

/**
 * Punkte in AE, schon in Szenenrichtung (y nach Norden). Der Abstand ist logarithmisch
 * gleichverteilt, jede Größenordnung bekommt also gleich viele Punkte; echt wäre die
 * Wolke innen noch viel dichter, außen sähe man dann fast nichts.
 */
function cloudGeometry(): BufferGeometry {
  // Fester Anfang: Die Wolke sieht bei jedem Laden gleich aus
  const random = seededRandom(1950);
  const positions = new Float32Array(COUNT * 3);
  const brightness = new Float32Array(COUNT);
  const logIn = Math.log(OORT_INNER_AU);
  const logOut = Math.log(OORT_OUTER_AU);
  const logHills = Math.log(OORT_HILLS_OUTER_AU);
  for (let k = 0; k < COUNT; k++) {
    const logR = logIn + (logOut - logIn) * random();
    const r = Math.exp(logR);
    // Gleichverteilt auf der Kugel, dann zur Ekliptik hin gestaucht
    const z = random() * 2 - 1;
    const phi = random() * Math.PI * 2;
    const s = Math.sqrt(1 - z * z);
    const flat = INNER_FLATTENING + (1 - INNER_FLATTENING) * smoothstep(logR, logIn, logHills);
    const x = s * Math.cos(phi);
    const y = s * Math.sin(phi);
    const n = Math.hypot(x, y, z * flat);
    positions[k * 3] = (x / n) * r;
    positions[k * 3 + 1] = ((z * flat) / n) * r;
    positions[k * 3 + 2] = (-y / n) * r;
    brightness[k] = 0.35 + 0.65 * random();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('aBrightness', new BufferAttribute(brightness, 1));
  return g;
}

/**
 * Oortsche Wolke als Punktwolke. Sie erscheint erst, wenn die Kamera weit draußen ist
 * oder die Wolke ausgewählt wird; aus dem Planetensystem sähe sie aus wie zusätzliche
 * Sterne.
 */
export function OortCloud() {
  const dpr = useThree((s) => s.viewport.dpr);
  const geometry = useMemo(cloudGeometry, []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          ...scaleUniforms(),
          uOrigin: { value: new Vector3() },
          uPointSize: { value: POINT_PX },
          uOpacity: { value: 0 },
        },
      }),
    [],
  );
  const state = useMemo(() => ({ fade: 0 }), []);
  const points = useRef<Points>(null);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera }, delta) => {
    const u = material.uniforms;
    const sunDistance = Math.hypot(
      camera.position.x + world.origin.x,
      camera.position.y + world.origin.y,
      camera.position.z + world.origin.z,
    );
    const inner = sceneDistance(world.level, OORT_INNER_AU);
    const selected = useSim.getState().selectedId === 'oort';
    const target = selected ? 1 : smoothstep(sunDistance, inner * 0.8, inner * 1.6);
    state.fade += (target - state.fade) * Math.min(1, delta * 3);
    if (u.uLevel) u.uLevel.value = world.level;
    if (u.uOrigin) (u.uOrigin.value as Vector3).set(world.origin.x, world.origin.y, world.origin.z);
    if (u.uPointSize) u.uPointSize.value = POINT_PX * dpr;
    // Zwischen den Sternen schrumpft die Wolke auf wenige Pixel; ihre vielen Punkte
    // addierten sich dort zu einem grellen Fleck. Weit draußen nur noch ein Hauch.
    const far = 1 - 0.75 * smoothstep(world.view.sunDistanceLy, 6, 25);
    if (u.uOpacity) u.uOpacity.value = 0.8 * state.fade * far;
    if (points.current) points.current.visible = state.fade > 0.002;
  });

  return (
    <points
      ref={points}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      visible={false}
    />
  );
}
