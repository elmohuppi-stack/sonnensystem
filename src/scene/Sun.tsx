import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  type Group,
  type Mesh,
  ShaderMaterial,
  type Texture,
} from 'three';
import { sun } from '../data/bodies';
import { useSim } from '../store';
import { useMarkerGeometry } from './Planet';
import { createSpinner } from './spin';
import { useColorTexture } from './textures';
import { world } from './world';

/** Heller als 1, damit der Bloom-Effekt die Sonne leuchten lässt. */
const GLOW = new Color(1.8, 1.5, 1.2);
/** Die Korona reicht so viele Sonnenradien weit, bevor sie ganz ausläuft. */
const CORONA_EXTENT = 2.5;

/** Wertrauschen in 3D, mit mehreren Oktaven. Genügt für Granulation und Strahlen. */
const NOISE_GLSL = /* glsl */ `
  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x),
          mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x),
          mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 5; i++) {
      sum += amp * noise3(p);
      p = p * 2.03 + vec3(1.7, 9.2, 3.1);
      amp *= 0.5;
    }
    return sum;
  }
`;

const surfaceVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
  }
`;

const surfaceFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D uMap;
  uniform vec3 uGlow;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  ${NOISE_GLSL}

  void main() {
    #include <logdepthbuf_fragment>
    vec3 base = texture2D(uMap, vUv).rgb;
    // Brodeln: großräumige Zellen, deren Form sich langsam verzieht, dazu feine Granulation
    vec3 warp = vec3(fbm(vPos * 3.0 + uTime * 0.04), fbm(vPos * 3.0 - uTime * 0.03 + 5.2), 0.0);
    float cells = fbm(vPos * 5.0 + warp * 1.5 + uTime * 0.02);
    float grain = noise3(vPos * 70.0 + uTime * 0.3);
    float boil = 0.7 + 0.45 * cells + 0.15 * grain;
    // Randverdunkelung: Am Rand sieht man in höhere, kühlere Schichten
    float mu = max(dot(normalize(vNormal), normalize(-vViewPos)), 0.0);
    float limb = 1.0 - 0.6 * (1.0 - mu);
    vec3 tint = mix(vec3(1.0, 0.55, 0.3), vec3(1.0), sqrt(mu));
    gl_FragColor = vec4(base * uGlow * boil * limb * tint, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * Korona als Scheibe, die immer zur Kamera zeigt. Mittelpunkt und Größe kommen aus der
 * Modellmatrix; ihre Drehung (die Sonnenachse) spielt keine Rolle.
 */
const coronaVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float uExtent;
  varying vec2 vOff;
  void main() {
    vOff = position.xy * uExtent;
    vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float radius = length(modelViewMatrix[0].xyz);
    center.xy += vOff * radius;
    gl_Position = projectionMatrix * center;
    #include <logdepthbuf_vertex>
  }
`;

const coronaFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uExtent;
  uniform float uTime;
  varying vec2 vOff;
  ${NOISE_GLSL}

  void main() {
    #include <logdepthbuf_fragment>
    // r in Sonnenradien vom Mittelpunkt; innen verdeckt die Kugel die Scheibe
    float r = length(vOff);
    if (r > uExtent) discard;
    vec2 dir = vOff / max(r, 1e-4);
    // Strahlen: Rauschen nur nach Richtung, langsam veränderlich, dazu etwas nach Abstand
    float rays = fbm(vec3(dir * 3.0, uTime * 0.01)) + 0.35 * fbm(vec3(dir * 9.0, r * 0.8 - uTime * 0.02));
    float fall = pow(max(r, 1.0), -3.0);
    float edge = smoothstep(uExtent, uExtent * 0.5, r);
    float corona = fall * (0.4 + 1.1 * rays) * edge;
    // Schmaler rötlicher Saum direkt über dem Rand (Chromosphäre)
    float rim = exp(-(max(r, 1.0) - 1.0) * 25.0);
    vec3 color = vec3(1.0, 0.82, 0.55) * corona * 1.1 + vec3(1.0, 0.45, 0.25) * rim * 0.6;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

function useSunMaterials(map: Texture) {
  const materials = useMemo(() => {
    const surface = new ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      uniforms: { uMap: { value: map }, uGlow: { value: GLOW }, uTime: { value: 0 } },
      toneMapped: false,
    });
    const corona = new ShaderMaterial({
      vertexShader: coronaVertex,
      fragmentShader: coronaFragment,
      uniforms: { uExtent: { value: CORONA_EXTENT }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
    });
    return { surface, corona };
  }, [map]);
  useEffect(
    () => () => {
      materials.surface.dispose();
      materials.corona.dispose();
    },
    [materials],
  );
  return materials;
}

export function Sun() {
  const map = useColorTexture(sun.display.texture);
  const root = useRef<Group>(null);
  const pole = useRef<Group>(null);
  const mesh = useRef<Mesh>(null);
  const dpr = useThree((s) => s.viewport.dpr);
  const marker = useMarkerGeometry();
  const spin = useMemo(() => createSpinner('sun', sun.rotationPeriodHours), []);
  const materials = useSunMaterials(map);
  const time = useRef(0);

  useFrame((_, delta) => {
    if (!root.current || !pole.current || !mesh.current) return;
    root.current.position.set(-world.origin.x, -world.origin.y, -world.origin.z);
    pole.current.scale.setScalar(world.sunRadius);
    spin(pole.current, mesh.current, delta);
    // Das Brodeln läuft in echter Zeit, steht aber still, solange die Zeit angehalten ist
    if (useSim.getState().playing) time.current += delta;
    for (const m of [materials.surface, materials.corona]) {
      if (m.uniforms.uTime) m.uniforms.uTime.value = time.current;
    }
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useSim.getState().select('sun');
  };

  return (
    <group ref={root}>
      <group ref={pole}>
        {/* Nur die Kugel ist anklickbar; die Korona hat keine Handler und verdeckt so
            keine Planeten dahinter */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: Three.js-Objekt, kein DOM-Element; per Tastatur geht es über die Liste */}
        <mesh ref={mesh} material={materials.surface} onClick={onClick}>
          <sphereGeometry args={[1, 64, 32]} />
        </mesh>
        {/* Ebene 2 × 2, im Shader auf uExtent Sonnenradien gedehnt; immer sichtbar halten */}
        <mesh material={materials.corona} frustumCulled={false}>
          <planeGeometry args={[2, 2]} />
        </mesh>
      </group>
      <points geometry={marker}>
        <pointsMaterial
          color={GLOW}
          size={5 * dpr}
          sizeAttenuation={false}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
      {/* decay 0: Die Planeten sind unabhängig vom Abstand gleich hell. Intensität π
          ergibt bei senkrechtem Licht genau die Texturfarbe. */}
      <pointLight intensity={Math.PI} decay={0} />
    </group>
  );
}
