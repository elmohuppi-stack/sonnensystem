import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  type Group,
  type PerspectiveCamera,
  ShaderMaterial,
  type Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { emptyTail } from '../sim/comet';
import type { Vec3 } from '../sim/ephemeris';
import { simTime } from '../store';
import { tailAt, tailOffsetScene } from './cometView';
import { placeRelative, world } from './world';

/** Teilchen je Schweif: Ionen, Staub. */
const COUNTS = [3000, 5000] as const;
const COLORS = ['#7fb2ff', '#fff0d4'];
const COMA_COLOR = '#dcebff';
/** Radius der Koma im Verhältnis zur Länge des Ionenschweifs. */
const COMA_FRACTION = 0.04;
/**
 * Größte Punktgröße in CSS-Pixeln. Teilchen, die größer erschienen, blenden aus: Aus
 * der Nähe gäbe der Schweif sonst grobe Flecken statt feiner Teilchen.
 */
const MAX_POINT_PX = 14;

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  uniform vec3 uIon;
  uniform vec3 uDustControl;
  uniform vec3 uDustEnd;
  uniform float uTime;
  uniform float uActivity;
  uniform float uProjScale;
  uniform float uMaxPx;
  uniform vec3 uColors[2];

  attribute float aSeed;
  attribute vec3 aSide;
  attribute float aType;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float ion = length(uIon);
    vec3 dir = ion > 0.0 ? uIon / ion : vec3(1.0, 0.0, 0.0);
    vec3 helper = abs(dir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 e1 = normalize(cross(dir, helper));
    vec3 e2 = cross(dir, e1);

    vec3 p;
    float worldSize;
    float alpha;
    if (aType < 0.5) {
      // Ionenschweif: schnell, gerade, schmal, mit leicht welligen Strahlen
      float t = fract(aSeed + uTime * 0.22);
      float wave = sin(t * 9.0 + aSeed * 40.0 + uTime * 0.7) * 0.012;
      p = uIon * t + (e1 * (aSide.x * (0.012 + 0.05 * t) + wave) + e2 * aSide.y * (0.012 + 0.05 * t)) * ion;
      worldSize = ion * (0.006 + 0.012 * t);
      alpha = 0.35 * pow(1.0 - t, 1.2);
      vColor = uColors[0];
    } else {
      // Staubschweif: langsamer, gebogen, fächert auf
      float t = fract(aSeed + uTime * 0.07);
      float dust = length(uDustEnd);
      vec3 curve = 2.0 * (1.0 - t) * t * uDustControl + t * t * uDustEnd;
      p = curve + (e1 * aSide.x + e2 * aSide.y) * dust * (0.015 + 0.16 * t);
      worldSize = dust * (0.012 + 0.03 * t);
      alpha = 0.25 * pow(1.0 - t, 0.8);
      vColor = uColors[1];
    }

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float px = worldSize * uProjScale / max(-mv.z, 1e-9);
    // Zu kleine Teilchen werden 1 Pixel groß und dafür blasser, so bleibt die Helligkeit
    // erhalten. Zu große blenden aus.
    float size = clamp(px, 1.0, uMaxPx);
    alpha *= px < 1.0 ? px * px : 1.0 - smoothstep(uMaxPx * 0.6, uMaxPx, px);
    vAlpha = alpha * uActivity;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = size;
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    if (r > 1.0) discard;
    gl_FragColor = vec4(vColor, vAlpha * exp(-4.0 * r * r));
    #include <logdepthbuf_fragment>
  }
