/**
 * Zwergplaneten, Asteroiden und Kometen, die einzeln gezeigt werden: Ceres und Vesta
 * im Asteroidengürtel, Eris, Haumea und Makemake jenseits von Neptun, dazu Komet
 * Halley. Pluto steht bei den Planeten in bodies.ts, weil astronomy-engine ihn kennt.
 *
 * Maße, Rotation und Pol: JPL Small-Body Database, sonst wie angegeben. Die
 * Bahnelemente sind an JPL Horizons von 1600 bis 2400 angepasst
 * (scripts/fit-small-bodies.py), Epoche 2461200.5 (TDB). Abweichung gegen Horizons
 * in diesem Zeitraum: Ceres und Vesta höchstens 1,1°, die anderen 0,2°.
 */
import type { KeplerElements, OrbitSegment } from '../sim/kepler';
import { AU_KM, type BodyDisplay, type Credit, type HelioBody } from './bodies';
import { HALLEY_BLEND_DAYS, HALLEY_PERIHELIA, HALLEY_SEGMENTS } from './halleyOrbit';

export const SBDB_SOURCE = {
  name: 'JPL Small-Body Database',
  url: 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html',
} as const;

/**
 * Globale Mosaike der Sonde Dawn, über USGS Astrogeology (Ceres: DLR). Polkappen, die
 * Dawn nicht beleuchtet sah, sind gefüllt; die Ceres-Karte ist auf Länge 0° zentriert.
 */
export const DAWN_TEXTURE_CREDIT: Credit = {
  name: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA, USGS',
  url: 'https://astrogeology.usgs.gov/search',
};

const EPOCH = 2461200.5;

/**
 * Lage der Drehachse nach IAU 2015 (Archinal u. a. 2018): Pol in Rektaszension und
 * Deklination (J2000), Nullmeridian W = w0 + wdot · Tage seit J2000, alles in Grad.
 * Fehlt der Pol, steht die Achse senkrecht auf der Bahn.
 */
export interface Pole {
  ra: number;
  dec: number;
  w0: number;
}

/** Was nur Kometen haben. */
export interface CometInfo {
  /** Je Umlauf eine Ellipse (siehe kepler.ts). */
  segments: readonly OrbitSegment[];
  blendDays: number;
  /** Periheldurchgänge in Tagen seit J2000. */
  perihelia: readonly number[];
  /** Maße des Kerns in km. */
  nucleusKm: readonly [number, number, number];
  /** Seit wann bekannt, als Text. */
  knownSince: string;
}

export interface SmallBody extends HelioBody {
  kind: 'dwarf' | 'asteroid' | 'comet';
  /** Gürtel, zu dem der Körper gehört. */
  region?: 'asteroidengürtel' | 'kuipergürtel';
  /** Bei Kometen die Ellipse des laufenden Umlaufs, für Umlaufzeit und Bahnachse. */
  orbit: KeplerElements;
  comet?: CometInfo;
  pole?: Pole;
  display: BodyDisplay;
}

type SmallBodyInput = Omit<SmallBody, 'distanceFromSunMioKm' | 'orbitalPeriodDays'>;

function segmentElements(segments: readonly OrbitSegment[], k: number): KeplerElements {
  const segment = segments[k];
  if (!segment) throw new Error(`Kein Bahnabschnitt ${k}`);
  return segment.elements;
}

/** Entfernung und Umlaufzeit folgen aus der Bahn. */
function withOrbit(body: SmallBodyInput): SmallBody {
  const n = body.orbit.n ?? 0;
  return {
    ...body,
    distanceFromSunMioKm: (body.orbit.a * AU_KM) / 1e6,
    orbitalPeriodDays: 360 / n,
  };
}

