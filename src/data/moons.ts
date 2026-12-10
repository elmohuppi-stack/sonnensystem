/**
 * Die großen Monde: der Erdmond, die beiden Marsmonde, die vier Galileischen Monde,
 * Titan und Triton.
 *
 * Bahnen und Radien: JPL Solar System Dynamics (Planetary Satellite Physical Parameters
 * und Mean Elements). Die Bahnen selbst rechnet sim/ephemeris.ts.
 */
import type { Credit } from './bodies';

export const MOON_DATA_SOURCE = {
  name: 'JPL Solar System Dynamics',
  url: 'https://ssd.jpl.nasa.gov/sats/phys_par/',
} as const;

/** Karten des USGS Astrogeology Science Center, gemeinfrei. */
export const USGS_TEXTURE_CREDIT: Credit = {
  name: 'NASA/USGS',
  url: 'https://astrogeology.usgs.gov/search',
};

/**
 * Erdmond: Solar System Scope, CC BY 4.0, auf 1024 × 512 Pixel verkleinert.
 */
export const MOON_TEXTURE_CREDIT: Credit = {
  name: 'Solar System Scope (verkleinert)',
  url: 'https://www.solarsystemscope.com/textures/',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};

/**
 * Triton: Voyager 2 sah 1989 nur die Südhalbkugel. Den Norden der Karte haben wir mit
 * einem neutralen Ton gefüllt.
 */
export const TRITON_TEXTURE_CREDIT: Credit = {
  name: 'NASA/USGS, Norden ergänzt',
  url: 'https://astrogeology.usgs.gov/search',
};

export interface MoonDisplay {
  /** Radius in Darstellungseinheiten, im selben Maß wie der Radius der Planeten. */
  radius: number;
  /**
   * Abstand zum Planeten in Darstellungseinheiten, bei „Schön“. Nicht maßstabsgetreu:
   * So gewählt, dass die Monde einander und den Nachbarplaneten nicht berühren.
   */
  orbitRadius: number;
  color: string;
  /** Ohne Textur: einfarbige Kugel. */
  texture?: string;
  textureCredit?: Credit;
  /**
   * Halbachsen relativ zum mittleren Radius: zum Planeten, entlang der Drehachse und in
   * Bahnrichtung. Nur für die unförmigen Marsmonde.
   */
  shape?: readonly [number, number, number];
}

export interface Moon {
  id: string;
  kind: 'moon';
  parentId: string;
  name: string;
  nameEn: string;
  diameterKm: number;
  /** Große Halbachse der Bahn in km. */
  semiMajorAxisKm: number;
  /** Siderische Umlaufzeit in Tagen. */
  orbitalPeriodDays: number;
  /** Bahnexzentrizität: 0 ist ein Kreis. */
  eccentricity: number;
  /** Rückläufig: entgegen der Drehrichtung des Planeten. */
  retrograde?: boolean;
  /** `null`: seit jeher bekannt. */
  discovery: { year: number; by: string } | null;
  description: string;
  display: MoonDisplay;
}

const GALILEO = { year: 1610, by: 'Galileo Galilei' };

