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

export interface PlanetDisplay {
  /** Radius des Planeten in Darstellungseinheiten (vor dem Skalieren auf die Bildschirmgröße). */
  radius: number;
  /** Bahnradius in Darstellungseinheiten. Nicht maßstabsgetreu. */
  orbitRadius: number;
  color: string;
  ringColor?: string;
}

export interface Planet {
  id: string;
  name: string;
  nameEn: string;
  diameterKm: number;
  /** Mittlere Entfernung zur Sonne in Millionen km. */
  distanceFromSunMioKm: number;
  /** Siderische Umlaufzeit in Tagen. */
  orbitalPeriodDays: number;
  /** Siderische Rotationsperiode in Stunden. Negativ heißt rückläufig. */
  rotationPeriodHours: number;
  /** Neigung der Rotationsachse gegen die Bahnebene in Grad. */
  axialTiltDeg: number;
  meanTemperatureC: number;
  moons: number;
  description: string;
  display: PlanetDisplay;
}

export const planets: readonly Planet[] = [
  {
    id: 'mercury',
    name: 'Merkur',
    nameEn: 'Mercury',
    diameterKm: 4879,
    distanceFromSunMioKm: 57.9,
    orbitalPeriodDays: 88.0,
    rotationPeriodHours: 1407.6,
    axialTiltDeg: 0.034,
    meanTemperatureC: 167,
    moons: 0,
    description:
      'Der kleinste Planet und der sonnennächste. Er hat praktisch keine Atmosphäre und extreme Temperaturschwankungen.',
    display: { radius: 4, orbitRadius: 60, color: '#b5b5b5' },
  },
  {
    id: 'venus',
    name: 'Venus',
    nameEn: 'Venus',
    diameterKm: 12104,
    distanceFromSunMioKm: 108.2,
    orbitalPeriodDays: 224.7,
    rotationPeriodHours: -5832.5,
    axialTiltDeg: 177.4,
    meanTemperatureC: 464,
    moons: 0,
    description:
      'Der heißeste Planet mit einer dichten Atmosphäre aus CO₂. Sie dreht sich rückwärts und so langsam, dass eine Drehung länger dauert als ein Umlauf um die Sonne.',
    display: { radius: 7, orbitRadius: 95, color: '#e8cda0' },
  },
  {
    id: 'earth',
    name: 'Erde',
    nameEn: 'Earth',
    diameterKm: 12756,
    distanceFromSunMioKm: 149.6,
    orbitalPeriodDays: 365.2,
    rotationPeriodHours: 23.9,
    axialTiltDeg: 23.4,
    meanTemperatureC: 15,
    moons: 1,
    description: 'Unser Heimatplanet. Der einzige bekannte Planet mit flüssigem Wasser und Leben.',
    display: { radius: 8, orbitRadius: 135, color: '#4fa4e8' },
  },
  {
    id: 'mars',
    name: 'Mars',
    nameEn: 'Mars',
    diameterKm: 6792,
    distanceFromSunMioKm: 228.0,
    orbitalPeriodDays: 687.0,
    rotationPeriodHours: 24.6,
    axialTiltDeg: 25.2,
    meanTemperatureC: -65,
    moons: 2,
    description:
      'Der „Rote Planet“ mit der höchsten Erhebung im Sonnensystem, dem Vulkan Olympus Mons.',
    display: { radius: 6, orbitRadius: 175, color: '#e07040' },
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    nameEn: 'Jupiter',
    diameterKm: 142984,
    distanceFromSunMioKm: 778.5,
    orbitalPeriodDays: 4331,
    rotationPeriodHours: 9.9,
    axialTiltDeg: 3.1,
    meanTemperatureC: -110,
    moons: 95,
    description:
      'Der größte Planet. Sein Großer Roter Fleck ist ein Sturm, der seit über 300 Jahren tobt.',
    display: { radius: 18, orbitRadius: 240, color: '#c8a060' },
  },
  {
    id: 'saturn',
    name: 'Saturn',
    nameEn: 'Saturn',
    diameterKm: 120536,
    distanceFromSunMioKm: 1432.0,
    orbitalPeriodDays: 10747,
    rotationPeriodHours: 10.7,
    axialTiltDeg: 26.7,
    meanTemperatureC: -140,
    moons: 274,
    description: 'Bekannt für sein beeindruckendes Ringsystem aus Eis und Gestein.',
    display: { radius: 15, orbitRadius: 310, color: '#e8d088', ringColor: '#d4b86a' },
  },
  {
    id: 'uranus',
    name: 'Uranus',
    nameEn: 'Uranus',
    diameterKm: 51118,
    distanceFromSunMioKm: 2867.0,
    orbitalPeriodDays: 30589,
    rotationPeriodHours: -17.2,
    axialTiltDeg: 97.8,
    meanTemperatureC: -195,
    moons: 28,
    description: 'Ein Eisriese, der auf der Seite liegt: Seine Achse ist um fast 98° geneigt.',
    display: { radius: 11, orbitRadius: 370, color: '#7de0e0' },
  },
  {
    id: 'neptune',
    name: 'Neptun',
    nameEn: 'Neptune',
    diameterKm: 49528,
    distanceFromSunMioKm: 4515.0,
    orbitalPeriodDays: 59800,
    rotationPeriodHours: 16.1,
    axialTiltDeg: 28.3,
    meanTemperatureC: -200,
    moons: 16,
    description: 'Der äußerste Planet mit den stärksten Winden im Sonnensystem, bis zu 2.100 km/h.',
    display: { radius: 10, orbitRadius: 420, color: '#4060e0' },
  },
];

/** Ringe ragen so weit über den Planetenradius hinaus (Darstellungseinheiten). */
export const RING_EXTENT = 10;

/** Größte Ausdehnung des Systems in Darstellungseinheiten, inklusive Planet und Ring. */
export const SYSTEM_EXTENT = Math.max(
  ...planets.map(
    (p) => p.display.orbitRadius + p.display.radius + (p.display.ringColor ? RING_EXTENT : 0),
  ),
);
