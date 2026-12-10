import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { type Group, Vector3 } from 'three';
import { localGalaxyInfos } from '../data/localGroupInfo';
import { LY_PER_KPC, milkyWayInfo } from '../data/milkyWay';
import type { Vec3 } from '../sim/ephemeris';
import { generateLocalGroup, localGalaxyById, MILKY_WAY_CENTER_KPC } from '../sim/localGroup';
import { useSim } from '../store';
import { placeKpcGroup, updateGlowUniforms, useGlowPoints } from './glowPoints';
import { overlaps, projectToScreen, type Rect, setVisible } from './labelLayout';
import { sceneUnitsPerLy } from './layout';
import { smoothstep } from './smoothstep';
import { world } from './world';

/**
 * Ab dieser Entfernung der Kamera von der Sonne (Lichtjahre) erscheint die Lokale
 * Gruppe; in ihrer eigenen Stufe immer, auch nah an den Magellanschen Wolken. In der
 * Übersicht der Milchstraße bleibt sie aus, sonst stünde die Sagittarius-Zwerggalaxie
 * als heller Fleck über dem Zentrum.
 */
const FADE_IN_LY: readonly [number, number] = [250_000, 600_000];
/** Ekliptik → Szene (x, z, −y) als Spalten. */
const AXES: readonly [Vec3, Vec3, Vec3] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 0, z: -1 },
  { x: 0, y: 1, z: 0 },
];

interface LabelSpec {
  id: string;
  name: string;
  color: string;
  /** Ort in der Gruppe: kpc, Ekliptik. */
  local: Vector3;
  widthPx: number;
}

/** Milchstraße und Andromeda zuerst, dann nach Leuchtkraft. */
const LABELS: readonly LabelSpec[] = [
  {
    id: milkyWayInfo.id,
    name: 'Milchstraße · Sie sind hier',
    color: milkyWayInfo.display.color,
    local: new Vector3(MILKY_WAY_CENTER_KPC.x, MILKY_WAY_CENTER_KPC.y, MILKY_WAY_CENTER_KPC.z),
    widthPx: 170,
  },
  ...[...localGalaxyInfos]
    .sort(
      (a, b) =>
        (localGalaxyById.get(b.id)?.luminosity ?? 0) - (localGalaxyById.get(a.id)?.luminosity ?? 0),
    )
    .map((info) => {
      const p = localGalaxyById.get(info.id)?.pos ?? { x: 0, y: 0, z: 0 };
      return {
        id: info.id,
        name: info.name,
        color: info.display.color,
        local: new Vector3(p.x, p.y, p.z),
        widthPx: info.name.length * 6.2 + 14,
      };
    }),
];

/** Halbe Höhe eines Namens in Pixeln und Abstand zum Punkt. */
const LABEL_HALF_HEIGHT_PX = 9;
const LABEL_OFFSET_PX = 8;

/**
 * Die Lokale Gruppe: rund 95 Galaxien bis 1.500 kpc an ihrem gemessenen Ort (Katalog
 * von McConnachie). Andromeda, die Dreiecksgalaxie und die Große Magellansche Wolke
 * sind geneigte Scheiben, die übrigen Ellipsoide nach ihrer gemessenen Form am Himmel.
 * Die Milchstraße selbst zeichnet MilkyWay.tsx.
 */
export function LocalGroup() {
  const root = useRef<Group>(null);
  const labels = useRef(new Map<string, HTMLDivElement>());
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const selectedId = useSim((s) => s.selectedId);
  const { geometry, material, uniforms } = useGlowPoints(() => generateLocalGroup(), 'lg');
  const scratch = useMemo(() => ({ v: new Vector3(), placed: [] as Rect[] }), []);

  // Nach NearStars (−0,4), das den Abstand der Kamera zur Sonne rechnet
  useFrame(({ camera }) => {
    const group = root.current;
    if (!group) return;
    const own = useSim.getState().stage === 'gruppe';
    const opacity = own ? 1 : smoothstep(world.view.sunDistanceLy, FADE_IN_LY[0], FADE_IN_LY[1]);
    group.visible = opacity > 0.001;
    if (!group.visible) {
      for (const el of labels.current.values()) setVisible(el, false);
      return;
    }
    const k = LY_PER_KPC * sceneUnitsPerLy(world.level);
    placeKpcGroup(group, AXES, k);
    updateGlowUniforms(uniforms, camera, size.height, dpr, k, opacity);

    // Namen entflechten; der gewählte geht vor
    const show = opacity > 0.6;
    const { v, placed } = scratch;
    placed.length = 0;
    const selected = useSim.getState().selectedId;
    const ordered = selected
      ? [...LABELS].sort((a, b) => +(b.id === selected) - +(a.id === selected))
      : LABELS;
    for (const spec of ordered) {
      const el = labels.current.get(spec.id);
      if (!el) continue;
      const front = projectToScreen(v.copy(spec.local).applyMatrix4(group.matrixWorld), camera);
      const px = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      // Passt der Name rechts nicht mehr hin, steht er links vom Punkt
      const flip = px + LABEL_OFFSET_PX + spec.widthPx > size.width;
      const x = flip ? px - LABEL_OFFSET_PX - spec.widthPx : px + LABEL_OFFSET_PX;
      const rect: Rect = [x, y - LABEL_HALF_HEIGHT_PX, x + spec.widthPx, y + LABEL_HALF_HEIGHT_PX];
      const onScreen = front && rect[0] > 0 && rect[2] <= size.width && y > 0 && y < size.height;
      const free = show && onScreen && placed.every((r) => !overlaps(r, rect));
      if (free) placed.push(rect);
      const shift = flip ? 'translateX(calc(-100% - 16px))' : '';
      if (el.style.transform !== shift) el.style.transform = shift;
      setVisible(el, free);
    }
  }, -0.35);

  const { select, goToStage } = useSim.getState();

  return (
    <group ref={root} visible={false} matrixAutoUpdate={false}>
      <points geometry={geometry} material={material} frustumCulled={false} />
      {LABELS.map((spec) => (
        <group key={spec.id} position={spec.local}>
          <Html zIndexRange={[6, 0]} style={{ pointerEvents: 'none' }}>
            <div
              ref={(el) => {
                if (el) labels.current.set(spec.id, el);
              }}
              style={{ visibility: 'hidden' }}
            >
              <button
                type="button"
                onClick={() =>
                  spec.id === milkyWayInfo.id ? goToStage('galaxis') : select(spec.id)
                }
                className={`pointer-events-auto block translate-x-2 -translate-y-1/2 rounded px-1 text-[11px] whitespace-nowrap transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400 ${
                  spec.id === selectedId || spec.id === milkyWayInfo.id
                    ? 'bg-black/50 font-semibold text-white'
                    : 'bg-black/30 text-white/80'
                }`}
                style={{ borderLeft: `2px solid ${spec.color}` }}
              >
                {spec.name}
              </button>
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}
