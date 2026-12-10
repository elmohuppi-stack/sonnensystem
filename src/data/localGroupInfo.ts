/**
 * Bekannte Galaxien der Lokalen Gruppe: Name, Art und eine kurze Beschreibung. Ort und
 * Helligkeit kommen aus dem Katalog von McConnachie (localGroup.ts); sie stehen wie die
 * Milchstraße in Suche und Infofeld.
 *
 * Quellen der Texte: NASA Science, ESA/Hubble, Encyclopaedia Britannica; Andromeda und
 * Milchstraße: Sawala u. a. 2025 (Nature Astronomy) für die Frage des Zusammenstoßes.
 */
import { DISKS, localGalaxyById } from '../sim/localGroup';
import { number } from '../ui/format';
import { LY_PER_KPC } from './milkyWay';
import type { Feature } from './outer';

export const MCCONNACHIE_CREDIT = {
  name: 'McConnachie 2012',
  url: 'https://www.cadc-ccda.hia-iha.nrc-cnrc.gc.ca/en/community/nearby/',
} as const;

interface GalaxyText {
  name: string;
  nameEn: string;
  type: string;
  description: string;
  color: string;
}

const TEXTS: Record<string, GalaxyText> = {
  andromeda: {
    name: 'Andromeda-Galaxie',
    nameEn: 'Andromeda Galaxy (M31)',
    type: 'Spiralgalaxie',
    color: '#ffe2b8',
    description:
      'Die nächste große Galaxie und eines der fernsten Dinge, die man ohne Fernrohr sehen kann: ein länglicher Nebelfleck im Sternbild Andromeda. Sie ist etwa so groß wie die Milchstraße und hat rund eine Billion Sterne. Andromeda kommt mit gut 100 Kilometern pro Sekunde auf uns zu. Lange galt ein Zusammenstoß in gut vier Milliarden Jahren als sicher; neuere Rechnungen mit Daten von Gaia und Hubble (2025) sehen dafür in den nächsten zehn Milliarden Jahren nur noch etwa eine Chance von eins zu eins.',
  },
  triangulum: {
    name: 'Dreiecksgalaxie',
    nameEn: 'Triangulum Galaxy (M33)',
    type: 'Spiralgalaxie',
    color: '#cfe0ff',
    description:
      'Die drittgrößte Galaxie der Lokalen Gruppe, eine Spiralgalaxie im Sternbild Dreieck. Unter sehr dunklem Himmel ist sie gerade noch mit bloßem Auge zu ahnen. Sie hat rund 40 Milliarden Sterne und ist wahrscheinlich ein Begleiter der Andromeda-Galaxie.',
  },
  lmc: {
    name: 'Große Magellansche Wolke',
    nameEn: 'Large Magellanic Cloud',
    type: 'Unregelmäßige Galaxie',
    color: '#d6e4ff',
    description:
      'Die hellste Begleitgalaxie der Milchstraße, am Südhimmel als großer Nebelfleck zu sehen. In ihr leuchtete 1987 die Supernova 1987A auf, die nächste seit Erfindung des Fernrohrs, und in ihr liegt der Tarantelnebel, das größte Sternentstehungsgebiet der Lokalen Gruppe. Messungen ihrer Bewegung deuten darauf hin, dass sie zum ersten Mal an der Milchstraße vorbeizieht.',
  },
  smc: {
    name: 'Kleine Magellansche Wolke',
    nameEn: 'Small Magellanic Cloud',
    type: 'Unregelmäßige Zwerggalaxie',
    color: '#d6e4ff',
    description:
      'Die kleinere der beiden Magellanschen Wolken, ebenfalls am Südhimmel mit bloßem Auge zu sehen. Die beiden Wolken zerren aneinander; das Gas, das sie dabei verlieren, zieht sich als Magellanscher Strom über einen großen Teil des Himmels. Benannt sind sie nach Ferdinand Magellan, dessen Expedition sie um 1520 beschrieb.',
  },
  'sagittarius-dwarf': {
    name: 'Sagittarius-Zwerggalaxie',
    nameEn: 'Sagittarius Dwarf Galaxy',
    type: 'Zwerggalaxie',
    color: '#ffe8c8',
    description:
      'Eine der nächsten Begleitgalaxien, auf der anderen Seite des galaktischen Zentrums. Die Milchstraße reißt sie gerade auseinander; ihre Sterne ziehen sich als Strom einmal um die ganze Galaxie. Entdeckt wurde sie erst 1994, weil die Sterne der Milchstraße sie überdecken.',
  },
  m32: {
    name: 'M32',
    nameEn: 'M32',
    type: 'Elliptische Zwerggalaxie',
    color: '#ffe8c8',
    description:
      'Eine kleine, sehr dichte elliptische Galaxie direkt vor der Andromeda-Galaxie. Vermutlich ist sie der übrig gebliebene Kern einer größeren Galaxie, deren äußere Teile Andromeda verschluckt hat.',
  },
  m110: {
    name: 'M110',
    nameEn: 'M110 (NGC 205)',
    type: 'Elliptische Zwerggalaxie',
    color: '#ffe8c8',
    description:
      'Eine Begleiterin der Andromeda-Galaxie, im Fernglas als matter Fleck neben ihr zu sehen. Charles Messier beobachtete sie 1773; in seinen Katalog kam sie erst lange nach seinem Tod, als letzter Eintrag.',
  },
  'barnard-galaxy': {
    name: 'Barnards Galaxie',
    nameEn: "Barnard's Galaxy (NGC 6822)",
    type: 'Unregelmäßige Zwerggalaxie',
    color: '#d6e4ff',
    description:
      'Eine unregelmäßige Zwerggalaxie im Sternbild Schütze, entdeckt 1884 von Edward Emerson Barnard. Edwin Hubble bestimmte 1925 ihre Entfernung, einer der ersten Belege dafür, dass es Galaxien jenseits der Milchstraße gibt.',
  },
  'leo-i': {
    name: 'Leo I',
    nameEn: 'Leo I',
    type: 'Zwerggalaxie',
    color: '#ffe8c8',
    description:
      'Eine der fernsten Begleitgalaxien der Milchstraße, nur ein Drittelgrad neben dem hellen Stern Regulus, dessen Licht sie überstrahlt. Sie ist so schnell unterwegs, dass unsicher ist, ob die Milchstraße sie überhaupt festhält.',
  },
  fornax: {
    name: 'Fornax-Zwerggalaxie',
    nameEn: 'Fornax Dwarf Galaxy',
    type: 'Zwerggalaxie',
    color: '#ffe8c8',
    description:
      'Eine Zwerggalaxie im Sternbild Chemischer Ofen und eine der hellsten Begleiterinnen der Milchstraße. Sie hat sechs eigene Kugelsternhaufen, ungewöhnlich viele für eine so kleine Galaxie.',
  },
  sculptor: {
    name: 'Sculptor-Zwerggalaxie',
    nameEn: 'Sculptor Dwarf Galaxy',
    type: 'Zwerggalaxie',
    color: '#ffe8c8',
    description:
      'Die erste entdeckte Zwerggalaxie ihrer Art: Harlow Shapley fand sie 1937 auf Fotoplatten im Sternbild Bildhauer. Ihre Sterne sind fast alle alt; neue entstehen kaum noch.',
  },
};

