/**
 * Echte Positionen und Ausrichtungen aus astronomy-engine.
 *
 * astronomy-engine rechnet im äquatorialen System J2000 (EQJ). Die Szene braucht die
 * Ekliptik als Bahnebene, deshalb wird jeder Vektor erst nach Ekliptik J2000 gedreht
 * und dann in Szenenachsen umbenannt: Ekliptik (x, y, z) → Szene (x, z, −y). So liegt
 * die Erdbahn in der x-z-Ebene, +y ist ekliptischer Norden, und von oben gesehen
 * laufen die Planeten gegen den Uhrzeigersinn.
 */
import {
  type AxisInfo,
  Body,
  GeoMoon,
  HelioVector,
  JupiterMoons,
  type JupiterMoonsInfo,
  MakeTime,
  RotateVector,
  Rotation_ECL_EQJ,
  Rotation_EQJ_ECL,
  RotationAxis,
  Vector,
} from 'astronomy-engine';
import { type Pole, smallBodyById } from '../data/smallBodies';
import {
  anomalySampleTimes,
  type KeplerElements,
  keplerPosition,
  nearestPerihelion,
  orbitNormal,
  segmentedPosition,
  segmentIndex,
} from './kepler';
import { MOON_ELLIPSES } from './moonOrbits';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const BODIES: Record<string, Body> = {
  sun: Body.Sun,
  mercury: Body.Mercury,
  venus: Body.Venus,
  earth: Body.Earth,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
  pluto: Body.Pluto,
};

/** Zwergplaneten, Asteroiden und Kometen, die astronomy-engine nicht kennt (data/smallBodies.ts). */
export function isKeplerBody(id: string): boolean {
  return smallBodyById.has(id);
}

function body(id: string): Body {
  const b = BODIES[id];
  if (!b) throw new Error(`Unbekannter Himmelskörper: ${id}`);
  return b;
}

const EQJ_TO_ECL = Rotation_EQJ_ECL();

/** Ekliptik → Szene. `out` darf `v` sein. */
export function eclipticToScene(v: Vec3, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  const { x, y, z } = v;
  out.x = x;
  out.y = z;
  out.z = -y;
  return out;
}

/** Heliozentrische Position in AE, Ekliptik J2000. `ut`: Tage seit J2000. */
export function helioEcliptic(id: string, ut: number, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  const small = smallBodyById.get(id);
  if (small?.comet) return segmentedPosition(small.comet.segments, small.comet.blendDays, ut, out);
  if (small) return keplerPosition(small.orbit, ut, out);
  const v = RotateVector(EQJ_TO_ECL, HelioVector(body(id), MakeTime(ut)));
  out.x = v.x;
  out.y = v.y;
  out.z = v.z;
  return out;
}

/** Ellipse eines sehr exzentrischen Kleinkörpers um `ut`, sonst `undefined`. */
function eccentricOrbit(id: string, ut: number): KeplerElements | undefined {
  const small = smallBodyById.get(id);
  if (!small || small.orbit.e < 0.5) return undefined;
  const segments = small.comet?.segments;
  return segments ? segments[segmentIndex(segments, ut)]?.elements : small.orbit;
}

/**
 * Ein Umlauf um `centerUt`: `count` Punkte als x, y, z hintereinander, in AE
 * (Ekliptik). Gleichmäßig in der Zeit; bei Kometen gleichmäßig in der exzentrischen
 * Anomalie, von Aphel zu Aphel, sonst lägen im Perihel kaum Punkte.
 */
export function sampleOrbit(
  id: string,
  periodDays: number,
  centerUt: number,
  count: number,
): Float64Array<ArrayBuffer> {
  const out = new Float64Array(count * 3);
  const p: Vec3 = { x: 0, y: 0, z: 0 };
  const eccentric = eccentricOrbit(id, centerUt);
  const times = eccentric
    ? anomalySampleTimes(eccentric, nearestPerihelion(eccentric, centerUt), count)
    : undefined;
  for (let i = 0; i < count; i++) {
    helioEcliptic(id, times?.[i] ?? centerUt + periodDays * (i / count - 0.5), p);
    out[i * 3] = p.x;
    out[i * 3 + 1] = p.y;
    out[i * 3 + 2] = p.z;
  }
  return out;
}

