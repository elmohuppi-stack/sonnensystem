/**
 * Rechnungen für die Lokale Gruppe: Ort, Leuchtkraft und Form jeder Galaxie aus dem
 * Katalog (localGroup.ts) und die Punktwolke, die die Szene zeichnet. Ohne React und
 * Three.js. Alle Orte in kpc, Ekliptik J2000, von der Sonne aus.
 */
import { LOCAL_GROUP, type LocalGalaxyRow } from '../data/localGroup';
import { LY_PER_KPC } from '../data/milkyWay';
import type { Vec3 } from './ephemeris';
import { GALACTIC_CENTER_LY, GALACTIC_NORTH, gaussian, random } from './galaxy';

const DEG = Math.PI / 180;
/** Absolute Helligkeit der Sonne im V-Band. */
const SUN_ABS_MAG_V = 4.83;

export interface LocalGalaxy {
  name: string;
  id: string | null;
  pos: Vec3;
  kpc: number;
  absMag: number;
  /** Leuchtkraft im sichtbaren Licht, in Sonnen. */
  luminosity: number;
  halfLightKpc: number;
  ellipticity: number;
  /** Große Achse am Himmel, Einheitsvektor. */
  major: Vec3;
}

export function toGalaxy(row: LocalGalaxyRow): LocalGalaxy {
  const [name, id, x, y, z, absMag, halfLightKpc, ellipticity, ax, ay, az] = row;
  return {
    name,
    id,
    pos: { x, y, z },
    kpc: Math.hypot(x, y, z),
    absMag,
    luminosity: 10 ** (-0.4 * (absMag - SUN_ABS_MAG_V)),
    halfLightKpc,
    ellipticity,
    major: { x: ax, y: ay, z: az },
  };
}

export const LOCAL_GALAXIES: readonly LocalGalaxy[] = LOCAL_GROUP.map(toGalaxy);

export const localGalaxyById = new Map(
  LOCAL_GALAXIES.filter((g) => g.id !== null).map((g) => [g.id as string, g] as const),
);

/**
 * Scheibengalaxien, deren Form der Katalog nicht kennt: Skalenlänge der Scheibe (kpc),
 * Neigung gegen die Sichtlinie (0° = von oben) und Anteil der Bulge. Andromeda nach
 * Courteau u. a. 2011, die übrigen gerundet; Positionswinkel aus dem Katalog.
 */
interface DiskShape {
  scaleKpc: number;
  inclinationDeg: number;
  /** Positionswinkel der großen Achse, falls der Katalog keinen hat. */
  paDeg?: number;
  bulge: number;
  arms: number;
  points: number;
}

export const DISKS: Record<string, DiskShape> = {
  andromeda: { scaleKpc: 5.3, inclinationDeg: 77, bulge: 0.22, arms: 2, points: 26_000 },
  triangulum: {
    scaleKpc: 1.5,
    inclinationDeg: 54,
    paDeg: 23,
    bulge: 0.04,
    arms: 2,
    points: 8_000,
  },
  lmc: { scaleKpc: 1.5, inclinationDeg: 35, paDeg: 150, bulge: 0.12, arms: 1, points: 6_000 },
};

/** Die Kleine Magellansche Wolke: ein unregelmäßiger, länglicher Haufen, 1 kpc groß. */
const SMC_SIGMA_KPC = 1.0;

export interface PointCloud {
  /** kpc, Ekliptik J2000. */
  positions: Float32Array;
  colors: Float32Array;
  /** Durchmesser in kpc, wie in MilkyWay.tsx. */
  sizes: Float32Array;
}

type Rgb = readonly [number, number, number];
const OLD: Rgb = [1.0, 0.85, 0.65];
const YOUNG: Rgb = [0.7, 0.82, 1.0];
const DWARF: Rgb = [1.0, 0.92, 0.8];