/** Lichtjahre lesbar: „2,55 Mio. Lichtjahre“ oder „163.000 Lichtjahre“. */
export function formatLy(ly: number): string {
  if (ly >= 1e6) return `${number(ly / 1e6, 2)} Mio. Lichtjahre`;
  return `${number(Math.round(ly / 1000) * 1000, 0)} Lichtjahre`;
}

/** Leuchtkraft in Sonnen: „26 Mrd.“, „150 Mio.“, „4.000“. */
export function formatSuns(suns: number): string {
  if (suns >= 1e9) return `${number(suns / 1e9, suns >= 1e10 ? 0 : 1)} Mrd. Sonnen`;
  if (suns >= 1e6) return `${number(suns / 1e6, suns >= 1e7 ? 0 : 1)} Mio. Sonnen`;
  return `${number(Math.round(suns / 100) * 100, 0)} Sonnen`;
}

export interface LocalGalaxyInfo extends Feature {
  /** Entfernung von der Sonne in Lichtjahren. */
  distanceLy: number;
}

/** Halbe Breite, die die Kamera um eine Galaxie zeigt, in kpc. */
function frameKpc(id: string, halfLightKpc: number): number {
  const disk = DISKS[id];
  if (disk) return disk.scaleKpc * 5;
  if (id === 'smc') return 4;
  return Math.max(halfLightKpc * 5, 1);
}

export const localGalaxyInfos: readonly LocalGalaxyInfo[] = Object.entries(TEXTS).map(
  ([id, text]) => {
    const g = localGalaxyById.get(id);
    if (!g) throw new Error(`Galaxie ${id} fehlt im Katalog`);
    const distanceLy = g.kpc * LY_PER_KPC;
    return {
      id,
      kind: 'galaxy',
      name: text.name,
      nameEn: text.nameEn,
      hint: text.type,
      description: text.description,
      display: { color: text.color },
      facts: [
        { icon: '📏', label: 'Entfernung', value: formatLy(distanceLy) },
        { icon: '🌌', label: 'Art', value: text.type },
        { icon: '💡', label: 'Leuchtkraft (sichtbar)', value: formatSuns(g.luminosity) },
        {
          icon: '✨',
          label: 'Licht von heute ging los vor',
          value: `${formatLy(distanceLy).replace('Lichtjahre', 'Jahren')}`,
        },
      ],
      source: MCCONNACHIE_CREDIT,
      frameLy: frameKpc(id, g.halfLightKpc) * LY_PER_KPC,
      distanceLy,
    };
  },
);