export const smallBodies: readonly SmallBody[] = [
  withOrbit({
    id: 'ceres',
    kind: 'dwarf',
    region: 'asteroidengürtel',
    name: 'Ceres',
    nameEn: 'Ceres',
    diameterKm: 939.4,
    rotationPeriodHours: 9.07417,
    moons: 0,
    discovery: { year: 1801, by: 'Giuseppe Piazzi' },
    description:
      'Der größte Körper im Asteroidengürtel und der einzige Zwergplanet im inneren Sonnensystem. Die Sonde Dawn fand im Krater Occator helle Flecken aus Salz, Reste von Salzwasser aus dem Inneren.',
    orbit: {
      a: 2.767710764365727,
      e: 0.07757543899870023,
      i: 10.57554070945184,
      om: 80.56327317998975,
      w: 72.48707404032372,
      ma: 274.776484605578,
      n: 0.21408633455441747,
      epochJd: EPOCH,
    },
    pole: { ra: 291.418, dec: 66.764, w0: 170.65 },
    display: {
      radius: 1.6,
      color: '#8c8a86',
      texture: '1k_ceres.jpg',
      textureCredit: DAWN_TEXTURE_CREDIT,
      // 964,4 × 964,2 × 891,8 km
      shape: [1.027, 1.027, 0.949],
    },
  }),
  withOrbit({
    id: 'vesta',
    kind: 'asteroid',
    region: 'asteroidengürtel',
    name: 'Vesta',
    nameEn: 'Vesta',
    diameterKm: 522.77,
    rotationPeriodHours: 5.3421276,
    moons: 0,
    discovery: { year: 1807, by: 'Heinrich Wilhelm Olbers' },
    description:
      'Der hellste Asteroid und nach Ceres der massereichste. Ein gewaltiger Einschlag riss am Südpol den Krater Rheasilvia auf, mit einem Zentralberg von über 20 km Höhe. Einige Meteoriten auf der Erde stammen von Vesta.',
    orbit: {
      a: 2.3615010140321697,
      e: 0.08927923787953958,
      i: 7.130787750087249,
      om: 103.96854116933046,
      w: 150.3425308766656,
      ma: 82.19387972082261,
      n: 0.2715640204224614,
      epochJd: EPOCH,
    },
    pole: { ra: 309.031, dec: 42.235, w0: 285.39 },
    display: {
      radius: 1.2,
      color: '#a8a296',
      texture: '1k_vesta.jpg',
      textureCredit: DAWN_TEXTURE_CREDIT,
      // 569,2 × 554,5 × 452,7 km
      shape: [1.089, 1.061, 0.866],
    },
  }),
  withOrbit({
    id: 'haumea',
    kind: 'dwarf',
    region: 'kuipergürtel',
    name: 'Haumea',
    nameEn: 'Haumea',
    // Volumengleicher Durchmesser zu 2322 × 1704 × 1026 km (Ortiz u. a. 2017)
    diameterKm: 1595,
    rotationPeriodHours: 3.9154,
    moons: 2,
    discovery: { year: 2004, by: 'Teams um Michael Brown und José Luis Ortiz' },
    description:
      'Dreht sich in knapp vier Stunden einmal um sich selbst, so schnell, dass sie zu einem länglichen Ellipsoid geworden ist. Sie hat zwei Monde und als erster bekannter Körper jenseits von Neptun einen Ring.',
    orbit: {
      a: 43.112076333980326,
      e: 0.19544722776167434,
      i: 28.202556257560268,
      om: 121.95416115901385,
      w: 239.9429800882652,
      ma: 224.0822043909807,
      n: 0.0034847169560126806,
      epochJd: EPOCH,
    },
    display: {
      radius: 2.2,
      color: '#e2ddd6',
      shape: [1.456, 1.068, 0.643],
      // Ring bei 2287 km Radius, etwa 70 km breit (Ortiz u. a. 2017)
      ring: { color: '#cfc8bc', opacity: 0.55, innerRadius: 2.82, outerRadius: 2.91 },
    },
  }),
  withOrbit({
    id: 'makemake',
    kind: 'dwarf',
    region: 'kuipergürtel',
    name: 'Makemake',
    nameEn: 'Makemake',
    // Ortiz u. a. 2012
    diameterKm: 1430,
    rotationPeriodHours: 22.8266,
    moons: 1,
    discovery: { year: 2005, by: 'Team um Michael Brown' },
    description:
      'Nach Pluto einer der hellsten Körper im Kuipergürtel, bedeckt mit gefrorenem Methan. Entdeckt kurz nach Ostern 2005 und benannt nach dem Schöpfergott der Osterinsel.',
    orbit: {
      a: 45.490899798464284,
      e: 0.1601887404929661,
      i: 29.00319754422761,
      om: 79.44454523228242,
      w: 296.0897312600649,
      ma: 171.11713117581695,
      n: 0.0032143145742015095,
      epochJd: EPOCH,
    },
    display: { radius: 2.3, color: '#c69a78' },
  }),
  withOrbit({
    id: 'eris',
    kind: 'dwarf',
    region: 'kuipergürtel',
    name: 'Eris',
    nameEn: 'Eris',
    // Sternbedeckung 2010 (Sicardy u. a. 2011)
    diameterKm: 2326,
    // Gebunden an den Mond Dysnomia, 15,79 Tage (Szakáts u. a. 2023)
    rotationPeriodHours: 378.9,
    moons: 1,
    discovery: { year: 2005, by: 'Team um Michael Brown' },
    description:
      'Fast genauso groß wie Pluto, aber schwerer. Ihre Entdeckung löste die Debatte aus, an deren Ende Pluto 2006 zum Zwergplaneten wurde. Die stark geneigte Bahn reicht fast 100-mal so weit hinaus wie die der Erde.',
    orbit: {
      a: 67.83337720682631,
      e: 0.43843452855516163,
      i: 43.99260938525431,
      om: 35.97660434004537,
      w: 151.22167933140778,
      ma: 210.88617143767453,
      n: 0.0017652848259139564,
      epochJd: EPOCH,
    },
    display: { radius: 3, color: '#ebe8e4' },
  }),
  withOrbit({
    id: 'halley',
    kind: 'comet',
    name: 'Halley',
    nameEn: '1P/Halley',
    // Volumengleicher Durchmesser zu 16 × 8 × 7,5 km (Giotto, Keller u. a. 1987)
    diameterKm: 9.9,
    // Die Drehung ist verwickelt (2,2 und 7,4 Tage); hier nur die kürzere Periode.
    rotationPeriodHours: 52.8,
    moons: 0,
    discovery: { year: 1705, by: 'Edmond Halley sagt die Wiederkehr voraus' },
    description:
      'Der berühmteste Komet. Er kehrt etwa alle 75 Jahre zurück und ist dann mit bloßem Auge zu sehen. Edmond Halley sagte 1705 seine Wiederkehr für 1758 voraus; am ersten Weihnachtstag 1758 wurde er tatsächlich wieder gesichtet. 1986 flog die Sonde Giotto bis auf 600 km an den dunklen, kartoffelförmigen Kern heran.',
    // Ellipse des Umlaufs mit dem Perihel 2061
    orbit: segmentElements(HALLEY_SEGMENTS, 6),
    comet: {
      segments: HALLEY_SEGMENTS,
      blendDays: HALLEY_BLEND_DAYS,
      perihelia: HALLEY_PERIHELIA,
      nucleusKm: [16, 8, 7.5],
      knownSince: '240 v. Chr.',
    },
    display: {
      radius: 0.5,
      color: '#9fb8d0',
      surfaceColor: '#4d4743',
      shape: [1.62, 0.81, 0.76],
    },
  }),
];

export const smallBodyById = new Map(smallBodies.map((b) => [b.id, b]));