export const moons: readonly Moon[] = [
  {
    id: 'moon',
    kind: 'moon',
    parentId: 'earth',
    name: 'Mond',
    nameEn: 'Moon',
    diameterKm: 3474.8,
    semiMajorAxisKm: 384_400,
    orbitalPeriodDays: 27.322,
    eccentricity: 0.0554,
    discovery: null,
    description:
      'Der einzige natürliche Begleiter der Erde. Er zeigt uns immer dieselbe Seite, und seine Anziehung erzeugt die Gezeiten. 1969 betraten ihn die ersten Menschen.',
    display: {
      radius: 2.2,
      orbitRadius: 20,
      color: '#b8b8b8',
      texture: '1k_moon.jpg',
      textureCredit: MOON_TEXTURE_CREDIT,
    },
  },
  {
    id: 'phobos',
    kind: 'moon',
    parentId: 'mars',
    name: 'Phobos',
    nameEn: 'Phobos',
    diameterKm: 22.2,
    semiMajorAxisKm: 9375,
    orbitalPeriodDays: 0.31891,
    eccentricity: 0.0151,
    discovery: { year: 1877, by: 'Asaph Hall' },
    description:
      'Der größere der beiden Marsmonde, ein unförmiger Brocken von 27 km Länge. Er umrundet Mars schneller, als Mars sich dreht, und kommt ihm pro Jahrhundert etwa 1,8 m näher. In rund 50 Millionen Jahren wird er zerbrechen.',
    display: { radius: 0.9, orbitRadius: 10, color: '#8a7b6c', shape: [1.22, 0.81, 0.99] },
  },
  {
    id: 'deimos',
    kind: 'moon',
    parentId: 'mars',
    name: 'Deimos',
    nameEn: 'Deimos',
    diameterKm: 12.4,
    semiMajorAxisKm: 23_457,
    orbitalPeriodDays: 1.26244,
    eccentricity: 0.0002,
    discovery: { year: 1877, by: 'Asaph Hall' },
    description:
      'Der kleinere und äußere Marsmond, nur etwa 15 km lang. Vom Mars aus sähe er aus wie ein heller Stern.',
    display: { radius: 0.7, orbitRadius: 15, color: '#a39484', shape: [1.21, 0.89, 0.97] },
  },
  {
    id: 'io',
    kind: 'moon',
    parentId: 'jupiter',
    name: 'Io',
    nameEn: 'Io',
    diameterKm: 3643,
    semiMajorAxisKm: 421_800,
    orbitalPeriodDays: 1.769138,
    eccentricity: 0.0041,
    discovery: GALILEO,
    description:
      'Der vulkanisch aktivste Körper im Sonnensystem. Jupiters Gezeitenkräfte kneten ihn so stark durch, dass über 400 Vulkane Schwefel und Lava ausstoßen.',
    display: {
      radius: 2.2,
      orbitRadius: 30,
      color: '#e0c860',
      texture: '1k_io.jpg',
      textureCredit: USGS_TEXTURE_CREDIT,
    },
  },
  {
    id: 'europa',
    kind: 'moon',
    parentId: 'jupiter',
    name: 'Europa',
    nameEn: 'Europa',
    diameterKm: 3121.6,
    semiMajorAxisKm: 671_100,
    orbitalPeriodDays: 3.551181,
    eccentricity: 0.0094,
    discovery: GALILEO,
    description:
      'Unter einem Panzer aus Eis liegt ein Ozean aus Salzwasser, vermutlich mit mehr Wasser als alle Meere der Erde zusammen. Einer der aussichtsreichsten Orte für die Suche nach Leben.',
    display: {
      radius: 1.9,
      orbitRadius: 37,
      color: '#cdbfa8',
      texture: '1k_europa.jpg',
      textureCredit: USGS_TEXTURE_CREDIT,
    },
  },
  {
    id: 'ganymede',
    kind: 'moon',
    parentId: 'jupiter',
    name: 'Ganymed',
    nameEn: 'Ganymede',
    diameterKm: 5262.4,
    semiMajorAxisKm: 1_070_400,
    orbitalPeriodDays: 7.154553,
    eccentricity: 0.0013,
    discovery: GALILEO,
    description:
      'Der größte Mond im Sonnensystem, größer als der Planet Merkur. Als einziger Mond hat er ein eigenes Magnetfeld.',
    display: {
      radius: 2.8,
      orbitRadius: 45,
      color: '#a89a88',
      texture: '1k_ganymede.jpg',
      textureCredit: USGS_TEXTURE_CREDIT,
    },
  },
  {
    id: 'callisto',
    kind: 'moon',
    parentId: 'jupiter',
    name: 'Kallisto',
    nameEn: 'Callisto',
    diameterKm: 4820.6,
    semiMajorAxisKm: 1_882_700,
    orbitalPeriodDays: 16.689018,
    eccentricity: 0.0074,
    discovery: GALILEO,
    description:
      'Eine der ältesten Oberflächen im Sonnensystem, übersät mit Kratern. Seit Milliarden Jahren hat sich dort kaum etwas verändert.',
    display: {
      radius: 2.6,
      orbitRadius: 54,
      color: '#6e665c',
      texture: '1k_callisto.jpg',
      textureCredit: USGS_TEXTURE_CREDIT,
    },
  },
  {
    id: 'titan',
    kind: 'moon',
    parentId: 'saturn',
    name: 'Titan',
    nameEn: 'Titan',
    diameterKm: 5149.5,
    semiMajorAxisKm: 1_221_900,
    orbitalPeriodDays: 15.945421,
    eccentricity: 0.0288,
    discovery: { year: 1655, by: 'Christiaan Huygens' },
    description:
      'Der zweitgrößte Mond und der einzige mit einer dichten Atmosphäre. Unter dem orangen Dunst liegen Seen und Flüsse, aber aus flüssigem Methan. 2005 landete dort die Sonde Huygens.',
    display: { radius: 2.8, orbitRadius: 50, color: '#d8a24a' },
  },
  {
    id: 'triton',
    kind: 'moon',
    parentId: 'neptune',
    name: 'Triton',
    nameEn: 'Triton',
    diameterKm: 2705.2,
    semiMajorAxisKm: 354_800,
    orbitalPeriodDays: 5.876854,
    eccentricity: 0,
    retrograde: true,
    discovery: { year: 1846, by: 'William Lassell' },
    description:
      'Der einzige große Mond, der seinen Planeten rückwärts umkreist, vermutlich ein eingefangener Körper aus dem Kuipergürtel. Voyager 2 sah 1989 Geysire aus Stickstoff.',
    display: {
      radius: 1.7,
      orbitRadius: 22,
      color: '#c9c0bd',
      texture: '1k_triton.jpg',
      textureCredit: TRITON_TEXTURE_CREDIT,
    },
  },
];

export function moonsOf(parentId: string): Moon[] {
  return moons.filter((m) => m.parentId === parentId);
}
