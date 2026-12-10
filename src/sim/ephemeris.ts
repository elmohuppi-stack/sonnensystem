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
  HelioVector,
  MakeTime,
  RotateVector,
  Rotation_EQJ_ECL,
  RotationAxis,
  Vector,
} from 'astronomy-engine';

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
  const v = RotateVector(EQJ_TO_ECL, HelioVector(body(id), MakeTime(ut)));
  out.x = v.x;
  out.y = v.y;
  out.z = v.z;
  return out;
}

/**
 * Ein Umlauf um `centerUt`, gleichmäßig in der Zeit abgetastet: `count` Punkte als
 * x, y, z hintereinander, in AE (Ekliptik).
 */
export function sampleOrbit(
  id: string,
  periodDays: number,
  centerUt: number,
  count: number,
): Float64Array<ArrayBuffer> {
  const out = new Float64Array(count * 3);
  const p: Vec3 = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < count; i++) {
    helioEcliptic(id, centerUt + periodDays * (i / count - 0.5), p);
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
  const axis = RotationAxis(body(id), MakeTime(ut));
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
    const a = RotationAxis(body(id), MakeTime(0)).spin;
    const b = RotationAxis(body(id), MakeTime(0.01)).spin;
    const delta = ((b - a + 540) % 360) - 180;
    direction = delta >= 0 ? 1 : -1;
    spinDirections.set(id, direction);
  }
  return direction;
}
