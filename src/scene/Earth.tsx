import { useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  type Camera,
  type Mesh,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three';
import { textureUrl } from './textures';
import { world } from './world';

/** Höhe der Wolkenschicht und Oberkante der Lufthülle, in Erdradien; zum Sehen etwas dicker. */
const CLOUD_TOP = 1.008;
const ATMOSPHERE_TOP = 1.035;
/** Die Wolken ziehen gegen den Boden: dieser Anteil der Eigendrehung. */
const CLOUD_DRIFT = 0.04;
/** Wie das Umgebungslicht der Szene (0,12) auf eine matte Oberfläche wirkt. */
const AMBIENT = 0.12 / Math.PI;

const DAY = '2k_earth_daymap.jpg';
const NIGHT = '2k_earth_nightmap.jpg';
const CLOUDS = '2k_earth_clouds.jpg';

/** Lage der Sonne im Kameraraum; die Sonne steht im Szenenraum bei −origin. */
function sunInView(camera: Camera, out: Vector3) {
  return out
    .set(-world.origin.x, -world.origin.y, -world.origin.z)
    .applyMatrix4(camera.matrixWorldInverse);
}

const sphereVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
  }
`;

/** Wolkendecke aus der Helligkeit der Wolkenkarte; der graue Dunst darunter fällt weg. */
const CLOUD_COVER_GLSL = /* glsl */ `
  float cloudCover(vec3 c) {
    return smoothstep(0.03, 0.55, dot(c, vec3(0.2126, 0.7152, 0.0722)));
  }
`;

const surfaceFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D uDay;
  uniform sampler2D uNight;
  uniform sampler2D uClouds;
  uniform vec3 uSunView;
  uniform float uCloudShift;
  uniform float uAmbient;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  ${CLOUD_COVER_GLSL}

  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vNormal);
    vec3 v = normalize(-vViewPos);
    vec3 l = normalize(uSunView - vViewPos);
    float ndl = dot(n, l);

    vec3 day = texture2D(uDay, vUv).rgb;
    // Die Wolkenschicht ist gegen den Boden um uCloudShift gedreht
    float cloud = cloudCover(texture2D(uClouds, vec2(vUv.x - uCloudShift, vUv.y)).rgb);

    // Tagseite wie die anderen Planeten (Lambert), unter Wolken etwas Schatten
    vec3 color = day * (max(ndl, 0.0) * (1.0 - 0.4 * cloud) + uAmbient);

    // Die Sonne spiegelt sich im Meer; Meer ist, wo Blau deutlich überwiegt
    float water = smoothstep(0.06, 0.12, day.b - max(day.r, day.g));
    vec3 h = normalize(l + v);
    float glint = pow(max(dot(n, h), 0.0), 40.0) * smoothstep(0.0, 0.1, ndl);
    color += vec3(1.0, 0.94, 0.82) * glint * 0.35 * water * (1.0 - cloud);

    // Stadtlichter auf der Nachtseite, hinter Wolken gedämpft
    vec3 lights = max(texture2D(uNight, vUv).rgb - vec3(0.006, 0.006, 0.014), 0.0);
    float night = smoothstep(0.08, -0.12, ndl);
    color += lights * night * (1.0 - 0.6 * cloud) * 2.0;

    // Zum Rand hin blauer Dunst der Lufthülle, nur wo Sonne ist
    float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    color += vec3(0.3, 0.5, 1.0) * rim * smoothstep(-0.15, 0.35, ndl) * 0.6;

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const cloudFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D uClouds;
  uniform vec3 uSunView;
  uniform float uAmbient;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  ${CLOUD_COVER_GLSL}

  void main() {
    #include <logdepthbuf_fragment>
    vec3 n = normalize(vNormal);
    vec3 l = normalize(uSunView - vViewPos);
    float ndl = dot(n, l);
    float cover = cloudCover(texture2D(uClouds, vUv).rgb) * 0.95;
    // An der Tag-Nacht-Grenze färbt die tief stehende Sonne die Wolken rötlich
    vec3 tint = mix(vec3(1.0, 0.55, 0.35), vec3(1.0), smoothstep(0.0, 0.25, ndl));
    vec3 color = vec3(0.95) * tint * max(ndl, 0.0) + vec3(uAmbient);
    gl_FragColor = vec4(color, cover);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Leuchtender Saum der Lufthülle. Für jede Sichtlinie zählt, wie nah sie am Erdmittelpunkt
 * vorbeigeht: knapp über dem Boden hell, zur Oberkante hin dunkel, auf der Nachtseite aus.
 */
const atmosphereVertex = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 vViewPos;
  varying vec3 vCenter;
  varying float vTop;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vViewPos = mv.xyz;
    vCenter = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    // Kugel mit Radius 1: Die Länge einer Spalte ist der Radius der Oberkante im Kameraraum
    vTop = length(modelViewMatrix[0].xyz);
    gl_Position = projectionMatrix * mv;
    #include <logdepthbuf_vertex>
  }
`;

