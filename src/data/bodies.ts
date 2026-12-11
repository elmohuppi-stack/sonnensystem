/**
 * Planetendaten.
 *
 * Die physikalischen Werte stammen aus dem NASA Planetary Fact Sheet (metrische
 * Tabelle) und sind unverändert übernommen.
 */
export const FACT_SHEET = {
  name: 'NASA Planetary Fact Sheet',
  url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
  asOf: '2026-11-13',
} as const;

export interface Credit {
  name: string;
  url: string;
  license?: string;
  licenseUrl?: string;
}

/** Texturen: Solar System Scope, CC BY 4.0. Die Dateien liegen in public/textures/. */
export const TEXTURE_CREDIT: Credit = {
  name: 'Solar System Scope',
  url: 'https://www.solarsystemscope.com/textures/',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};

/**
 * Pluto: globale Farbkarte von New Horizons. Der Süden war beim Vorbeiflug dunkel und
 * ist in der Karte schwarz; wir haben ihn mit einem neutralen Ton gefüllt und die
 * Karte auf Länge 0° zentriert.
 */
export const PLUTO_TEXTURE_CREDIT: Credit = {
  name: 'NASA/JHUAPL/SwRI',
  url: 'https://science.nasa.gov/resource/pluto-global-color-map/',
};

/** Astronomische Einheit in km (IAU 2012). */
export const AU_KM = 149_597_870.7;

export interface RingDisplay {
  /** Streifen von innen nach außen. Ohne Textur: einfarbig in `color`. */
  texture?: string;
  color?: string;
  opacity?: number;
  /** Innen- und Außenkante in Vielfachen des Planetenradius. */
  innerRadius: number;
  outerRadius: number;
}

/** Darstellung eines Körpers, der um die Sonne läuft. */
export interface BodyDisplay {
  /** Radius in Darstellungseinheiten. Nicht maßstabsgetreu. */
  radius: number;
  /** Farbe für Liste, Infofeld und Ersatzdarstellung, solange die Textur lädt. */
  color: string;
  /** Ohne Textur: einfarbige Kugel. */
  texture?: string;
  /** Nur nötig, wenn die Textur nicht von Solar System Scope stammt. */
  textureCredit?: Credit;
  /**
   * Farbe der Oberfläche, falls sie von `color` abweicht. `color` gilt für Liste,
   * Infofeld und Markierung; der Kern von Halley ist fast schwarz, sein Punkt nicht.
   */
  surfaceColor?: string;
  ring?: RingDisplay;
  /**
   * Halbachsen relativ zum mittleren Radius: am Äquator (Länge 0° und 90°) und
   * entlang der Drehachse. Nur für unförmige Körper wie Haumea.
   */
  shape?: readonly [number, number, number];
}

export interface PlanetDisplay extends BodyDisplay {
  /** Bahnradius in Darstellungseinheiten. Nicht maßstabsgetreu. */
  orbitRadius: number;
}

export type BodyKind = 'planet' | 'dwarf' | 'asteroid' | 'comet';

/** Ein Körper, der um die Sonne läuft: Planet, Zwergplanet, Asteroid oder Komet. */
export interface HelioBody {
  id: string;
  kind: BodyKind;
  name: string;
  nameEn: string;
  diameterKm: number;
  /** Mittlere Entfernung zur Sonne in Millionen km. */
  distanceFromSunMioKm: number;
  /** Siderische Umlaufzeit in Tagen. */
  orbitalPeriodDays: number;
  /**
   * Schwerebeschleunigung an der Oberfläche in m/s², bei Gasplaneten in der Höhe, in der
   * der Druck 1 bar beträgt. Nur für Körper aus dem NASA Planetary Fact Sheet.
   */
  surfaceGravity?: number;
  /** Siderische Rotationsperiode in Stunden. Negativ heißt rückläufig. */
  rotationPeriodHours: number;
  /** Neigung der Rotationsachse gegen die Bahnebene in Grad. */
  axialTiltDeg?: number;
  meanTemperatureC?: number;
  moons: number;
  /** Nur bei Körpern, die erst mit dem Fernrohr gefunden wurden. */
  discovery?: { year: number; by: string };
  description: string;
  display: BodyDisplay;
}

