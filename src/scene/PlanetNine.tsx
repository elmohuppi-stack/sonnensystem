import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  type Group,
  LineSegments,
  ShaderMaterial,
  Vector3,
} from 'three';
import { eclipticToScene, type Vec3 } from '../sim/ephemeris';
import {
  MEDIAN_ORBIT,
  type OrbitShape,
  orbitPoint,
  PLANET_NINE,
  sampleOrbits,
} from '../sim/planetNine';
import { useSim } from '../store';
import { sceneDistance } from './layout';
import { SCALE_GLSL, scaleUniforms } from './scaleGlsl';
import { smoothstep } from './smoothstep';
import { solarLabelsVisible, world } from './world';

const ORBITS = 160;
/** Punkte je Bahn. */
const POINTS = 160;
const COLOR = '#c9a2ff';
/** Striche auf der Medianbahn. */
const DASHES = 90;

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  ${SCALE_GLSL}
  uniform vec3 uOrigin;
  attribute float aT;
  varying float vT;

  void main() {
    float r = length(position);
    vec3 p = position * (sceneDistance(r) / r) - uOrigin;
    vT = aT;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uDashes;
  varying float vT;

  void main() {
    if (uDashes > 0.0 && fract(vT * uDashes) > 0.5) discard;
    gl_FragColor = vec4(uColor, uOpacity);
    #include <logdepthbuf_fragment>
  }
`;

/** Bahnen als Liniensegmente; Punkte in AE, schon in Szenenrichtung. */
function orbitLines(orbits: readonly OrbitShape[]): BufferGeometry {
  const positions = new Float32Array(orbits.length * POINTS * 2 * 3);
  const t = new Float32Array(orbits.length * POINTS * 2);
  const p = { x: 0, y: 0, z: 0 };
  const scene = { x: 0, y: 0, z: 0 };
  let k = 0;
  for (const orbit of orbits) {
    for (let j = 0; j < POINTS; j++) {
      // Jedes Segment von Punkt j nach j + 1; der letzte schließt die Bahn
      for (const step of [j, j + 1]) {
        orbitPoint(orbit, (step / POINTS) * Math.PI * 2, p);
        eclipticToScene(p, scene);
        positions[k * 3] = scene.x;
        positions[k * 3 + 1] = scene.y;
        positions[k * 3 + 2] = scene.z;
        t[k] = step / POINTS;
        k++;
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('aT', new BufferAttribute(t, 1));
  return g;
}

function lineMaterial(dashes: number): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      ...scaleUniforms(),
      uOrigin: { value: new Vector3() },
      uColor: { value: new Color(COLOR) },
      uOpacity: { value: 0 },
      uDashes: { value: dashes },
    },
  });
}

/**
 * Planet Neun, hypothetisch: ein Band aus Bahnen, die zu den Beobachtungen passen, und
 * die Bahn aus den Medianwerten gestrichelt. Kein Planet, denn wo er stünde, weiß
 * niemand. Erscheint beim Herauszoomen oder bei Auswahl.
 */
export function PlanetNine() {
  const lines = useMemo(
    () => [
      {
        object: new LineSegments(orbitLines(sampleOrbits(ORBITS)), lineMaterial(0)),
        opacity: 0.05,
      },
      { object: new LineSegments(orbitLines([MEDIAN_ORBIT]), lineMaterial(DASHES)), opacity: 0.7 },
    ],
    [],
  );
  const label = useRef<Group>(null);
  const text = useRef<HTMLSpanElement>(null);
  const aphelionAu = useMemo(() => orbitPoint(MEDIAN_ORBIT, Math.PI), []);
  const state = useMemo(() => ({ fade: 0, scene: { x: 0, y: 0, z: 0 } as Vec3 }), []);

  useEffect(
    () => () => {
      for (const { object } of lines) {
        object.geometry.dispose();
        (object.material as ShaderMaterial).dispose();
      }
    },
    [lines],
  );

  useFrame(({ camera }, delta) => {
    const level = world.level;
    const sunDistance = Math.hypot(
      camera.position.x + world.origin.x,
      camera.position.y + world.origin.y,
      camera.position.z + world.origin.z,
    );
    const perihelion = sceneDistance(level, PLANET_NINE.qAu[1]);
    const selected = useSim.getState().selectedId === 'planet9';
    // Die Ansicht der Heliosphäre steht beim 4-Fachen des Perihels; dort noch nicht
    const target = selected ? 1 : smoothstep(sunDistance, perihelion * 5, perihelion * 7);
    state.fade += (target - state.fade) * Math.min(1, delta * 3);

    for (const { object, opacity } of lines) {
      object.visible = state.fade > 0.002;
      const u = (object.material as ShaderMaterial).uniforms;
      if (u.uLevel) u.uLevel.value = level;
      if (u.uOrigin)
        (u.uOrigin.value as Vector3).set(world.origin.x, world.origin.y, world.origin.z);
      if (u.uOpacity) u.uOpacity.value = opacity * state.fade;
    }

    const group = label.current;
    if (group) {
      // Html von drei beachtet `visible` nicht; deshalb am Element selbst
      if (text.current) {
        text.current.style.visibility =
          state.fade > 0.3 && solarLabelsVisible() ? 'visible' : 'hidden';
      }
      const r = Math.hypot(aphelionAu.x, aphelionAu.y, aphelionAu.z);
      const d = sceneDistance(level, r) / r;
      eclipticToScene(
        { x: aphelionAu.x * d, y: aphelionAu.y * d, z: aphelionAu.z * d },
        state.scene,
      );
      group.position.set(
        state.scene.x - world.origin.x,
        state.scene.y - world.origin.y,
        state.scene.z - world.origin.z,
      );
    }
  });

  return (
    <>
      {lines.map(({ object }) => (
        <primitive key={object.uuid} object={object} frustumCulled={false} />
      ))}
      <group ref={label} visible={false}>
        <Html zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
          <span
            ref={text}
            style={{ visibility: 'hidden' }}
            className="block -translate-x-1/2 -translate-y-full text-[11px] whitespace-nowrap text-violet-200/70"
          >
            Planet Neun?
          </span>
        </Html>
      </group>
    </>
  );
}
