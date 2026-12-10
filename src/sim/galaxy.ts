/**
 * Rechnungen für das Modell der Milchstraße: Spiralarme, galaktische Koordinaten und
 * die Punktwolke, die die Szene zeichnet. Ohne React und Three.js.
 *
 * Koordinaten:
 * - Galaktozentrisch (kpc): Zentrum im Nullpunkt, Sonne bei (0, R0, 0), Drehung der
 *   Galaxis von Norden gesehen im Uhrzeigersinn. Ein Punkt beim Winkel β liegt bei
 *   (R sin β, R cos β).
 * - Heliozentrisch galaktisch (kpc): X zum Zentrum (l = 0°), Y nach l = 90°, Z zum
 *   galaktischen Nordpol.
 * - Ekliptik J2000: wie der Rest der App.
 */
import {
  ARMS,
  BAR,
  DISK_RADIUS_KPC,
  EXTENSION_PITCH_DEG,
  LY_PER_KPC,
  R0_KPC,
  type SpiralArm,
} from '../data/milkyWay';
import type { Vec3 } from './ephemeris';

const DEG = Math.PI / 180;

/** Galaktisch → äquatorial (ICRS), die Transponierte der Hipparcos-Matrix. */
const GAL_TO_EQ = [
  [-0.0548755604, 0.4941094279, -0.867666149],
  [-0.8734370902, -0.44482963, -0.1980763734],
  [-0.4838350155, 0.7469822445, 0.4559837762],
] as const;

/** Schiefe der Ekliptik J2000, wie in astronomy-engine und scripts/fetch-hyg.py. */
const OBLIQUITY = 23.4392794 * DEG;

/** Heliozentrisch galaktisch → Ekliptik J2000; Einheit bleibt. */
export function galacticToEcliptic(v: Vec3, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  const [a, b, c] = GAL_TO_EQ;
  const x = a[0] * v.x + a[1] * v.y + a[2] * v.z;
  const y = b[0] * v.x + b[1] * v.y + b[2] * v.z;
  const z = c[0] * v.x + c[1] * v.y + c[2] * v.z;
  const co = Math.cos(OBLIQUITY);
  const so = Math.sin(OBLIQUITY);
  out.x = x;
  out.y = co * y + so * z;
  out.z = -so * y + co * z;
  return out;
}

/** Galaktozentrisch → heliozentrisch galaktisch. */
export function centricToHelio(gx: number, gy: number, gz: number, out: Vec3): Vec3 {
  out.x = R0_KPC - gy;
  out.y = gx;
  out.z = gz;
  return out;
}

/** Steigung in Grad beim Winkel β; jenseits des vermessenen Bereichs die Ergänzung. */
export function armPitch(arm: SpiralArm, betaDeg: number): number {
  const [from, to] = arm.betaRange;
  if (betaDeg < from || betaDeg > to) return EXTENSION_PITCH_DEG;
  return betaDeg <= arm.betaKink ? arm.pitchBefore : arm.pitchAfter;
}

/**
 * Radius des Arms beim Winkel β in kpc. Im vermessenen Bereich nach Reid u. a. 2019;
 * davor und dahinter läuft der Arm von dessen Enden mit EXTENSION_PITCH_DEG weiter.
 */
export function armRadius(arm: SpiralArm, betaDeg: number): number {
  const [from, to] = arm.betaRange;
  const inside = (b: number) =>
    arm.rKink *
    Math.exp(
      -(b - arm.betaKink) * DEG * Math.tan(armPitch(arm, Math.min(Math.max(b, from), to)) * DEG),
    );
  if (betaDeg < from) {
    return inside(from) * Math.exp(-(betaDeg - from) * DEG * Math.tan(EXTENSION_PITCH_DEG * DEG));
  }
  if (betaDeg > to) {
    return inside(to) * Math.exp(-(betaDeg - to) * DEG * Math.tan(EXTENSION_PITCH_DEG * DEG));
  }
  return inside(betaDeg);
}

/** So weit ergänzt das Modell die Hauptarme über den vermessenen Bereich, in Grad. */
const EXTEND_INWARD_DEG = 70;
const EXTEND_OUTWARD_DEG = 100;
/** Auf diesem Winkel sinkt die Dichte eines ergänzten Arms auf 1/e. */
const EXTENSION_FADE_DEG = 45;