export interface Planet extends HelioBody {
  axialTiltDeg: number;
  meanTemperatureC: number;
  /**
   * Darstellung im Maßstab „Schön“. Die Bahnradien sind so gewählt, dass sich Nachbarn
   * auch auf ihren echten, elliptischen Bahnen nicht berühren (siehe layout.test.ts).
   */
  display: PlanetDisplay;
}

export const planets: readonly Planet[] = [
  {
    id: 'mercury',
    kind: 'planet',
    name: 'Merkur',
    nameEn: 'Mercury',
    diameterKm: 4879,
    distanceFromSunMioKm: 57.9,
    orbitalPeriodDays: 88.0,
    surfaceGravity: 3.7,
    rotationPeriodHours: 1407.6,
    axialTiltDeg: 0.034,
    meanTemperatureC: 167,
    moons: 0,
    description:
      'Der kleinste Planet und der sonnennächste. Er hat praktisch keine Atmosphäre und extreme Temperaturschwankungen.',
    display: { radius: 4, orbitRadius: 60, color: '#b5b5b5', texture: '2k_mercury.jpg' },
  },
  {
    id: 'venus',
    kind: 'planet',
    name: 'Venus',
    nameEn: 'Venus',
    diameterKm: 12104,
    distanceFromSunMioKm: 108.2,
    orbitalPeriodDays: 224.7,
    surfaceGravity: 8.9,
    rotationPeriodHours: -5832.5,
    axialTiltDeg: 177.4,
    meanTemperatureC: 464,
    moons: 0,
    description:
      'Der heißeste Planet mit einer dichten Atmosphäre aus CO₂. Sie dreht sich rückwärts und so langsam, dass eine Drehung länger dauert als ein Umlauf um die Sonne.',
    display: { radius: 7, orbitRadius: 95, color: '#e8cda0', texture: '2k_venus_atmosphere.jpg' },
  },
  {
    id: 'earth',
    kind: 'planet',
    name: 'Erde',
    nameEn: 'Earth',
    diameterKm: 12756,
    distanceFromSunMioKm: 149.6,
    orbitalPeriodDays: 365.2,
    surfaceGravity: 9.8,
    rotationPeriodHours: 23.9,
    axialTiltDeg: 23.4,
    meanTemperatureC: 15,
    moons: 1,
    description: 'Unser Heimatplanet. Der einzige bekannte Planet mit flüssigem Wasser und Leben.',
    display: { radius: 8, orbitRadius: 135, color: '#4fa4e8', texture: '2k_earth_daymap.jpg' },
  },
  {
    id: 'mars',
    kind: 'planet',
    name: 'Mars',
    nameEn: 'Mars',
    diameterKm: 6792,
    distanceFromSunMioKm: 228.0,
    orbitalPeriodDays: 687.0,
    surfaceGravity: 3.7,
    rotationPeriodHours: 24.6,
    axialTiltDeg: 25.2,
    meanTemperatureC: -65,
    moons: 2,
    description:
      'Der „Rote Planet“ mit der höchsten Erhebung im Sonnensystem, dem Vulkan Olympus Mons.',
    display: { radius: 6, orbitRadius: 175, color: '#e07040', texture: '2k_mars.jpg' },
  },
  {
    id: 'jupiter',
    kind: 'planet',
    name: 'Jupiter',
    nameEn: 'Jupiter',
    diameterKm: 142984,
    distanceFromSunMioKm: 778.5,
    orbitalPeriodDays: 4331,
    surfaceGravity: 23.1,
    rotationPeriodHours: 9.9,
    axialTiltDeg: 3.1,
    meanTemperatureC: -110,
    moons: 95,
    description:
      'Der größte Planet. Sein Großer Roter Fleck ist ein Sturm, der seit über 300 Jahren tobt.',
    display: { radius: 18, orbitRadius: 240, color: '#c8a060', texture: '2k_jupiter.jpg' },
  },
  {
    id: 'saturn',
    kind: 'planet',
    name: 'Saturn',
    nameEn: 'Saturn',
    diameterKm: 120536,
    distanceFromSunMioKm: 1432.0,
    orbitalPeriodDays: 10747,
    surfaceGravity: 9.0,
    rotationPeriodHours: 10.7,
    axialTiltDeg: 26.7,
    meanTemperatureC: -140,
    moons: 274,
    description: 'Bekannt für sein beeindruckendes Ringsystem aus Eis und Gestein.',
    display: {
      radius: 15,
      orbitRadius: 330,
      color: '#e8d088',
      texture: '2k_saturn.jpg',
      // C-Ring innen 74.658 km, A-Ring außen 136.775 km, Äquatorradius 60.268 km
      ring: { texture: '2k_saturn_ring_alpha.png', innerRadius: 1.239, outerRadius: 2.269 },
    },
  },
  {
    id: 'uranus',
    kind: 'planet',
    name: 'Uranus',
    nameEn: 'Uranus',
    diameterKm: 51118,
    distanceFromSunMioKm: 2867.0,
    orbitalPeriodDays: 30589,
    surfaceGravity: 8.7,
    rotationPeriodHours: -17.2,
    axialTiltDeg: 97.8,
    meanTemperatureC: -195,
    moons: 28,
    description: 'Ein Eisriese, der auf der Seite liegt: Seine Achse ist um fast 98° geneigt.',
    display: { radius: 11, orbitRadius: 410, color: '#7de0e0', texture: '2k_uranus.jpg' },
  },
  {
    id: 'neptune',
    kind: 'planet',
    name: 'Neptun',
    nameEn: 'Neptune',
    diameterKm: 49528,
    distanceFromSunMioKm: 4515.0,
    orbitalPeriodDays: 59800,
    surfaceGravity: 11.0,
    rotationPeriodHours: 16.1,
    axialTiltDeg: 28.3,
    meanTemperatureC: -200,
    moons: 16,
    description: 'Der äußerste Planet mit den stärksten Winden im Sonnensystem, bis zu 2.100 km/h.',
    display: { radius: 10, orbitRadius: 450, color: '#4060e0', texture: '2k_neptune.jpg' },
  },
  {
    id: 'pluto',
    kind: 'dwarf',
    name: 'Pluto',
    nameEn: 'Pluto',
    diameterKm: 2376,
    distanceFromSunMioKm: 5906.4,
    orbitalPeriodDays: 90560,
    surfaceGravity: 0.6,
    rotationPeriodHours: -153.3,
    axialTiltDeg: 119.5,
    meanTemperatureC: -225,
    moons: 5,
    description:
      'Seit 2006 ein Zwergplanet. Seine Bahn ist so elliptisch und geneigt, dass er der Sonne zeitweise näher kommt als Neptun. Die Sonde New Horizons fand 2015 eine riesige, helle Region in Herzform.',
    display: {
      radius: 3,
      orbitRadius: 500,
      color: '#c8a890',
      texture: '2k_pluto.jpg',
      textureCredit: PLUTO_TEXTURE_CREDIT,
    },
  },
];

export const sun = {
  name: 'Sonne',
  /** Mittlerer Radius laut NASA Sun Fact Sheet. */
  radiusKm: 695_700,
  /** Siderische Rotation am Äquator, 25,38 Tage. */
  rotationPeriodHours: 609.12,
  /** Schwerebeschleunigung am Äquator in m/s² laut NASA Sun Fact Sheet. */
  surfaceGravity: 274.0,
  display: { radius: 25, texture: '2k_sun.jpg' },
} as const;

export const MILKY_WAY_TEXTURE = '2k_stars_milky_way.jpg';
