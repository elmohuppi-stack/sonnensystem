import {
  type Material,
  Matrix4,
  type Object3D,
  type Texture,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import type { RingDisplay } from '../data/bodies';
import { world } from './world';

/**
 * Schatten zwischen einem Körper und seinem Ring. Beides wird im lokalen Raum des
 * Körpers gerechnet: Dort ist er eine Einheitskugel, auch wenn er abgeplattet ist, und
 * der Ring liegt in der Ebene y = 0. So stimmt es auch für Haumea, die sich als
 * dreiachsiges Ellipsoid unter ihrem Ring dreht.
 */

/** Sonne im lokalen Raum eines Objekts; die Sonne steht im Szenenraum bei −origin. */
export function sunInLocal(object: Object3D, inverse: Matrix4, out: Vector3): Vector3 {
  inverse.copy(object.matrixWorld).invert();
  return out.set(-world.origin.x, -world.origin.y, -world.origin.z).applyMatrix4(inverse);
}

/**
 * Helligkeit eines Punkts auf dem Ring, 0 im Kernschatten des Körpers. `p` und `sun` im
 * lokalen Raum des Körpers. Der Rand ist leicht weich, damit er nicht flimmert.
 */
export const PLANET_SHADOW_GLSL = /* glsl */ `
  float planetShadow(vec3 p, vec3 sun) {
    vec3 d = normalize(sun - p);
    float t = -dot(p, d);
    // Liegt der Körper von hier aus gesehen nicht in Richtung Sonne, fällt kein Schatten
    if (t <= 0.0) return 1.0;
    float miss = length(p + d * t);
    return smoothstep(0.97, 1.03, miss);
  }
`;

/**
 * Wie viel Licht ein Punkt der Oberfläche durch den Ring bekommt. Die Linie zur Sonne
 * schneidet die Ringebene; dort entscheidet die Deckkraft des Rings. `scale` rechnet vom
 * lokalen Raum in Vielfache des Radius um (Abplattung).
 */
export const RING_SHADOW_GLSL = /* glsl */ `
  uniform vec3 uSunLocal;
  uniform vec3 uBodyScale;
  uniform float uRingInner;
  uniform float uRingOuter;
  uniform float uRingOpacity;
  uniform float uRingTextured;
  uniform sampler2D uRingMap;

  float ringShadow(vec3 p) {
    vec3 d = uSunLocal - p;
    // Sonne in der Ringebene oder auf derselben Seite wie der Punkt: kein Schatten
    if (abs(d.y) < 1e-6 || p.y * d.y >= 0.0) return 1.0;
    vec3 q = p + d * (-p.y / d.y);
    float r = length(q.xz * uBodyScale.xz);
    if (r < uRingInner || r > uRingOuter) return 1.0;
    float u = (r - uRingInner) / (uRingOuter - uRingInner);
    float cover = uRingTextured > 0.5 ? texture2D(uRingMap, vec2(u, 0.5)).a : uRingOpacity;
    return 1.0 - 0.85 * cover;
  }
`;

/** Uniforms und Shader-Ergänzung für die Oberfläche eines Körpers mit Ring. */
export interface RingShadow {
  uniforms: {
    uSunLocal: { value: Vector3 };
    uBodyScale: { value: Vector3 };
    uRingInner: { value: number };
    uRingOuter: { value: number };
    uRingOpacity: { value: number };
    uRingTextured: { value: number };
    uRingMap: { value: Texture | null };
  };
  /** Für `meshStandardMaterial`: Der Ring nimmt der Oberfläche direktes Licht. */
  onBeforeCompile: (shader: WebGLProgramParametersWithUniforms) => void;
  /** Hält die Sonnenrichtung bei jedem Zeichnen aktuell. */
  onBeforeRender: Material['onBeforeRender'];
}

/** `scale`: Maßstab der Kugel in x, y (Achse), z, also die Abplattung. */
export function createRingShadow(
  ring: RingDisplay,
  scale: readonly [number, number, number],
): RingShadow {
  const inverse = new Matrix4();
  const uniforms: RingShadow['uniforms'] = {
    uSunLocal: { value: new Vector3() },
    uBodyScale: { value: new Vector3(...scale) },
    uRingInner: { value: ring.innerRadius },
    uRingOuter: { value: ring.outerRadius },
    uRingOpacity: { value: ring.opacity ?? 0.5 },
    uRingTextured: { value: ring.texture ? 1 : 0 },
    uRingMap: { value: null },
  };
  return {
    uniforms,
    onBeforeCompile: (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLocal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vLocal;\n${RING_SHADOW_GLSL}`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          {
            float ringLight = ringShadow(vLocal);
            reflectedLight.directDiffuse *= ringLight;
            reflectedLight.directSpecular *= ringLight;
          }`,
        );
    },
    onBeforeRender: (_renderer, _scene, _camera, _geometry, object) => {
      sunInLocal(object, inverse, uniforms.uSunLocal.value);
    },
  };
}
