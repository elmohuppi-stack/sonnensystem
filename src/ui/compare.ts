/**
 * Größenvergleich zweier Körper: Auswahl, Anordnung im Bild und der Satz darunter.
 */
import { planets, type RingDisplay, sun } from '../data/bodies';
import { moons } from '../data/moons';
import { smallBodies } from '../data/smallBodies';
import { SUN_COLOR } from '../data/sunInfo';
import { number } from './format';

export type CompareGroup = 'Sonne' | 'Planeten' | 'Zwergplaneten und Kleinkörper' | 'Monde';

export interface ComparableBody {
  id: string;
  name: string;
  group: CompareGroup;
  diameterKm: number;
  color: string;
  texture?: string;
  ring?: RingDisplay;
  /** Halbachsen relativ zum mittleren Radius, wie in der Szene. */
  shape?: readonly [number, number, number];
  /** Leuchtet selbst: ohne Schattenseite. */
  glows?: boolean;
  /** m/s², falls bekannt. */
  gravity?: number;
  /** Stunden; `null` heißt gebunden an den Planeten, ohne Wert unbekannt. */
  rotationHours?: number | null;
  orbitDays?: number;
  /** Worum der Körper läuft: „die Sonne“, „Jupiter“. */
  orbits?: string;
}

const helio = [...planets, ...smallBodies].map(
  (b): ComparableBody => ({
    id: b.id,
    name: b.name,
    group: b.kind === 'planet' ? 'Planeten' : 'Zwergplaneten und Kleinkörper',
    diameterKm: b.diameterKm,
    color: b.display.surfaceColor ?? b.display.color,
    texture: b.display.texture,
    ring: b.display.ring,
    shape: b.display.shape,
    gravity: b.surfaceGravity,
    rotationHours: b.rotationPeriodHours,
    orbitDays: b.orbitalPeriodDays,
    orbits: 'die Sonne',
  }),
);

const parentName = new Map([...planets, ...smallBodies].map((b) => [b.id, b.name]));

export const COMPARABLE: readonly ComparableBody[] = [
  {
    id: 'sun',
    name: 'Sonne',
    group: 'Sonne',
    diameterKm: 2 * sun.radiusKm,
    color: SUN_COLOR,
    texture: sun.display.texture,
    glows: true,
    gravity: sun.surfaceGravity,
    rotationHours: sun.rotationPeriodHours,
  },
  ...helio.filter((b) => b.group === 'Planeten'),
  ...helio.filter((b) => b.group !== 'Planeten'),
  ...moons.map(
    (m): ComparableBody => ({
      id: m.id,
      name: m.name,
      group: 'Monde',
      diameterKm: m.diameterKm,
      color: m.display.color,
      texture: m.display.texture,
      shape: m.display.shape,
      gravity: m.surfaceGravity,
      rotationHours: m.rotationUnknown ? undefined : null,
      orbitDays: m.orbitalPeriodDays,
      orbits: parentName.get(m.parentId),
    }),
  ),
];

export const comparableById = new Map(COMPARABLE.map((b) => [b.id, b]));

/** Partner, mit dem der Vergleich beginnt: die Erde, für die Erde selbst der Mond. */
export function defaultPartner(id: string): string {
  return id === 'earth' ? 'moon' : 'earth';
}

/** Mit Artikel, wo er im Deutschen dazugehört: „die Erde“, „der Mond“, aber „Mars“. */
export function withArticle(name: string): string {
  if (name === 'Erde' || name === 'Sonne' || name === 'Venus') return `die ${name}`;
  if (name === 'Mond') return `der ${name}`;
  return name;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const BIG: readonly [number, string][] = [
  [1e18, 'Trillionen'],
  [1e15, 'Billiarden'],
  [1e12, 'Billionen'],
  [1e9, 'Milliarden'],
  [1e6, 'Millionen'],
];

/** 1408 → „rund 1.400-mal“, 1.3e6 → „rund 1,3 Millionen Mal“, 3.4 → „3,4-mal“. */
function timesText(value: number): string {
  for (const [unit, word] of BIG) {
    if (value >= unit) {
      const v = value / unit;
      return `rund ${number(v, v < 10 ? 1 : 0)} ${word} Mal`;
    }
  }
  if (value < 10) return `${number(value, 1)}-mal`;
  const digits = Math.floor(Math.log10(value)) - 1;
  const rounded = Math.round(value / 10 ** digits) * 10 ** digits;
  return `${rounded === value ? '' : 'rund '}${number(rounded, 0)}-mal`;
}

/** „Jupiter ist 11,2-mal so breit wie die Erde. Die Erde passt rund 1.400-mal hinein.“ */
export function compareSentence(a: ComparableBody, b: ComparableBody): string {
  if (a.id === b.id) return `Zweimal ${withArticle(a.name)}: Beide sind gleich groß.`;
  const [big, small] = a.diameterKm >= b.diameterKm ? [a, b] : [b, a];
  const ratio = big.diameterKm / small.diameterKm;
  if (ratio < 1.1) {
    return `${capitalize(withArticle(a.name))} und ${withArticle(b.name)} sind fast gleich groß.`;
  }
  const width =
    ratio < 10
      ? `${number(ratio, 1)}-mal`
      : ratio < 1000
        ? `${number(ratio, 0)}-mal`
        : timesText(ratio);
  return `${capitalize(withArticle(big.name))} ist ${width} so breit wie ${withArticle(small.name)}. ${capitalize(withArticle(small.name))} passt ${timesText(ratio ** 3)} hinein.`;
}

export interface Placed {
  /** Mitte in Pixeln, vom Mittelpunkt des Bilds aus; y nach oben. */
  x: number;
  y: number;
  /** Radius in Pixeln. */
  r: number;
}

/** Halbe Breite in Vielfachen des Radius, mit Ring. */
function halfWidth(body: ComparableBody): number {
  return Math.max(body.ring?.outerRadius ?? 1, body.shape?.[0] ?? 1);
}

/**
 * Beide Körper im selben Maßstab nebeneinander, unten bündig wie auf einem Regal. Der
 * größere füllt das Bild in der Höhe oder beide zusammen in der Breite.
 */
export function compareLayout(
  a: ComparableBody,
  b: ComparableBody,
  width: number,
  height: number,
  pad = 12,
  gap = 16,
): [Placed, Placed] {
  const [ra, rb] = [a.diameterKm / 2, b.diameterKm / 2];
  const [wa, wb] = [ra * halfWidth(a), rb * halfWidth(b)];
  const byWidth = Math.max(width - 2 * pad - gap, 1) / (2 * (wa + wb));
  const byHeight = Math.max(height - 2 * pad, 1) / (2 * Math.max(ra, rb));
  const s = Math.min(byWidth, byHeight);
  const total = 2 * (wa + wb) * s + gap;
  const floor = -Math.max(ra, rb) * s;
  return [
    { x: -total / 2 + wa * s, y: floor + ra * s, r: ra * s },
    { x: total / 2 - wb * s, y: floor + rb * s, r: rb * s },
  ];
}
