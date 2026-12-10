/**
 * Bekannte Sterne in der Nachbarschaft: Name, Art und eine kurze Beschreibung. Ort,
 * Helligkeit und Leuchtkraft kommen aus dem HYG-Katalog (nearStars.ts); sie stehen wie
 * die Heliosphäre in Suche und Infofeld.
 *
 * Quellen der Texte: NASA Science, ESO, Encyclopaedia Britannica.
 */
import { starHex } from '../sim/starColor';
import { CATALOG_ENTRIES, NEAR_STARS } from './nearStars';
import type { Feature } from './outer';

type CatalogKey = keyof typeof CATALOG_ENTRIES;

interface StarText {
  name: string;
  nameEn: string;
  /** Art des Sterns auf Deutsch, ersetzt den knappen Spektraltyp des Katalogs. */
  type: string;
  description: string;
}

export const HYG_CREDIT = {
  name: 'HYG-Datenbank v4.1',
  url: 'https://github.com/astronexus/HYG-Database',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
} as const;

const TEXTS: Record<CatalogKey, StarText> = {
  proxima: {
    name: 'Proxima Centauri',
    nameEn: 'Proxima Centauri',
    type: 'Roter Zwerg',
    description:
      'Der Stern, der der Sonne am nächsten ist. Ein Roter Zwerg, so lichtschwach, dass man ihn nur mit dem Fernrohr sieht. Er umkreist Alpha Centauri A und B in weitem Bogen und hat mindestens zwei Planeten; Proxima b liegt in der Zone, in der es flüssiges Wasser geben könnte.',
  },
  'alpha-cen-a': {
    name: 'Alpha Centauri A',
    nameEn: 'Rigil Kentaurus',
    type: 'Gelber Zwerg wie die Sonne',
    description:
      'Fast eine zweite Sonne, etwas größer und heller. Mit Alpha Centauri B bildet sie ein enges Paar, das sich in 80 Jahren einmal umkreist. Mit bloßem Auge sieht man beide als einen Lichtpunkt, den dritthellsten Stern am Nachthimmel, nur vom Süden der Erde aus.',
  },
  'alpha-cen-b': {
    name: 'Alpha Centauri B',
    nameEn: 'Toliman',
    type: 'Orangefarbener Zwerg',
    description:
      'Der kleinere Partner von Alpha Centauri A. Der Abstand der beiden schwankt zwischen 11 und 36 AE, also etwa zwischen den Bahnen von Saturn und Pluto.',
  },
  barnard: {
    name: 'Barnards Pfeilstern',
    nameEn: "Barnard's Star",
    type: 'Roter Zwerg',
    description:
      'Kein Stern zieht schneller über den Himmel: In 180 Jahren wandert er um die Breite des Vollmonds. Er kommt der Sonne näher; in knapp 10.000 Jahren ist er nur noch 3,8 Lichtjahre entfernt und dann der nächste Stern.',
  },
  'wolf-359': {
    name: 'Wolf 359',
    nameEn: 'Wolf 359',
    type: 'Roter Zwerg',
    description:
      'Ein kleiner, sehr lichtschwacher Stern mit gut einem Zehntel der Sonnenmasse. Immer wieder flackert er mit kräftigen Strahlungsausbrüchen auf.',
  },
  sirius: {
    name: 'Sirius',
    nameEn: 'Sirius',
    type: 'Weißer Hauptreihenstern mit Weißem Zwerg',
    description:
      'Der hellste Stern am Nachthimmel, doppelt so schwer wie die Sonne und 25-mal so leuchtkräftig. Um ihn kreist Sirius B, ein Weißer Zwerg: der ausgebrannte Rest eines Sterns, so schwer wie die Sonne, aber kaum größer als die Erde.',
  },
  'epsilon-eridani': {
    name: 'Epsilon Eridani',
    nameEn: 'Ran',
    type: 'Orangefarbener Zwerg',
    description:
      'Ein junger Stern, erst einige hundert Millionen Jahre alt. Ihn umgeben Gürtel aus Staub und Eis wie unser Kuipergürtel, und ein Planet etwa so schwer wie Jupiter.',
  },
  procyon: {
    name: 'Prokyon',
    nameEn: 'Procyon',
    type: 'Gelblich weißer Stern mit Weißem Zwerg',
    description:
      'Der hellste Stern im Kleinen Hund, siebenmal so leuchtkräftig wie die Sonne. Wie Sirius hat er einen Weißen Zwerg als Begleiter. Mit Sirius und Beteigeuze bildet er das Wintersdreieck.',
  },
  'tau-ceti': {
    name: 'Tau Ceti',
    nameEn: 'Tau Ceti',
    type: 'Gelber Zwerg',
    description:
      'Ein Stern ähnlich der Sonne, etwas kleiner und kühler. Weil er so ruhig und nah ist, lauschte 1960 das erste Projekt, das nach Funksignalen von Außerirdischen suchte, auch zu ihm.',
  },
  '61-cygni': {
    name: '61 Cygni',
    nameEn: '61 Cygni',
    type: 'Paar orangefarbener Zwerge',
    description:
      '1838 maß Friedrich Wilhelm Bessel hier zum ersten Mal die Entfernung eines Sterns: über die winzige Verschiebung am Himmel, während die Erde um die Sonne läuft.',
  },
  'van-maanen': {
    name: 'Van Maanens Stern',
    nameEn: "Van Maanen's Star",
    type: 'Weißer Zwerg',
    description:
      'Der nächste einzelne Weiße Zwerg: der ausgebrannte Kern eines Sterns, etwa so groß wie die Erde. So endet auch die Sonne, in gut fünf Milliarden Jahren.',
  },
  altair: {
    name: 'Atair',
    nameEn: 'Altair',
    type: 'Weißer Hauptreihenstern',
    description:
      'Ein Eckpunkt des Sommerdreiecks. Atair dreht sich in knapp neun Stunden einmal um sich selbst, so schnell, dass er am Äquator deutlich breiter ist als von Pol zu Pol.',
  },
  vega: {
    name: 'Wega',
    nameEn: 'Vega',
    type: 'Weißer Hauptreihenstern',
    description:
      'Der hellste Stern im Sommerdreieck, umgeben von einer Scheibe aus Staub. Weil die Erdachse taumelt, ist Wega in rund 12.000 Jahren unser Polarstern.',
  },
  fomalhaut: {
    name: 'Fomalhaut',
    nameEn: 'Fomalhaut',
    type: 'Weißer Hauptreihenstern',
    description:
      'Ein junger, heller Stern im Südlichen Fisch. Ihn umgibt ein breiter Ring aus Staub und Eis, den die Weltraumteleskope Hubble und James Webb abgebildet haben.',
  },
  pollux: {
    name: 'Pollux',
    nameEn: 'Pollux',
    type: 'Orangefarbener Riese',
    description:
      'Der nächste Riesenstern: Er hat den Wasserstoff in seinem Kern verbraucht und sich aufgebläht. Um ihn kreist ein Planet, schwerer als Jupiter.',
  },
  arcturus: {
    name: 'Arktur',
    nameEn: 'Arcturus',
    type: 'Orangefarbener Riese',
    description:
      'Der hellste Stern am Nordhimmel, 25-mal so groß wie die Sonne. 1933 schaltete sein Licht über eine Fotozelle die Weltausstellung in Chicago ein; man glaubte, es sei zur Ausstellung von 1893 losgeflogen.',
  },
  capella: {
    name: 'Kapella',
    nameEn: 'Capella',
    type: 'Zwei gelbe Riesen',
    description:
      'Was wie ein Stern aussieht, sind zwei gelbe Riesen, die sich in 104 Tagen umkreisen, dazu ein fernes Paar Roter Zwerge. Im Winter steht Kapella hoch über uns.',
  },
};

