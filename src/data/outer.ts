/**
 * Jenseits der Planeten: die Heliosphäre, die Oortsche Wolke, die beiden
 * Voyager-Sonden, die als einzige die Heliosphäre verlassen haben, und der
 * hypothetische Planet Neun. Sie sind keine
 * Himmelskörper, stehen aber wie diese in Liste, Suche und Infofeld.
 *
 * Quellen: NASA (Voyager Interstellar Mission, Oort Cloud), IBEX für die Richtung des
 * interstellaren Gases (McComas u. a. 2015), JPL Horizons für die Bahnen der Sonden,
 * Brown & Batygin (2021) für Planet Neun.
 */
import type { Credit } from './bodies';
import { localGalaxyInfos } from './localGroupInfo';
import { milkyWayInfo } from './milkyWay';
import { namedStars } from './stars';
import { sunInfo } from './sunInfo';

/**
 * `star` ist nur die Sonne (sunInfo.ts), `nearStar` ein Stern der Nachbarschaft
 * (stars.ts), `galaxy` die Milchstraße (milkyWay.ts) oder eine Galaxie der Lokalen
 * Gruppe (localGroupInfo.ts); sie stehen in Suche und Infofeld wie ein Bereich.
 */
export type FeatureKind = 'region' | 'probe' | 'star' | 'nearStar' | 'galaxy';

export interface FeatureFact {
  icon: string;
  label: string;
  value: string;
  /** Über zwei Spalten, für lange Werte. */
  wide?: boolean;
}

export interface Feature {
  id: string;
  kind: FeatureKind;
  name: string;
  nameEn: string;
  /** Kurzer Zusatz in Liste und Suche. */
  hint: string;
  description: string;
  display: { color: string };
  facts: readonly FeatureFact[];
  source: Credit;
  /** Nur Bereiche: Abstand von der Sonne in AE, den die Kamera einrahmt. */
  frameAu?: number;
  /** Nur Galaxien: halbe Breite in Lichtjahren, die die Kamera einrahmt. */
  frameLy?: number;
}

/** Aus dieser Richtung strömt das interstellare Gas heran (Ekliptik J2000, IBEX). */
export const INTERSTELLAR_UPWIND = { lonDeg: 255.7, latDeg: 5.1 } as const;

/** Heliopause und Termination Shock in Richtung der Nase, in AE. */
export const HELIOPAUSE_NOSE_AU = 120;
export const TERMINATION_SHOCK_NOSE_AU = 90;

/** Oortsche Wolke: innen eine dicke Scheibe (Hills-Wolke), außen eine Kugel. */
export const OORT_INNER_AU = 2_000;
export const OORT_HILLS_OUTER_AU = 20_000;
export const OORT_OUTER_AU = 100_000;

const NASA_VOYAGER: Credit = {
  name: 'NASA Voyager, IBEX',
  url: 'https://science.nasa.gov/mission/voyager/interstellar-mission/',
};

const NASA_OORT: Credit = {
  name: 'NASA Science',
  url: 'https://science.nasa.gov/solar-system/oort-cloud/',
};

const PLANET_NINE_PAPER: Credit = {
  name: 'Brown & Batygin 2021',
  url: 'https://arxiv.org/abs/2108.09868',
};

const HORIZONS: Credit = {
  name: 'JPL Horizons',
  url: 'https://ssd.jpl.nasa.gov/horizons/',
};

