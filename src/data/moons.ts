/**
 * Die großen Monde: der Erdmond, die beiden Marsmonde, die vier Galileischen Monde, die
 * sieben großen Saturnmonde, die fünf großen Uranusmonde, Triton, Charon und Dysnomia.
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

/**
 * Charon: New Horizons sah 2015 nur die Nordhalbkugel. Den Süden haben wir mit einem
 * neutralen Ton gefüllt.
 */
export const CHARON_TEXTURE_CREDIT: Credit = {
  name: 'NASA/JHUAPL/SwRI, USGS, Süden ergänzt',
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
  /** Schwerebeschleunigung an der Oberfläche in m/s². Nur der Erdmond, laut NASA Planetary Fact Sheet. */
  surfaceGravity?: number;
  /** Bahnexzentrizität: 0 ist ein Kreis. */
  eccentricity: number;
  /** Rückläufig: entgegen der Drehrichtung des Planeten. */
  retrograde?: boolean;
  /** Ob der Mond gebunden rotiert, ist nicht bekannt (Dysnomia). */
  rotationUnknown?: boolean;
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
    surfaceGravity: 1.6,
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
    id: 'mimas',
    kind: 'moon',
    parentId: 'saturn',
    name: 'Mimas',
    nameEn: 'Mimas',
    diameterKm: 396.4,
    semiMajorAxisKm: 185_539,
    orbitalPeriodDays: 0.942422,
    eccentricity: 0.0196,
    discovery: { year: 1789, by: 'William Herschel' },
    description:
      'Der kleinste der großen Saturnmonde. Der Krater Herschel ist 139 km breit, ein Drittel des ganzen Monds. Mimas pendelt in Resonanz mit Tethys um bis zu 44° vor und zurück.',
    display: { radius: 0.5, orbitRadius: 35.6, color: '#b8b6b0' },
  },
  {
    id: 'enceladus',
    kind: 'moon',
    parentId: 'saturn',
    name: 'Enceladus',
    nameEn: 'Enceladus',
    diameterKm: 504.2,
    semiMajorAxisKm: 238_042,
    orbitalPeriodDays: 1.370218,
    eccentricity: 0.0047,
    discovery: { year: 1789, by: 'William Herschel' },
    description:
      'Der hellste Körper im Sonnensystem: Sein Eis wirft fast alles Sonnenlicht zurück. Aus Spalten am Südpol schießen Fontänen aus Wasserdampf und Eis, gespeist von einem Ozean unter der Kruste.',
    display: {
      radius: 0.6,
      orbitRadius: 37.9,
      color: '#eef2f5',
      texture: '1k_enceladus.jpg',
      textureCredit: USGS_TEXTURE_CREDIT,
    },
  },
  {
    id: 'tethys',
    kind: 'moon',
    parentId: 'saturn',
    name: 'Tethys',
    nameEn: 'Tethys',
    diameterKm: 1062.2,
    semiMajorAxisKm: 294_672,
    orbitalPeriodDays: 1.887802,
    eccentricity: 0.0001,
    discovery: { year: 1684, by: 'Giovanni Domenico Cassini' },
    description:
      'Fast ganz aus Wassereis. Der Graben Ithaca Chasma zieht sich über drei Viertel des Umfangs, und der Krater Odysseus ist rund 450 km breit.',
    display: {
      radius: 0.9,
      orbitRadius: 39.9,
      color: '#e2e0da',
      texture: '1k_tethys.jpg',
      textureCredit: USGS_TEXTURE_CREDIT,
    },
  },
  {
    id: 'dione',
    kind: 'moon',
    parentId: 'saturn',
    name: 'Dione',
    nameEn: 'Dione',
    diameterKm: 1122.8,
    semiMajorAxisKm: 377_415,
    orbitalPeriodDays: 2.736915,
    eccentricity: 0.0022,
    discovery: { year: 1684, by: 'Giovanni Domenico Cassini' },
    description:
      'Über ihre Rückseite ziehen sich helle Eisklippen, Hunderte Kilometer lang. Ihre Bahn teilt sie mit den kleinen Monden Helene und Polydeuces.',
    display: {
      radius: 0.95,
      orbitRadius: 42.1,
      color: '#d6d3cc',
      texture: '1k_dione.jpg',
      textureCredit: USGS_TEXTURE_CREDIT,
    },
  },
  {
    id: 'rhea',
    kind: 'moon',
    parentId: 'saturn',
    name: 'Rhea',
    nameEn: 'Rhea',
    diameterKm: 1527.6,
    semiMajorAxisKm: 527_068,
    orbitalPeriodDays: 4.518212,
    eccentricity: 0.001,
    discovery: { year: 1672, by: 'Giovanni Domenico Cassini' },
    description:
      'Der zweitgrößte Saturnmond, eine dicht verkraterte Kugel aus Eis und etwas Gestein.',
    display: {
      radius: 1.2,
      orbitRadius: 44.8,
      color: '#cfccc4',
      texture: '1k_rhea.jpg',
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
    display: { radius: 2.8, orbitRadius: 51, color: '#d8a24a' },
  },
  {
    id: 'iapetus',
    kind: 'moon',
    parentId: 'saturn',
    name: 'Iapetus',
    nameEn: 'Iapetus',
    diameterKm: 1468.6,
    semiMajorAxisKm: 3_560_854,
    orbitalPeriodDays: 79.3215,
    eccentricity: 0.0283,
    discovery: { year: 1671, by: 'Giovanni Domenico Cassini' },
    description:
      'Zweifarbig: Die vordere Hälfte ist dunkel wie Kohle, die hintere hell wie Schnee. Giovanni Domenico Cassini sah ihn deshalb nur westlich des Saturn. Um den Äquator läuft ein bis zu 20 km hoher Gebirgskamm.',
    display: {
      radius: 1.15,
      orbitRadius: 59,
      color: '#8f8a80',
      texture: '1k_iapetus.jpg',
      textureCredit: USGS_TEXTURE_CREDIT,
    },
  },
  {
    id: 'miranda',
    kind: 'moon',
    parentId: 'uranus',
    name: 'Miranda',
    nameEn: 'Miranda',
    diameterKm: 471.6,
    semiMajorAxisKm: 129_846,
    orbitalPeriodDays: 1.413479,
    eccentricity: 0.0013,
    discovery: { year: 1948, by: 'Gerard Kuiper' },
    description:
      'Der innerste große Uranusmond, mit einer Landschaft wie aus Flicken. Die Klippe Verona Rupes ist rund 20 km hoch, vielleicht die höchste im Sonnensystem.',
    display: { radius: 0.55, orbitRadius: 14, color: '#a9a7a3' },
  },
  {
    id: 'ariel',
    kind: 'moon',
    parentId: 'uranus',
    name: 'Ariel',
    nameEn: 'Ariel',
    diameterKm: 1157.8,
    semiMajorAxisKm: 190_929,
    orbitalPeriodDays: 2.520379,
    eccentricity: 0.0012,
    discovery: { year: 1851, by: 'William Lassell' },
    description:
      'Der hellste Uranusmond, mit jungen Tälern und Brüchen. Wie alle großen Uranusmonde kreist er über dem Äquator des gekippten Planeten und erlebt Sommer und Winter von je 42 Jahren.',
    display: { radius: 1.0, orbitRadius: 17, color: '#bdbab5' },
  },
  {
    id: 'umbriel',
    kind: 'moon',
    parentId: 'uranus',
    name: 'Umbriel',
    nameEn: 'Umbriel',
    diameterKm: 1169.4,
    semiMajorAxisKm: 265_986,
    orbitalPeriodDays: 4.144177,
    eccentricity: 0.0039,
    discovery: { year: 1851, by: 'William Lassell' },
    description:
      'Der dunkelste der großen Uranusmonde, alt und gleichmäßig verkratert. Auffällig ist nur ein heller Ring im Krater Wunda.',
    display: { radius: 1.0, orbitRadius: 20, color: '#6f6b66' },
  },
  {
    id: 'titania',
    kind: 'moon',
    parentId: 'uranus',
    name: 'Titania',
    nameEn: 'Titania',
    diameterKm: 1576.8,
    semiMajorAxisKm: 436_298,
    orbitalPeriodDays: 8.705869,
    eccentricity: 0.0011,
    discovery: { year: 1787, by: 'William Herschel' },
    description:
      'Der größte Uranusmond, durchzogen von gewaltigen Gräben. Er ist nach der Feenkönigin aus Shakespeares „Ein Sommernachtstraum“ benannt.',
    display: { radius: 1.3, orbitRadius: 24, color: '#a8a29a' },
  },
  {
    id: 'oberon',
    kind: 'moon',
    parentId: 'uranus',
    name: 'Oberon',
    nameEn: 'Oberon',
    diameterKm: 1522.8,
    semiMajorAxisKm: 583_511,
    orbitalPeriodDays: 13.463237,
    eccentricity: 0.0014,
    discovery: { year: 1787, by: 'William Herschel' },
    description:
      'Der äußerste große Uranusmond, alt und stark verkratert, benannt nach dem Feenkönig aus „Ein Sommernachtstraum“.',
    display: { radius: 1.25, orbitRadius: 28, color: '#9a9288' },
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
  {
    id: 'charon',
    kind: 'moon',
    parentId: 'pluto',
    name: 'Charon',
    nameEn: 'Charon',
    diameterKm: 1212,
    semiMajorAxisKm: 19_596,
    orbitalPeriodDays: 6.387221,
    eccentricity: 0.0002,
    discovery: { year: 1978, by: 'James Christy' },
    description:
      'Halb so groß wie Pluto: Beide kreisen um einen gemeinsamen Punkt zwischen sich und zeigen einander immer dieselbe Seite. Die rötliche Kappe am Nordpol heißt Mordor Macula.',
    display: {
      radius: 1.5,
      orbitRadius: 8,
      color: '#a39d97',
      texture: '1k_charon.jpg',
      textureCredit: CHARON_TEXTURE_CREDIT,
    },
  },
  {
    id: 'dysnomia',
    kind: 'moon',
    parentId: 'eris',
    name: 'Dysnomia',
    nameEn: 'Dysnomia',
    diameterKm: 615,
    semiMajorAxisKm: 37_273,
    orbitalPeriodDays: 15.7859,
    eccentricity: 0.0062,
    rotationUnknown: true,
    discovery: { year: 2005, by: 'Team um Michael Brown' },
    description:
      'Der einzige bekannte Mond von Eris. Aus seiner Bahn ließ sich die Masse von Eris bestimmen: Sie ist etwas schwerer als Pluto.',
    display: { radius: 0.8, orbitRadius: 9, color: '#55504c' },
  },
];

export function moonsOf(parentId: string): Moon[] {
  return moons.filter((m) => m.parentId === parentId);
}