/**
 * Ausrichtung eines Körpers in Szenenkoordinaten, passend zu Three.js-Kugeln: Deren
 * Textur hat Länge 0° bei lokal +x, Osten Richtung −z und Norden bei +y.
 */
export interface Orientation {
  /** Lokale Achsen der Kugel ohne Eigendrehung, in Szenenkoordinaten. */
  xAxis: Vec3;
  yAxis: Vec3;
  zAxis: Vec3;
  /** Drehung des Nullmeridians um die Nordachse in Radiant (IAU-Winkel W). */
  spin: number;
}

const ECL_TO_EQJ = Rotation_ECL_EQJ();
const poles = new Map<string, Pole>();

/**
 * Pol eines Kleinkörpers. Ohne bekannten Pol steht die Achse senkrecht auf der Bahn;
 * der Nullmeridian ist dann willkürlich, man sieht ohnehin keine Karte.
 */
function poleOf(id: string): Pole | undefined {
  const small = smallBodyById.get(id);
  if (!small) return undefined;
  if (small.pole) return small.pole;
  let pole = poles.get(id);
  if (!pole) {
    const n = orbitNormal(small.orbit);
    const q = RotateVector(ECL_TO_EQJ, new Vector(n.x, n.y, n.z, MakeTime(0)));
    pole = {
      ra: ((Math.atan2(q.y, q.x) * 180) / Math.PI + 360) % 360,
      dec: (Math.asin(q.z) * 180) / Math.PI,
      w0: 0,
    };
    poles.set(id, pole);
  }
  return pole;
}

/** Wie `RotationAxis` von astronomy-engine, auch für Kleinkörper. */
function rotationAxis(id: string, ut: number): AxisInfo {
  const small = smallBodyById.get(id);
  const pole = poleOf(id);
  if (!small || !pole) return RotationAxis(body(id), MakeTime(ut));
  const ra = (pole.ra * Math.PI) / 180;
  const dec = (pole.dec * Math.PI) / 180;
  const wdot = (360 * 24) / small.rotationPeriodHours;
  return {
    ra: pole.ra / 15,
    dec: pole.dec,
    spin: (((pole.w0 + wdot * ut) % 360) + 360) % 360,
    north: new Vector(
      Math.cos(dec) * Math.cos(ra),
      Math.cos(dec) * Math.sin(ra),
      Math.sin(dec),
      MakeTime(ut),
    ),
  };
}

function toScene(x: number, y: number, z: number, axis: AxisInfo, out: Vec3): Vec3 {
  return eclipticToScene(RotateVector(EQJ_TO_ECL, new Vector(x, y, z, axis.north.t)), out);
}

/**
 * Nach IAU: Der Nordpol zeigt nach Rektaszension α und Deklination δ, der Äquator
 * schneidet den Himmelsäquator bei α + 90°, und von dort zählt der Drehwinkel W.
 */
export function orientation(id: string, ut: number, out?: Orientation): Orientation {
  const o = out ?? {
    xAxis: { x: 0, y: 0, z: 0 },
    yAxis: { x: 0, y: 0, z: 0 },
    zAxis: { x: 0, y: 0, z: 0 },
    spin: 0,
  };
  const axis = rotationAxis(id, ut);
  const ra = (axis.ra * 15 * Math.PI) / 180;
  const n = axis.north;
  // Knoten (Länge 0° bei W = 0) und Nordpol im EQJ-System, dazu Länge 90° Ost = Nord × Knoten
  const kx = -Math.sin(ra);
  const ky = Math.cos(ra);
  const ex = -n.z * ky;
  const ey = n.z * kx;
  const ez = n.x * ky - n.y * kx;
  toScene(kx, ky, 0, axis, o.xAxis);
  toScene(n.x, n.y, n.z, axis, o.yAxis);
  // Osten liegt bei der Kugel auf −z
  toScene(-ex, -ey, -ez, axis, o.zAxis);
  o.spin = (axis.spin * Math.PI) / 180;
  return o;
}

const spinDirections = new Map<string, 1 | -1>();