export interface NamedStar extends Feature {
  /** Index in NEAR_STARS. */
  index: number;
  /** Ort in Lichtjahren, Ekliptik. */
  ly: { x: number; y: number; z: number };
  distanceLy: number;
}

const number = (value: number, digits: number) =>
  value.toLocaleString('de-DE', { maximumFractionDigits: digits });

function luminosityText(l: number): string {
  if (l >= 10) return `${number(l, 0)} × Sonne`;
  if (l >= 0.01) return `${number(l, 2)} × Sonne`;
  return `1/${number(1 / l, 0)} der Sonne`;
}

function build(key: CatalogKey): NamedStar {
  const { index, luminosity } = CATALOG_ENTRIES[key];
  const [x, y, z, , bv] = NEAR_STARS[index] ?? [0, 0, 0, 0, 0];
  const text = TEXTS[key];
  const distanceLy = Math.hypot(x, y, z);
  const departed = Math.round(new Date().getFullYear() - distanceLy);
  return {
    id: key,
    kind: 'nearStar',
    name: text.name,
    nameEn: text.nameEn,
    hint: 'Stern',
    description: text.description,
    display: { color: starHex(bv) },
    facts: [
      { icon: '📏', label: 'Entfernung', value: `${number(distanceLy, 1)} Lichtjahre` },
      { icon: '⭐', label: 'Art', value: text.type },
      { icon: '💡', label: 'Leuchtkraft (sichtbar)', value: luminosityText(luminosity) },
      { icon: '✨', label: 'Licht von heute ging los', value: `um ${departed}` },
    ],
    source: HYG_CREDIT,
    index,
    ly: { x, y, z },
    distanceLy,
  };
}

/** Nach Entfernung sortiert. */
export const namedStars: readonly NamedStar[] = (Object.keys(TEXTS) as CatalogKey[])
  .map(build)
  .sort((a, b) => a.distanceLy - b.distanceLy);