/**
 * Bereich von β, den das Modell zeichnet: der vermessene, bei Hauptarmen ergänzt nach
 * innen bis zum Balken (3,2 kpc) und nach außen bis zum Rand der Scheibe, aber
 * höchstens um EXTEND_INWARD_DEG und EXTEND_OUTWARD_DEG.
 */
export function armDrawRange(arm: SpiralArm): [number, number] {
  const [from, to] = arm.betaRange;
  if (!arm.major) return [from - 15, to + 15];
  const k = Math.tan(EXTENSION_PITCH_DEG * DEG);
  const inner = to + Math.min(Math.log(armRadius(arm, to) / 3.2) / k / DEG, EXTEND_INWARD_DEG);
  const outer =
    from - Math.min(Math.log(DISK_RADIUS_KPC / armRadius(arm, from)) / k / DEG, EXTEND_OUTWARD_DEG);
  return [outer, Math.max(inner, to)];
}

/** Anteil der Sterne, die ein Arm beim Winkel β hat: 1 im vermessenen Bereich. */
export function armDensity(arm: SpiralArm, betaDeg: number): number {
  const [from, to] = arm.betaRange;
  const gap = Math.max(from - betaDeg, betaDeg - to, 0);
  return Math.exp(-gap / EXTENSION_FADE_DEG);
}

/** Kleiner, reproduzierbarer Zufallsgenerator (mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rand: () => number): number {
  const u = Math.max(rand(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

export interface GalaxyPoints {
  /** Heliozentrisch galaktisch in kpc. */
  positions: Float32Array;
  /** Linear, schon mit der Helligkeit verrechnet. */
  colors: Float32Array;
  /** Durchmesser in kpc; die Szene macht daraus Pixel, mindestens einen. */
  sizes: Float32Array;
}

type Rgb = readonly [number, number, number];

const BULGE: Rgb = [1.0, 0.8, 0.55];
const DISK: Rgb = [0.95, 0.85, 0.7];
const ARM: Rgb = [0.68, 0.8, 1.0];
const NEBULA: Rgb = [1.0, 0.42, 0.6];
const STAR_ARM: Rgb = [0.8, 0.88, 1.0];
const STAR_OLD: Rgb = [1.0, 0.9, 0.75];

/**
 * Zwei Sorten Punkte: weiche Lichtflecken, die übereinander das Leuchten von Scheibe,
 * Bulge und Armen ergeben, und kleine helle Punkte für einzelne Sterne. Die Flecken
 * haben eine Größe in kpc und wachsen beim Heranzoomen mit.
 */
const GLOW = {
  bulge: { size: 1.1, k: 0.01 },
  disk: { size: 1.2, k: 0.0035 },
  arm: { size: 0.6, k: 0.012 },
  nebula: { size: 0.22, k: 0.2 },
} as const;
const STAR = { size: 0.025, k: 0.45 } as const;
/** Anteil der Punkte, die als einzelne Sterne erscheinen. */
const STAR_FRACTION = 0.3;

/**
 * Punktwolke der Milchstraße: Balken und Bulge, eine Scheibe, die nach außen dünner
 * wird, und die Spiralarme mit rötlichen Sternentstehungsgebieten. Die ergänzten Teile
 * der Arme sind spärlicher besetzt als die vermessenen.
 */
