import { type RefObject, useEffect, useMemo } from 'react';
import {
  Color,
  DoubleSide,
  Matrix4,
  type Object3D,
  RingGeometry,
  ShaderMaterial,
  type Texture,
  Vector3,
} from 'three';
import type { RingDisplay } from '../data/bodies';
import { PLANET_SHADOW_GLSL, type RingShadow, sunInLocal } from './ringShadow';
import { useColorTexture } from './textures';

interface RingProps {
  ring: RingDisplay;
  planetRadius: number;
  /** Die Kugel des Körpers; ihr Schatten fällt auf den Ring. */
  body: RefObject<Object3D | null>;
  /** Bekommt die Ringkarte, damit der Ring auch auf die Kugel Schatten wirft. */
  ringShadow: RingShadow | null;
}

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform mat4 uToBody;
  varying vec2 vUv;
  varying vec3 vBody;
  void main() {
    vUv = uv;
    vBody = (uToBody * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D uMap;
  uniform float uTextured;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform vec3 uSunBody;
  varying vec2 vUv;
  varying vec3 vBody;
  ${PLANET_SHADOW_GLSL}

  void main() {
    #include <logdepthbuf_fragment>
    vec4 base = uTextured > 0.5 ? texture2D(uMap, vUv) : vec4(uColor, uOpacity);
    // Im Schatten des Körpers bleibt nur ein Rest Streulicht
    float light = mix(0.08, 1.0, planetShadow(vBody, uSunBody));
    gl_FragColor = vec4(base.rgb * light, base.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Ringscheibe, deren UV-Koordinate u von innen (0) nach außen (1) läuft. */
export function stripRingGeometry(inner: number, outer: number): RingGeometry {
  const g = new RingGeometry(inner, outer, 128, 1);
  // Standard-UVs der RingGeometry sind kartesisch; der Streifen braucht den Abstand zur Mitte.
  const position = g.attributes.position;
  const uv = g.attributes.uv;
  const v = new Vector3();
  if (position && uv) {
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i);
      uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
    }
  }
  return g;
}

/** Ring in der Äquatorebene. Die Textur ist ein Streifen von innen nach außen. */
export function Ring({ ring, planetRadius, body, ringShadow }: RingProps) {
  const geometry = useMemo(
    () => stripRingGeometry(planetRadius * ring.innerRadius, planetRadius * ring.outerRadius),
    [planetRadius, ring.innerRadius, ring.outerRadius],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      {/* Sonst unbeleuchtet: Die Sonne steht in der Bahnebene und würde den Ring nur streifen. */}
      {ring.texture ? (
        <TexturedRingMaterial
          texture={ring.texture}
          ring={ring}
          body={body}
          ringShadow={ringShadow}
        />
      ) : (
        <RingMaterial map={null} ring={ring} body={body} />
      )}
    </mesh>
  );
}

function TexturedRingMaterial({
  texture,
  ring,
  body,
  ringShadow,
}: {
  texture: string;
  ring: RingDisplay;
  body: RefObject<Object3D | null>;
  ringShadow: RingShadow | null;
}) {
  const map = useColorTexture(texture);
  useEffect(() => {
    if (ringShadow) ringShadow.uniforms.uRingMap.value = map;
  }, [map, ringShadow]);
  return <RingMaterial map={map} ring={ring} body={body} />;
}

function RingMaterial({
  map,
  ring,
  body,
}: {
  map: Texture | null;
  ring: RingDisplay;
  body: RefObject<Object3D | null>;
}) {
  const material = useMemo(() => {
    const toBody = new Matrix4();
    const inverse = new Matrix4();
    const m = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uMap: { value: map },
        uTextured: { value: map ? 1 : 0 },
        uColor: { value: new Color(ring.color ?? 'white') },
        uOpacity: { value: ring.opacity ?? 0.5 },
        uToBody: { value: toBody },
        uSunBody: { value: new Vector3() },
      },
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    });
    // Ring und Sonne in den Raum der Kugel umrechnen, in dem sie eine Einheitskugel ist
    m.onBeforeRender = (_renderer, _scene, _camera, _geometry, object) => {
      const sphere = body.current;
      if (!sphere) return;
      sunInLocal(sphere, inverse, m.uniforms.uSunBody?.value as Vector3);
      toBody.multiplyMatrices(inverse, object.matrixWorld);
    };
    return m;
  }, [map, ring.color, ring.opacity, body]);

  useEffect(() => () => material.dispose(), [material]);

  return <primitive object={material} attach="material" />;
}
