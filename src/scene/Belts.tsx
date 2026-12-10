import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import { BufferAttribute, BufferGeometry, Color, ShaderMaterial, Vector3 } from 'three';
import {
  BELT_EPOCH_JD,
  type BeltData,
  decodeBelt,
  JUPITER_MEAN_MOTION,
  TROJAN_GROUP,
} from '../sim/belt';
import { GAUSS_K } from '../sim/kepler';
import { simTime } from '../store';
import { KNOTS, SCENE_UNITS_PER_AU } from './layout';
import { world } from './world';

const JD_J2000 = 2451545.0;
/** Punktgröße in CSS-Pixeln. */
const POINT_PX = 1.6;
/** Hauptgürtel, Trojaner, Kuipergürtel. */
const GROUP_COLORS = ['#b9a88f', '#d8b36e', '#93b2d8'];

/**
 * Die Kepler-Rechnung aus sim/belt.ts und die Maßstäbe aus layout.ts, als GLSL. Die
 * Grafikkarte rechnet so 33.000 Bahnen pro Frame ohne Last für JavaScript.
 */
const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  const int KNOT_COUNT = ${KNOTS.length};
  uniform float uKnotAu[KNOT_COUNT];
  uniform float uKnotScene[KNOT_COUNT];
  uniform float uDays;
  uniform float uLevel;
  uniform vec3 uOrigin;
  uniform float uPointSize;
  uniform vec3 uColors[3];

  attribute float aE;
  attribute vec4 aAngles;
  attribute float aGroup;
  varying vec3 vColor;

  float schoenDistance(float au) {
    for (int k = 1; k < KNOT_COUNT; k++) {
      if (au <= uKnotAu[k] || k == KNOT_COUNT - 1) {
        float a0 = uKnotAu[k - 1];
        float d0 = uKnotScene[k - 1];
        return d0 + (au - a0) * (uKnotScene[k] - d0) / (uKnotAu[k] - a0);
      }
    }
    return 0.0;
  }

  void main() {
    float a = position.x;
    float e = aE;
    vec4 ang = aAngles * 6.283185307179586;
    float n = aGroup == ${TROJAN_GROUP}.0 ? ${JUPITER_MEAN_MOTION.toFixed(12)} : ${GAUSS_K} / pow(a, 1.5);
    float m = mod(ang.w + n * uDays, 6.283185307179586);
    float big = e < 0.8 ? m : 3.141592653589793;
    for (int k = 0; k < 8; k++) {
      big -= (big - e * sin(big) - m) / (1.0 - e * cos(big));
    }
    float xp = a * (cos(big) - e);
    float yp = a * sqrt(1.0 - e * e) * sin(big);
    float ci = cos(ang.x), si = sin(ang.x);
    float co = cos(ang.y), so = sin(ang.y);
    float cw = cos(ang.z), sw = sin(ang.z);
    vec3 ecl = vec3(
      (co * cw - so * sw * ci) * xp + (-co * sw - so * cw * ci) * yp,
      (so * cw + co * sw * ci) * xp + (-so * sw + co * cw * ci) * yp,
      sw * si * xp + cw * si * yp
    );
    // Ekliptik → Szene, dann der Maßstab: nur der Abstand zur Sonne ändert sich
    vec3 scene = vec3(ecl.x, ecl.z, -ecl.y);
    float r = length(ecl);
    float real = r * ${SCENE_UNITS_PER_AU.toFixed(1)};
    float d = uLevel >= 1.0 ? real : mix(schoenDistance(r), real, max(uLevel, 0.0));
    vec3 p = scene * (d / r) - uOrigin;

    vColor = uColors[int(aGroup)];
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uPointSize;
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vColor;

  void main() {
    // Runder Punkt mit weichem Rand
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    gl_FragColor = vec4(vColor, 0.6 * (1.0 - r * r));
    #include <logdepthbuf_fragment>
  }
`;

/** Lädt die Bahnelemente einmal; bis dahin bleibt die Szene ohne Gürtel. */
function useBeltData(): BeltData | null {
  const [data, setData] = useState<BeltData | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch(`${import.meta.env.BASE_URL}data/small-bodies.bin`)
      .then((response) => {
        if (!response.ok) throw new Error(`small-bodies.bin: ${response.status}`);
        return response.arrayBuffer();
      })
      .then((buffer) => {
        if (!cancelled) setData(decodeBelt(buffer));
      })
      .catch((error: unknown) => console.error(error));
    return () => {
      cancelled = true;
    };
  }, []);
  return data;
}

/** Asteroidengürtel, Jupiter-Trojaner und Kuipergürtel als Punkte. */
export function Belts() {
  const data = useBeltData();
  const dpr = useThree((s) => s.viewport.dpr);

  const geometry = useMemo(() => {
    if (!data) return null;
    const g = new BufferGeometry();
    // Three zeichnet nur Geometrien mit `position`; x trägt die große Halbachse.
    const position = new Float32Array(data.count * 3);
    for (let k = 0; k < data.count; k++) position[k * 3] = data.a[k] ?? 0;
    g.setAttribute('position', new BufferAttribute(position, 3));
    g.setAttribute('aE', new BufferAttribute(data.e, 1, true));
    g.setAttribute('aAngles', new BufferAttribute(data.angles, 4, true));
    g.setAttribute('aGroup', new BufferAttribute(data.group, 1, false));
    return g;
  }, [data]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uKnotAu: { value: KNOTS.map(([au]) => au) },
          uKnotScene: { value: KNOTS.map(([, d]) => d) },
          uDays: { value: 0 },
          uLevel: { value: 0 },
          uOrigin: { value: new Vector3() },
          uPointSize: { value: POINT_PX },
          uColors: { value: GROUP_COLORS.map((c) => new Color(c)) },
        },
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry?.dispose();
    },
    [geometry],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame(() => {
    const u = material.uniforms;
    if (!u.uDays || !u.uLevel || !u.uOrigin || !u.uPointSize) return;
    u.uDays.value = simTime.ut + JD_J2000 - BELT_EPOCH_JD;
    u.uLevel.value = world.level;
    (u.uOrigin.value as Vector3).set(world.origin.x, world.origin.y, world.origin.z);
    u.uPointSize.value = POINT_PX * dpr;
  });

  if (!geometry) return null;
  // Die Punkte liegen erst im Shader an ihrem Ort; die Begrenzungskugel der Geometrie
  // stimmt deshalb nicht, und Three dürfte sie nicht wegschneiden.
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