`;

/** Weicher, radialer Verlauf für die Koma: hell in der Mitte, nach außen ausklingend. */
function createComaTexture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.08, 'rgba(255,255,255,0.75)');
    g.addColorStop(0.3, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.65, 'rgba(255,255,255,0.05)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Normalverteilte Zufallszahl (Box-Muller), für die Breite von Schweif und Koma. */
function gaussian(): number {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

function createGeometry(): BufferGeometry {
  const total = COUNTS.reduce((a, b) => a + b, 0);
  const seed = new Float32Array(total);
  const side = new Float32Array(total * 3);
  const type = new Float32Array(total);
  let k = 0;
  COUNTS.forEach((count, kind) => {
    for (let i = 0; i < count; i++, k++) {
      seed[k] = Math.random();
      side[k * 3] = gaussian();
      side[k * 3 + 1] = gaussian();
      side[k * 3 + 2] = gaussian();
      type[k] = kind;
    }
  });
  const g = new BufferGeometry();
  // Three zeichnet nur Geometrien mit `position`; die Lage rechnet der Shader.
  g.setAttribute('position', new BufferAttribute(new Float32Array(total * 3), 3));
  g.setAttribute('aSeed', new BufferAttribute(seed, 1));
  g.setAttribute('aSide', new BufferAttribute(side, 3));
  g.setAttribute('aType', new BufferAttribute(type, 1));
  return g;
}

/** Schweif und Koma eines Kometen. Ohne Aktivität (weit draußen) unsichtbar. */
export function CometTail({ id }: { id: string }) {
  const group = useRef<Group>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const dpr = useThree((s) => s.viewport.dpr);
  const height = useThree((s) => s.size.height);
  const geometry = useMemo(createGeometry, []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
          uIon: { value: new Vector3() },
          uDustControl: { value: new Vector3() },
          uDustEnd: { value: new Vector3() },
          uTime: { value: 0 },
          uActivity: { value: 0 },
          uProjScale: { value: 1 },
          uMaxPx: { value: MAX_POINT_PX },
          uColors: { value: COLORS.map((c) => new Color(c)) },
        },
      }),
    [],
  );
  const coma = useRef<Sprite>(null);
  const comaMaterial = useMemo(
    () =>
      new SpriteMaterial({
        map: createComaTexture(),
        color: COMA_COLOR,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );
  const scratch = useMemo(() => ({ tail: emptyTail(), v: { x: 0, y: 0, z: 0 } as Vec3 }), []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(
    () => () => {
      comaMaterial.map?.dispose();
      comaMaterial.dispose();
    },
    [comaMaterial],
  );

  // Nach den Körpern (−0,5), damit Position und Ursprung dieses Frames gelten
  useFrame(({ clock }) => {
    const frame = world.bodies.get(id);
    const g = group.current;
    const u = material.uniforms;
    if (!frame || !g || !u.uIon || !u.uDustControl || !u.uDustEnd) return;
    const tail = tailAt(id, simTime.ut, frame.au, scratch.tail);
    g.visible = tail.activity > 0.005;
    if (!g.visible) return;

    placeRelative(frame.pos, g.position);
    const toUniform = (offset: Vec3, target: Vector3) => {
      const v = tailOffsetScene(world.level, frame.au, frame.pos, offset, scratch.v);
      target.set(v.x, v.y, v.z);
    };
    toUniform(tail.ion, u.uIon.value as Vector3);
    toUniform(tail.dustControl, u.uDustControl.value as Vector3);
    toUniform(tail.dustEnd, u.uDustEnd.value as Vector3);
    if (u.uTime) u.uTime.value = clock.elapsedTime;
    if (u.uActivity) u.uActivity.value = tail.activity;
    if (u.uProjScale) {
      u.uProjScale.value = (height * dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    }
    if (u.uMaxPx) u.uMaxPx.value = MAX_POINT_PX * dpr;

    // Koma: Aus der Nähe (bei echten Größen sitzt die Kamera mitten darin) blendet sie
    // aus, sonst wäre das ganze Bild hell.
    const radius = (u.uIon.value as Vector3).length() * COMA_FRACTION;
    if (coma.current) {
      coma.current.scale.setScalar(radius * 2);
      const distance = camera.position.distanceTo(g.position);
      const near = Math.min(Math.max((distance - radius * 0.3) / (radius * 1.2), 0), 1);
      comaMaterial.opacity = 0.9 * tail.activity * near * near * (3 - 2 * near);
    }
  }, -0.4);

  return (
    <group ref={group} visible={false}>
      {/* Die Teilchen liegen erst im Shader an ihrem Ort; nicht wegschneiden */}
      <points geometry={geometry} material={material} frustumCulled={false} />
      <sprite ref={coma} material={comaMaterial} />
    </group>
  );
}
