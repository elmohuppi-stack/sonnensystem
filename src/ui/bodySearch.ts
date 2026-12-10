/**
 * Suche nach Himmelskörpern: deutsch oder englisch, ohne Rücksicht auf Groß- und
 * Kleinschreibung oder Akzente, mit einem Tippfehler Spielraum.
 */
import { type HelioBody, planets } from '../data/bodies';
import { localGalaxyInfos } from '../data/localGroupInfo';
import { milkyWayInfo } from '../data/milkyWay';
import { type Moon, moons } from '../data/moons';
import { type Feature, features } from '../data/outer';
import { smallBodies, smallBodyById } from '../data/smallBodies';
import { namedStars } from '../data/stars';
import { sunInfo } from '../data/sunInfo';

export interface SearchEntry {
  id: string;
  name: string;
  /** Kurze Einordnung: „Planet“, „Mond des Jupiter“, „Komet“ … */
  hint: string;
  color: string;
  /** Alle Namen, normalisiert. */
  terms: readonly string[];
}

/** Weitere Namen, unter denen man einen Körper sucht. */
const ALIASES: Record<string, readonly string[]> = {
  moon: ['Erdmond', 'Luna'],
  halley: ['Halleyscher Komet', 'Komet Halley'],
  heliosphere: ['Heliopause', 'Termination Shock', 'Sonnenwind'],
  oort: ['Oortwolke', 'Oort'],
  planet9: ['Planet X', 'Planet 9', 'Neunter Planet', 'Persephone', 'Caelus'],
  milkyway: ['Galaxis', 'Galaxie', 'Sagittarius A*', 'Spiralarme'],
  andromeda: ['Andromedanebel', 'M31', 'Andromeda'],
  triangulum: ['Dreiecksnebel', 'M33'],
  lmc: ['LMC', 'Magellansche Wolke'],
  smc: ['SMC', 'Magellansche Wolke'],
  'sagittarius-dwarf': ['Sagittarius dSph', 'SagDEG'],
  m110: ['NGC 205'],
  'barnard-galaxy': ['NGC 6822'],
};

const KIND_HINT: Record<HelioBody['kind'], string> = {
  planet: 'Planet',
  dwarf: 'Zwergplanet',
  asteroid: 'Asteroid',
  comet: 'Komet',
};

/** Kleinbuchstaben, ohne Akzente, ß als ss: „Ganymed“ → „ganymed“, „Callistó“ → „callisto“. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .trim();
}

function moonHint(moon: Moon): string {
  const parent = planets.find((p) => p.id === moon.parentId) ?? smallBodyById.get(moon.parentId);
  if (!parent) return 'Mond';
  return parent.id === 'earth' || parent.id === 'eris'
    ? `Mond der ${parent.name}`
    : `Mond des ${parent.name}`;
}

function entry(body: HelioBody | Moon | Feature, hint: string): SearchEntry {
  return {
    id: body.id,
    name: body.name,
    hint,
    color: body.display.color,
    terms: [body.name, body.nameEn, ...(ALIASES[body.id] ?? [])].map(normalize),
  };
}

/** Alle wählbaren Körper in der Reihenfolge, in der sie bei gleich guten Treffern stehen. */
export const SEARCH_ENTRIES: readonly SearchEntry[] = [
  entry(sunInfo, sunInfo.hint),
  ...planets.map((p) => entry(p, KIND_HINT[p.kind])),
  ...smallBodies.map((b) => entry(b, KIND_HINT[b.kind])),
  ...moons.map((m) => entry(m, moonHint(m))),
  ...features.map((f) => entry(f, f.hint)),
  ...namedStars.map((s) => entry(s, s.hint)),
  entry(milkyWayInfo, milkyWayInfo.hint),
  ...localGalaxyInfos.map((g) => entry(g, g.hint)),
];

/** Höchstens ein Buchstabe falsch, zu viel, zu wenig oder mit dem Nachbarn vertauscht? */
function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length === b.length && a[i] === b[j + 1] && a[i + 1] === b[j]) {
      i += 2;
      j += 2;
    } else if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** 0 = bester Treffer, `undefined` = kein Treffer. */
function score(query: string, terms: readonly string[]): number | undefined {
  let best: number | undefined;
  const take = (s: number) => {
    best = best === undefined ? s : Math.min(best, s);
  };
  terms.forEach((term, k) => {
    const main = k === 0 ? 0 : 1;
    if (term === query) take(main);
    else if (term.startsWith(query)) take(2 + main);
    else if (term.split(/[\s/-]+/).some((word) => word.startsWith(query))) take(4);
    else if (term.includes(query)) take(5);
    // Tippfehler erst ab vier Buchstaben, sonst passt fast alles
    else if (query.length >= 4 && withinOneEdit(query, term.slice(0, query.length))) take(6);
    else if (query.length >= 4 && withinOneEdit(query, term.slice(0, query.length + 1))) take(6);
  });
  return best;
}

/** Treffer für `query`, die besten zuerst, höchstens `limit`. */
export function searchBodies(
  query: string,
  limit = 8,
  entries: readonly SearchEntry[] = SEARCH_ENTRIES,
): SearchEntry[] {
  const q = normalize(query);
  if (!q) return [];
  return entries
    .map((e, order) => ({ e, order, s: score(q, e.terms) }))
    .filter((r): r is { e: SearchEntry; order: number; s: number } => r.s !== undefined)
    .sort((a, b) => a.s - b.s || a.order - b.order)
    .slice(0, limit)
    .map((r) => r.e);
}