/**
 * +1, wenn W mit der Zeit wächst, sonst −1. Venus und Uranus drehen rückwärts. Pluto
 * zählt nach IAU um seinen „positiven“ Pol und dreht deshalb vorwärts, obwohl dieser
 * Pol unter der Bahnebene liegt.
 */
export function spinDirection(id: string): 1 | -1 {
  let direction = spinDirections.get(id);
  if (direction === undefined) {
    const a = rotationAxis(id, 0).spin;
    const b = rotationAxis(id, 0.01).spin;
    const delta = ((b - a + 540) % 360) - 180;
    direction = delta >= 0 ? 1 : -1;
    spinDirections.set(id, direction);
  }
  return direction;
}

/** Astronomische Einheit in km, wie in data/bodies.ts. */
const AU_KM = 149_597_870.7;

/**
 * Titan, Triton, Phobos und Deimos fehlen in astronomy-engine. Für sie gilt eine
 * Kreisbahn in fester Ebene, angepasst an JPL Horizons (scripts/fit-moons.py): Lage
 * zur Epoche, Bahnnormale und Umlaufzeit. Fehler gegen Horizons: höchstens 3° zwischen
 * 2000 und 2050, bis 12° im Jahr 1950, weil die Bahnebenen langsam präzedieren.
 */
interface FittedOrbit {
  /** Einheitsvektor zum Mond zur Epoche, Ekliptik J2000. */
  p0: readonly [number, number, number];
  /** Bahnnormale (r × v), Ekliptik J2000. */
  h: readonly [number, number, number];
  periodDays: number;
  semiMajorAxisKm: number;
}

/** Epoche der angepassten Bahnen: 10.12.2026, 0 Uhr UT, in Tagen seit J2000. */
const FIT_EPOCH_UT = 2461384.5 - 2451545.0;

const FITTED: Record<string, FittedOrbit> = {
  phobos: {
    p0: [0.0334334132, 0.9987573002, 0.0369602771],
    h: [0.430933368, -0.0477725229, 0.9011183154],
    periodDays: 0.31891006605,
    semiMajorAxisKm: 9375,
  },
  deimos: {
    p0: [0.592584997, -0.7432224683, -0.3105855501],
    h: [0.4040318998, -0.0593165082, 0.9128196842],
    periodDays: 1.26244082865,
    semiMajorAxisKm: 23_457,
  },
  titan: {
    p0: [-0.9608815085, 0.2732292147, -0.0453047785],
    h: [0.0880625612, 0.456497786, 0.8853557232],
    periodDays: 15.94532096357,
    semiMajorAxisKm: 1_221_900,
  },
  triton: {
    p0: [0.7408689252, 0.6714705804, -0.0155079105],
    h: [-0.528203053, 0.5682217251, -0.6309719534],
    periodDays: 5.87684326181,
    semiMajorAxisKm: 354_800,
  },
};

const JUPITER_MOONS = new Set(['io', 'europa', 'ganymede', 'callisto']);
/** Die vier Monde kommen aus einem Aufruf; die letzten zwei Zeitpunkte bleiben gemerkt. */
const jupiterCache: { ut: number; info: JupiterMoonsInfo }[] = [];

function jupiterMoons(ut: number): JupiterMoonsInfo {
  const hit = jupiterCache.find((c) => c.ut === ut);
  if (hit) return hit.info;
  const info = JupiterMoons(MakeTime(ut));
  jupiterCache.unshift({ ut, info });
  jupiterCache.length = Math.min(jupiterCache.length, 2);
  return info;
}

function setEcliptic(v: Vec3, ut: number, out: Vec3): Vec3 {
  const e = RotateVector(EQJ_TO_ECL, new Vector(v.x, v.y, v.z, MakeTime(ut)));
  out.x = e.x;
  out.y = e.y;
  out.z = e.z;
  return out;
}

/** Hat dieser Mond eine Bahn? */
export function hasMoonOrbit(id: string): boolean {
  return id === 'moon' || JUPITER_MOONS.has(id) || id in FITTED || id in MOON_ELLIPSES;
}

