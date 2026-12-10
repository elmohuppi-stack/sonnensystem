/**
 * Punktwolke aus weichen Lichtflecken und kleinen hellen Sternen, für Milchstraße und
 * Lokale Gruppe. Die Größe jedes Punkts steht in kpc und wächst beim Heranzoomen mit;
 * ein Fleck, der kleiner als ein Pixel würde, wird dunkler statt kleiner.
 */
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type Camera,
  type Group,
  ShaderMaterial,
} from 'three';
import type { Vec3 } from '../sim/ephemeris';
import { world } from './world';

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
    // Weicher Fleck: Viele übereinander ergeben das Leuchten
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    float a = exp(-r * r * 3.5);
    gl_FragColor = vec4(vColor * a * uOpacity, 1.0);
    #include <logdepthbuf_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface GlowCloud {
  /** In kpc. */
  positions: Float32Array;
  colors: Float32Array;
  /** Durchmesser in kpc. */
  sizes: Float32Array;
}

export type GlowUniforms = {
  uPointScale: { value: number };
  uMinPx: { value: number };
  uOpacity: { value: number };
};

/** Geometrie und Material zu einer Punktwolke; `make` läuft einmal je `key`. */
export function useGlowPoints(make: () => GlowCloud, key: unknown) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` steht für `make`
  const geometry = useMemo(() => {
    const { positions, colors, sizes } = make();
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(positions, 3));
    g.setAttribute('aColor', new BufferAttribute(colors, 3));
    g.setAttribute('aSize', new BufferAttribute(sizes, 1));
    g.computeBoundingSphere();
    return g;
  }, [key]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo<GlowUniforms>(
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
  return { geometry, material, uniforms };
}

/**
 * Stellt die Gruppe so, dass ihre Punkte (kpc, Achsen `axes` in Szenenachsen) am
 * richtigen Ort der Szene stehen, die Sonne bei −Ursprung. `k`: Szeneneinheiten je kpc.
 */
export function placeKpcGroup(group: Group, axes: readonly [Vec3, Vec3, Vec3], k: number) {
  const [x, y, z] = axes;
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
}

/** Größe in kpc → Pixel: Brennweite in Pixeln mal Szeneneinheiten pro kpc. */
export function updateGlowUniforms(
  uniforms: GlowUniforms,
  camera: Camera,
  heightPx: number,
  dpr: number,
  k: number,
  opacity: number,
) {
  const fov = (camera as { fov?: number }).fov ?? 45;
  const focalPx = (heightPx * dpr) / 2 / Math.tan((fov * Math.PI) / 360);
  uniforms.uPointScale.value = focalPx * k;
  uniforms.uMinPx.value = 1.5 * dpr;
  uniforms.uOpacity.value = opacity;
}