const atmosphereFragment = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uSunView;
  uniform float uGround;
  varying vec3 vViewPos;
  varying vec3 vCenter;
  varying float vTop;

  void main() {
    #include <logdepthbuf_fragment>
    vec3 d = normalize(vViewPos);
    // Punkt der Sichtlinie, der dem Erdmittelpunkt am nächsten kommt (nicht hinter der Kamera)
    vec3 closest = d * max(dot(vCenter, d), 0.0);
    vec3 off = closest - vCenter;
    float h = length(off);
    float ground = vTop * uGround;
    // Vor der Erdscheibe sorgt der Boden für den Dunst
    if (h < ground) discard;
    float t = clamp((h - ground) / (vTop - ground), 0.0, 1.0);
    float glow = pow(1.0 - t, 2.5);
    float sun = dot(off / h, normalize(uSunView - vCenter));
    vec3 sky = mix(vec3(1.0, 0.45, 0.2), vec3(0.3, 0.55, 1.0), smoothstep(-0.05, 0.35, sun));
    gl_FragColor = vec4(sky * glow * smoothstep(-0.3, 0.4, sun) * 1.2, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function useEarthTextures(): [Texture, Texture, Texture] {
  const gl = useThree((s) => s.gl);
  const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  return useTexture([DAY, NIGHT, CLOUDS].map(textureUrl), (loaded) => {
    for (const texture of Array.isArray(loaded) ? loaded : [loaded]) {
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = anisotropy;
      // Der Wolkenschatten liest die Karte verschoben, über die Naht hinweg
      texture.wrapS = RepeatWrapping;
    }
  }) as [Texture, Texture, Texture];
}

/** Wählt bei jedem Zeichnen die Sonnenrichtung passend zur Kamera dieses Frames. */
function trackSun(material: ShaderMaterial) {
  const sun = material.uniforms.uSunView?.value as Vector3;
  material.onBeforeRender = (_renderer, _scene, camera) => {
    sunInView(camera, sun);
  };
}

/**
 * Oberfläche der Erde mit Tag und Nacht, Stadtlichtern, Wolken und Lufthülle. Gehört als
 * Kind in das Mesh der Erdkugel (Radius 1), damit sich alles mit der Erde dreht.
 */
export function EarthLayers() {
  const [day, night, clouds] = useEarthTextures();
  const cloudMesh = useRef<Mesh>(null);
  const drift = useRef({ angle: 0, last: Number.NaN });

  const materials = useMemo(() => {
    const surface = new ShaderMaterial({
      vertexShader: sphereVertex,
      fragmentShader: surfaceFragment,
      uniforms: {
        uDay: { value: day },
        uNight: { value: night },
        uClouds: { value: clouds },
        uSunView: { value: new Vector3() },
        uCloudShift: { value: 0 },
        uAmbient: { value: AMBIENT },
      },
    });
    const cloud = new ShaderMaterial({
      vertexShader: sphereVertex,
      fragmentShader: cloudFragment,
      uniforms: {
        uClouds: { value: clouds },
        uSunView: { value: new Vector3() },
        uAmbient: { value: AMBIENT },
      },
      transparent: true,
      depthWrite: false,
    });
    const atmosphere = new ShaderMaterial({
      vertexShader: atmosphereVertex,
      fragmentShader: atmosphereFragment,
      uniforms: {
        uSunView: { value: new Vector3() },
        uGround: { value: 1 / ATMOSPHERE_TOP },
      },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: BackSide,
    });
    for (const m of [surface, cloud, atmosphere]) trackSun(m);
    return { surface, cloud, atmosphere };
  }, [day, night, clouds]);

  useEffect(
    () => () => {
      for (const m of Object.values(materials)) m.dispose();
    },
    [materials],
  );

  // Nach der Eigendrehung (Priorität −0,5): Die Wolken folgen der Erde mit etwas Drift.
  useFrame(() => {
    const clouds = cloudMesh.current;
    const earth = clouds?.parent;
    if (!clouds || !earth) return;
    const d = drift.current;
    if (!Number.isNaN(d.last)) {
      const turned = Math.atan2(
        Math.sin(earth.rotation.y - d.last),
        Math.cos(earth.rotation.y - d.last),
      );
      d.angle = (d.angle + turned * CLOUD_DRIFT) % (2 * Math.PI);
    }
    d.last = earth.rotation.y;
    clouds.rotation.y = d.angle;
    const shift = materials.surface.uniforms.uCloudShift;
    if (shift) shift.value = d.angle / (2 * Math.PI);
  }, -0.4);

  return (
    <>
      <primitive object={materials.surface} attach="material" />
      <mesh ref={cloudMesh} scale={CLOUD_TOP} material={materials.cloud}>
        <sphereGeometry args={[1, 64, 32]} />
      </mesh>
      <mesh scale={ATMOSPHERE_TOP} material={materials.atmosphere}>
        <sphereGeometry args={[1, 64, 32]} />
      </mesh>
    </>
  );
}