export function generateGalaxy(count: number, seed = 20_191_008): GalaxyPoints {
  const rand = random(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const helio: Vec3 = { x: 0, y: 0, z: 0 };
  const barAngle = BAR.angleDeg * DEG;
  // Nahes Ende des Balkens: zur Sonne hin und zu positiver Länge (+x galaktozentrisch)
  const barX = Math.sin(barAngle);
  const barY = Math.cos(barAngle);

  const majors = ARMS.map((arm) => ({ arm, range: armDrawRange(arm) }));
  const weights = majors.map(({ arm, range }) => (range[1] - range[0]) * (arm.major ? 1 : 0.6));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let i = 0;
  const put = (gx: number, gy: number, gz: number, c: Rgb, k: number, size: number) => {
    centricToHelio(gx, gy, gz, helio);
    positions[i * 3] = helio.x;
    positions[i * 3 + 1] = helio.y;
    positions[i * 3 + 2] = helio.z;
    colors[i * 3] = c[0] * k;
    colors[i * 3 + 1] = c[1] * k;
    colors[i * 3 + 2] = c[2] * k;
    sizes[i] = size;
    i++;
  };
  /** Ein Fleck oder, mit STAR_FRACTION, ein einzelner Stern. */
  const glowOrStar = (
    gx: number,
    gy: number,
    gz: number,
    c: Rgb,
    glow: { size: number; k: number },
    star: Rgb,
  ) => {
    if (rand() < STAR_FRACTION) put(gx, gy, gz, star, STAR.k * (0.4 + rand()), STAR.size);
    else put(gx, gy, gz, c, glow.k * (0.6 + 0.8 * rand()), glow.size * (0.7 + 0.6 * rand()));
  };

  const nBulge = Math.round(count * 0.16);
  const nDisk = Math.round(count * 0.3);
  while (i < nBulge) {
    // Längliches Ellipsoid entlang des Balkens
    const along = gaussian(rand) * BAR.halfLengthKpc * 0.36;
    const across = gaussian(rand) * 0.75;
    const gz = gaussian(rand) * 0.4;
    glowOrStar(
      along * barX + across * barY,
      along * barY - across * barX,
      gz,
      BULGE,
      GLOW.bulge,
      STAR_OLD,
    );
  }
  while (i < nBulge + nDisk) {
    // Exponentialscheibe, Skalenlänge 2,6 kpc: Flächendichte R·e^(−R/h) über Gamma(2)
    const r = -2.6 * Math.log(Math.max(rand() * rand(), 1e-12));
    if (r > DISK_RADIUS_KPC || r < 1) continue;
    const beta = rand() * 2 * Math.PI;
    const gz = gaussian(rand) * (0.15 + 0.03 * r);
    glowOrStar(r * Math.sin(beta), r * Math.cos(beta), gz, DISK, GLOW.disk, STAR_OLD);
  }
  while (i < count) {
    let pick = rand() * totalWeight;
    let k = 0;
    while (k < weights.length - 1 && pick > (weights[k] ?? 0)) pick -= weights[k++] ?? 0;
    const pickArm = majors[k];
    if (!pickArm) continue;
    const { arm, range } = pickArm;
    const beta = range[0] + rand() * (range[1] - range[0]);
    if (rand() > armDensity(arm, beta)) continue;
    const r0 = armRadius(arm, beta);
    if (r0 > DISK_RADIUS_KPC + 1) continue;
    // Sterne füllen einen breiteren Streifen als die Maser, an denen Reid misst
    const width = Math.max(0.3, 1.5 * (arm.width + 0.036 * (r0 - arm.rKink)));
    const r = r0 + gaussian(rand) * width;
    const b = beta * DEG + (gaussian(rand) * 0.15) / Math.max(r, 1);
    const gz = gaussian(rand) * 0.08;
    const gx = r * Math.sin(b);
    const gy = r * Math.cos(b);
    if (rand() < 0.04) put(gx, gy, gz, NEBULA, GLOW.nebula.k * (0.5 + rand()), GLOW.nebula.size);
    else glowOrStar(gx, gy, gz, ARM, GLOW.arm, STAR_ARM);
  }
  return { positions, colors, sizes };
}

/** Ort eines Arms beim Winkel β, heliozentrisch galaktisch in kpc: für die Beschriftung. */
export function armLabelPoint(arm: SpiralArm, betaDeg: number, out: Vec3): Vec3 {
  const r = armRadius(arm, betaDeg);
  return centricToHelio(r * Math.sin(betaDeg * DEG), r * Math.cos(betaDeg * DEG), 0, out);
}

/** Ort des galaktischen Zentrums in Lichtjahren, Ekliptik J2000. */
export const GALACTIC_CENTER_LY: Vec3 = galacticToEcliptic({ x: R0_KPC * LY_PER_KPC, y: 0, z: 0 });

/** Galaktischer Nordpol als Einheitsvektor, Ekliptik J2000. */
export const GALACTIC_NORTH: Vec3 = galacticToEcliptic({ x: 0, y: 0, z: 1 });

/** So steil blickt die Übersicht auf die Scheibe der Milchstraße, in Grad über der Ebene. */
const GALAXY_VIEW_ELEVATION_DEG = 65;

/**
 * Blickrichtung (vom Zentrum zur Kamera) auf die Milchstraße, Ekliptik J2000: von
 * Norden, schräg über der Sonne. So liegt die Sonne vorn und das Zentrum in der Mitte.
 */
export const GALAXY_VIEW: Vec3 = (() => {
  const e = GALAXY_VIEW_ELEVATION_DEG * DEG;
  return galacticToEcliptic({ x: -Math.cos(e), y: 0, z: Math.sin(e) });
})();