function cross(a: Vec3, b: Vec3): Vec3 {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

function normalize(v: Vec3): Vec3 {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

/** Achse am Himmel zum Positionswinkel `paDeg`, gedreht aus der großen Achse des Katalogs. */
function skyAxes(g: LocalGalaxy, paDeg?: number): { major: Vec3; minor: Vec3; los: Vec3 } {
  const los = normalize(g.pos);
  let major = g.major;
  if (paDeg !== undefined) {
    // Der Katalog liefert bei PA 0 die Richtung nach Norden; um los um paDeg drehen
    const north = g.major;
    const east = cross(north, los);
    const s = Math.sin(paDeg * DEG);
    const c = Math.cos(paDeg * DEG);
    major = normalize({
      x: s * east.x + c * north.x,
      y: s * east.y + c * north.y,
      z: s * east.z + c * north.z,
    });
  }
  return { major, minor: normalize(cross(los, major)), los };
}

/** Wie viele Punkte eine Zwerggalaxie bekommt: mit der Leuchtkraft, aber gedämpft. */
export function dwarfPoints(luminosity: number): number {
  return Math.round(Math.min(Math.max(5 * luminosity ** 0.28, 24), 1500));
}

/**
 * Flächenhelligkeit, die die Flecken einer Galaxie übereinander ergeben: große
 * Galaxien wie die Scheibe der Milchstraße, Zwerge blasser. Aus der Flächenhelligkeit
 * folgt die Helligkeit je Fleck; beim Herauszoomen wird die Galaxie dann von selbst
 * kleiner und schwächer, wie am echten Himmel.
 */
export function surfaceBrightness(luminosity: number): number {
  return Math.min(Math.max(0.05 * (luminosity / 1e6) ** 0.22, 0.03), 0.35);
}

/**
 * Helligkeit je Fleck: Flächenhelligkeit geteilt durch die Zahl der Flecken, die sich
 * im Mittel überdecken (Flecken der Größe `size` auf einer Fläche mit Radius `radius`).
 */
function glowBrightness(sb: number, count: number, size: number, radius: number): number {
  const overlap = (count * size * size) / (4 * radius * radius);
  return sb / Math.max(overlap, 1);
}

/** Einzelne Sterne: hell genug, dass auch eine ferne Zwerggalaxie als Punkt bleibt. */
function starBrightness(luminosity: number, count: number): number {
  return Math.min(0.35, 0.05 + (0.3 * (luminosity / 1e9) ** 0.3) / Math.sqrt(count / 100));
}

/**
 * Punktwolke aller Galaxien der Lokalen Gruppe außer der Milchstraße, die MilkyWay.tsx
 * zeichnet. Ein Teil der Punkte sind einzelne Sterne (klein und hell, sie bleiben
 * auch von weitem sichtbar), der Rest weiche Flecken, die mit dem Zoom wachsen.
 */
export function generateLocalGroup(seed = 2012): PointCloud {
  const rand = random(seed);
  const counts = LOCAL_GALAXIES.map((g) => {
    if (g.id && DISKS[g.id]) return DISKS[g.id]?.points ?? 0;
    if (g.id === 'smc') return 3_000;
    return dwarfPoints(g.luminosity);
  });
  const total = counts.reduce((a, b) => a + b, 0);
  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);
  let i = 0;
  const put = (p: Vec3, c: Rgb, k: number, size: number) => {
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
    colors[i * 3] = c[0] * k;
    colors[i * 3 + 1] = c[1] * k;
    colors[i * 3 + 2] = c[2] * k;
    sizes[i] = size;
    i++;
  };
  const at = (g: LocalGalaxy, a: Vec3, b: Vec3, c: Vec3, u: number, v: number, w: number) => ({
    x: g.pos.x + a.x * u + b.x * v + c.x * w,
    y: g.pos.y + a.y * u + b.y * v + c.y * w,
    z: g.pos.z + a.z * u + b.z * v + c.z * w,
  });

  LOCAL_GALAXIES.forEach((g, n) => {
    const count = counts[n] ?? 0;
    const sb = surfaceBrightness(g.luminosity);
    const starK = starBrightness(g.luminosity, count);
    const disk = g.id ? DISKS[g.id] : undefined;
    if (disk) {
      const { major, minor, los } = skyAxes(g, disk.paDeg);
      // Normale der Scheibe: um die Neigung aus der Sichtlinie zur kleinen Achse gekippt
      const inc = disk.inclinationDeg * DEG;
      const normal = normalize({
        x: -los.x * Math.cos(inc) + minor.x * Math.sin(inc),
        y: -los.y * Math.cos(inc) + minor.y * Math.sin(inc),
        z: -los.z * Math.cos(inc) + minor.z * Math.sin(inc),
      });
      const side = cross(normal, major);
      const h = disk.scaleKpc;
      // Die Scheibe ist innen dichter als im Mittel bis 3 Skalenlängen
      const glowK = 4 * glowBrightness(sb, count * 0.9, h * 0.5, h * 3);
      for (let k = 0; k < count; k++) {
        // Wenige Einzelsterne: Die Scheibe soll leuchten, nicht flimmern
        const star = rand() < 0.1;
        if (rand() < disk.bulge) {
          put(
            at(
              g,
              major,
              side,
              normal,
              gaussian(rand) * h * 0.2,
              gaussian(rand) * h * 0.2,
              gaussian(rand) * h * 0.15,
            ),
            OLD,
            star ? starK : glowK * 1.4,
            star ? 0.02 : h * 0.25,
          );
          continue;
        }
        // Exponentialscheibe mit leichten Spiralarmen, abgelehnt nach Winkel
        let r = 0;
        let phi = 0;
        for (;;) {
          r = -h * Math.log(Math.max(rand() * rand(), 1e-12));
          phi = rand() * 2 * Math.PI;
          const arm = Math.cos(
            disk.arms * (phi - Math.log(Math.max(r, 0.1) / h) / Math.tan(18 * DEG)),
          );
          if (rand() < 0.55 + 0.45 * arm) break;
        }
        if (r > h * 6) r = h * 6 * rand();
        put(
          at(
            g,
            major,
            side,
            normal,
            r * Math.cos(phi),
            r * Math.sin(phi),
            gaussian(rand) * h * 0.04,
          ),
          r < h ? OLD : YOUNG,
          star ? starK : glowK,
          star ? 0.02 : h * 0.5,
        );
      }
      return;
    }
    const { major, minor, los } = skyAxes(g);
    // Zwerggalaxie oder SMC: Ellipsoid, große Achse am Himmel, Tiefe wie die kleine Achse
    const sigma = g.id === 'smc' ? SMC_SIGMA_KPC : Math.max(g.halfLightKpc, 0.02) / 1.18;
    const ratio = 1 - g.ellipticity;
    const depth = g.id === 'smc' ? 2 : ratio;
    const color = g.id === 'smc' ? YOUNG : DWARF;
    const glowK = glowBrightness(sb, count * 0.65, sigma * 1.2, sigma * 2);
    for (let k = 0; k < count; k++) {
      const star = rand() < 0.35;
      const p = at(
        g,
        major,
        minor,
        los,
        gaussian(rand) * sigma,
        gaussian(rand) * sigma * ratio,
        gaussian(rand) * sigma * depth,
      );
      put(p, color, star ? starK : glowK, star ? 0.02 : sigma * 1.2);
    }
  });
  return { positions, colors, sizes };
}

/** Zentrum der Milchstraße in kpc, Ekliptik: für Beschriftung und Übersicht. */
export const MILKY_WAY_CENTER_KPC: Vec3 = {
  x: GALACTIC_CENTER_LY.x / LY_PER_KPC,
  y: GALACTIC_CENTER_LY.y / LY_PER_KPC,
  z: GALACTIC_CENTER_LY.z / LY_PER_KPC,
};

/**
 * Mitte der Übersicht: halbwegs zwischen Milchstraße und Andromeda, wo ungefähr der
 * Schwerpunkt der Lokalen Gruppe liegt (beide sind etwa gleich schwer).
 */
export function localGroupCenter(): Vec3 {
  const m31 = localGalaxyById.get('andromeda')?.pos ?? { x: 0, y: 0, z: 0 };
  const mw = MILKY_WAY_CENTER_KPC;
  return { x: (m31.x + mw.x) / 2, y: (m31.y + mw.y) / 2, z: (m31.z + mw.z) / 2 };
}

/**
 * Blickrichtung (von der Mitte zur Kamera) auf die Lokale Gruppe, Ekliptik: quer zur
 * Linie Milchstraße–Andromeda, schräg von galaktisch Norden. So liegen beide großen
 * Galaxien nebeneinander im Bild.
 */
export const LOCAL_GROUP_VIEW: Vec3 = (() => {
  const m31 = localGalaxyById.get('andromeda')?.pos ?? { x: 1, y: 0, z: 0 };
  const mw = MILKY_WAY_CENTER_KPC;
  const axis = normalize({ x: m31.x - mw.x, y: m31.y - mw.y, z: m31.z - mw.z });
  const n = GALACTIC_NORTH;
  const along = n.x * axis.x + n.y * axis.y + n.z * axis.z;
  const up = normalize({
    x: n.x - along * axis.x,
    y: n.y - along * axis.y,
    z: n.z - along * axis.z,
  });
  const side = cross(axis, up);
  return normalize({ x: up.x + 0.8 * side.x, y: up.y + 0.8 * side.y, z: up.z + 0.8 * side.z });
})();