/** Position des Monds relativ zu seinem Planeten in AE, Ekliptik J2000. */
export function moonOffsetEcliptic(id: string, ut: number, out: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 {
  if (id === 'moon') return setEcliptic(GeoMoon(MakeTime(ut)), ut, out);
  if (JUPITER_MOONS.has(id)) {
    const info = jupiterMoons(ut);
    return setEcliptic(info[id as 'io' | 'europa' | 'ganymede' | 'callisto'], ut, out);
  }
  const ellipse = MOON_ELLIPSES[id];
  if (ellipse) return keplerPosition(ellipse, ut, out);
  const f = FITTED[id];
  if (!f) throw new Error(`Unbekannter Mond: ${id}`);
  const [px, py, pz] = f.p0;
  const [hx, hy, hz] = f.h;
  // q = h × p0 zeigt in Bahnrichtung
  const qx = hy * pz - hz * py;
  const qy = hz * px - hx * pz;
  const qz = hx * py - hy * px;
  const theta = (2 * Math.PI * (ut - FIT_EPOCH_UT)) / f.periodDays;
  const a = f.semiMajorAxisKm / AU_KM;
  const c = Math.cos(theta) * a;
  const s = Math.sin(theta) * a;
  out.x = c * px + s * qx;
  out.y = c * py + s * qy;
  out.z = c * pz + s * qz;
  return out;
}

/**
 * Ein Umlauf des Monds um `centerUt`, relativ zum Planeten: `count` Punkte als x, y, z
 * hintereinander, in AE (Ekliptik).
 */
export function sampleMoonOrbit(
  id: string,
  periodDays: number,
  centerUt: number,
  count: number,
): Float64Array<ArrayBuffer> {
  const out = new Float64Array(count * 3);
  const p: Vec3 = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < count; i++) {
    moonOffsetEcliptic(id, centerUt + periodDays * (i / count - 0.5), p);
    out[i * 3] = p.x;
    out[i * 3 + 1] = p.y;
    out[i * 3 + 2] = p.z;
  }
  return out;
}

const normalize = (v: Vec3): Vec3 => {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  v.x /= l;
  v.y /= l;
  v.z /= l;
  return v;
};

/**
 * Ausrichtung eines gebunden rotierenden Monds in Szenenkoordinaten: Länge 0° zeigt
 * zum Planeten, die Drehachse steht senkrecht auf der Bahn. Nord ist wie bei der IAU
 * die Seite nördlich der Ekliptik; bei Triton, der rückwärts läuft, zeigt die
 * Bahnnormale nach Süden. `spin` ist immer 0, die Drehung steckt in den Achsen.
 */
export function moonOrientation(id: string, ut: number, out?: Orientation): Orientation {
  const o = out ?? {
    xAxis: { x: 0, y: 0, z: 0 },
    yAxis: { x: 0, y: 0, z: 0 },
    zAxis: { x: 0, y: 0, z: 0 },
    spin: 0,
  };
  const r = moonOffsetEcliptic(id, ut, { x: 0, y: 0, z: 0 });
  // Bahnnormale aus zwei Positionen kurz nacheinander (ein Hundertstel Umlauf)
  const f = FITTED[id];
  const ellipse = MOON_ELLIPSES[id];
  const period = f?.periodDays ?? (ellipse?.n ? 360 / ellipse.n : id === 'moon' ? 27.3 : 1.77);
  const step = period / 100;
  const later = moonOffsetEcliptic(id, ut + step, { x: 0, y: 0, z: 0 });
  const north = normalize({
    x: r.y * later.z - r.z * later.y,
    y: r.z * later.x - r.x * later.z,
    z: r.x * later.y - r.y * later.x,
  });
  if (north.z < 0) {
    north.x = -north.x;
    north.y = -north.y;
    north.z = -north.z;
  }
  // Zum Planeten, senkrecht zur Achse
  const d = -(r.x * north.x + r.y * north.y + r.z * north.z);
  const toParent = normalize({
    x: -r.x + d * north.x,
    y: -r.y + d * north.y,
    z: -r.z + d * north.z,
  });
  eclipticToScene(toParent, o.xAxis);
  eclipticToScene(north, o.yAxis);
  const { xAxis: x, yAxis: y } = o;
  o.zAxis.x = x.y * y.z - x.z * y.y;
  o.zAxis.y = x.z * y.x - x.x * y.z;
  o.zAxis.z = x.x * y.y - x.y * y.x;
  o.spin = 0;
  return o;
}