export const features: readonly Feature[] = [
  {
    id: 'heliosphere',
    kind: 'region',
    name: 'Heliosphäre',
    nameEn: 'Heliosphere',
    hint: 'Bereich',
    description:
      'Die Blase, die der Sonnenwind in das dünne Gas zwischen den Sternen bläst. Am Termination Shock bremst der Wind von rund 400 km/s auf Unterschall ab, an der Heliopause hält ihm das interstellare Gas die Waage. Weil die Sonne mit 26 km/s durch dieses Gas zieht, hat die Blase eine Nase und einen Schweif; wie lang er ist, weiß niemand genau.',
    display: { color: '#6fa8ff' },
    facts: [
      { icon: '🛡️', label: 'Heliopause', value: 'rund 120 AE' },
      { icon: '💥', label: 'Termination Shock', value: '84 bis 94 AE' },
      { icon: '🌬️', label: 'Sonnenwind', value: '400 bis 750 km/s' },
      { icon: '🧭', label: 'Gegenwind', value: '26 km/s aus dem Schlangenträger' },
      {
        icon: '🛰️',
        label: 'Durchquert',
        value: 'Voyager 1 am 25.08.2012 bei 121,6 AE, Voyager 2 am 05.11.2018 bei 119 AE',
        wide: true,
      },
    ],
    source: NASA_VOYAGER,
    frameAu: 200,
  },
  {
    id: 'voyager1',
    kind: 'probe',
    name: 'Voyager 1',
    nameEn: 'Voyager 1',
    hint: 'Raumsonde',
    description:
      'Startete am 5. September 1977, flog an Jupiter und Saturn vorbei und ist seitdem das fernste von Menschen gebaute Objekt. Am 25. August 2012 verließ sie als erste Sonde die Heliosphäre. An Bord ist die Goldene Schallplatte mit Grüßen, Musik und Geräuschen von der Erde.',
    display: { color: '#ffd27a' },
    facts: [
      { icon: '🚀', label: 'Start', value: '05.09.1977' },
      { icon: '🪐', label: 'Vorbeiflüge', value: 'Jupiter 1979, Saturn 1980', wide: true },
      { icon: '🛡️', label: 'Heliopause', value: '25.08.2012 bei 121,6 AE', wide: true },
    ],
    source: HORIZONS,
  },
  {
    id: 'voyager2',
    kind: 'probe',
    name: 'Voyager 2',
    nameEn: 'Voyager 2',
    hint: 'Raumsonde',
    description:
      'Startete am 20. August 1977, zwei Wochen vor Voyager 1. Als einzige Sonde besuchte sie Uranus und Neptun; fast alles, was wir aus der Nähe über die beiden wissen, stammt von ihr. Am 5. November 2018 verließ sie die Heliosphäre, auf einer Bahn steil nach Süden.',
    display: { color: '#7fe0c0' },
    facts: [
      { icon: '🚀', label: 'Start', value: '20.08.1977' },
      {
        icon: '🪐',
        label: 'Vorbeiflüge',
        value: 'Jupiter 1979, Saturn 1981, Uranus 1986, Neptun 1989',
        wide: true,
      },
      { icon: '🛡️', label: 'Heliopause', value: '05.11.2018 bei 119 AE', wide: true },
    ],
    source: HORIZONS,
  },
  {
    id: 'planet9',
    kind: 'region',
    name: 'Planet Neun',
    nameEn: 'Planet Nine',
    hint: 'hypothetisch',
    description:
      'Ein Planet mit etwa sechs Erdmassen, weit hinter Neptun: Es könnte ihn geben, gesehen hat ihn noch niemand. Konstantin Batygin und Mike Brown schlossen 2016 auf ihn, weil die Bahnen der fernsten Kuipergürtel-Objekte auffällig in dieselbe Richtung zeigen; manche halten das für einen Zufall der Beobachtung. Wo er gerade stünde, weiß niemand. Das Band zeigt deshalb Bahnen, die zu den Beobachtungen passen, keinen Planeten.',
    display: { color: '#c9a2ff' },
    facts: [
      { icon: '⚖️', label: 'Masse', value: 'etwa 6 Erden (5 bis 8)' },
      { icon: '📏', label: 'Große Halbachse', value: '380 AE (300 bis 520)' },
      { icon: '☀️', label: 'Sonnennähe', value: '300 AE (240 bis 385)' },
      { icon: '📐', label: 'Bahnneigung', value: '16° (11° bis 21°)' },
      { icon: '🔄', label: 'Umlaufzeit', value: 'rund 7.400 Jahre' },
      { icon: '🔭', label: 'Vermutet', value: '2016, Batygin und Brown' },
      { icon: '❓', label: 'Gefunden', value: 'nein, Stand Ende 2026', wide: true },
    ],
    source: PLANET_NINE_PAPER,
    frameAu: 420,
  },
  {
    id: 'oort',
    kind: 'region',
    name: 'Oortsche Wolke',
    nameEn: 'Oort Cloud',
    hint: 'Bereich, vermutet',
    description:
      'Eine riesige Schale aus Billionen eisiger Brocken, Reste aus der Entstehung des Sonnensystems. Gesehen hat sie noch niemand: Man schließt auf sie, weil langperiodische Kometen aus allen Richtungen und aus dieser Entfernung kommen. Innen ist sie eher eine dicke Scheibe, außen eine Kugel. Die Punkte zeigen nur, wo sie vermutet wird.',
    display: { color: '#a9c4e6' },
    facts: [
      { icon: '⭕', label: 'Innerer Rand', value: 'etwa 2.000 AE' },
      { icon: '🌌', label: 'Äußerer Rand', value: '100.000 AE oder mehr' },
      { icon: '💡', label: 'Licht von der Sonne', value: 'bis 1,6 Jahre' },
      { icon: '☄️', label: 'Körper', value: 'Billionen, geschätzt' },
      { icon: '🔭', label: 'Vermutet', value: '1950, Jan Oort' },
      { icon: '⭐', label: 'Proxima Centauri', value: '268.000 AE' },
    ],
    source: NASA_OORT,
    frameAu: OORT_OUTER_AU,
  },
];

export const featureById = new Map<string, Feature>(
  [sunInfo, ...features, ...namedStars, milkyWayInfo, ...localGalaxyInfos].map(
    (f) => [f.id, f] as const,
  ),
);

export const probes = features.filter((f) => f.kind === 'probe');
