/**
 * Die Milchstraße als Modell. Von außen hat sie niemand gesehen; was hier steht, sind
 * Messungen aus ihrem Inneren:
 *
 * - Spiralarme: Reid u. a. 2019, „Trigonometric Parallaxes of High-mass Star-forming
 *   Regions: Our View of the Milky Way“, ApJ 885, 131, Tabelle 2. Jeder Arm ist eine
 *   logarithmische Spirale mit Knick: ln(R/R_kink) = −(β − β_kink) · tan ψ, mit ψ< vor
 *   und ψ> hinter dem Knick. β ist der Winkel am Zentrum, 0 zur Sonne hin, wachsend in
 *   Drehrichtung der Galaxis.
 * - Abstand der Sonne zum Zentrum: GRAVITY Collaboration 2019, 8,178 kpc.
 * - Langer Balken: Wegg, Gerhard & Portail 2015, halbe Länge rund 5 kpc, 27° zur
 *   Linie Sonne–Zentrum, das nahe Ende bei positiver galaktischer Länge.
 */

import type { Feature } from './outer';

export const LY_PER_KPC = 3261.563777;

export const MILKY_WAY_ID = 'milkyway';

export const REID_2019 = {
  name: 'Reid u. a. 2019',
  url: 'https://arxiv.org/abs/1910.03357',
} as const;

/** Abstand Sonne–Zentrum in kpc (GRAVITY 2019). */
export const R0_KPC = 8.178;

export interface SpiralArm {
  id: string;
  name: string;
  /** Vermessener Bereich des Winkels β in Grad. */
  betaRange: readonly [number, number];
  betaKink: number;
  rKink: number;
  /** Steigung vor und hinter dem Knick in Grad. */
  pitchBefore: number;
  pitchAfter: number;
  /** Breite (1σ) am Knick in kpc. */
  width: number;
  /** Hauptarm: wird über den vermessenen Bereich hinaus ergänzt. */
  major: boolean;
}

/** Reid u. a. 2019, Tabelle 2; der kleine 3-kpc-Arm liegt im Balken und fehlt. */
export const ARMS: readonly SpiralArm[] = [
  {
    id: 'norma',
    name: 'Norma-Arm',
    betaRange: [5, 54],
    betaKink: 18,
    rKink: 4.46,
    pitchBefore: -1.0,
    pitchAfter: 19.5,
    width: 0.14,
    major: true,
  },
  {
    id: 'scutum',
    name: 'Scutum-Centaurus-Arm',
    betaRange: [0, 104],
    betaKink: 23,
    rKink: 4.91,
    pitchBefore: 14.1,
    pitchAfter: 12.1,
    width: 0.23,
    major: true,
  },
  {
    id: 'sagittarius',
    name: 'Sagittarius-Carina-Arm',
    betaRange: [2, 97],
    betaKink: 24,
    rKink: 6.04,
    pitchBefore: 17.1,
    pitchAfter: 1.0,
    width: 0.27,
    major: true,
  },
  {
    id: 'local',
    name: 'Orion-Arm',
    betaRange: [-8, 34],
    betaKink: 9,
    rKink: 8.26,
    pitchBefore: 11.4,
    pitchAfter: 11.4,
    width: 0.31,
    major: false,
  },
  {
    id: 'perseus',
    name: 'Perseus-Arm',
    betaRange: [-23, 115],
    betaKink: 40,
    rKink: 8.87,
    pitchBefore: 10.3,
    pitchAfter: 8.7,
    width: 0.35,
    major: true,
  },
  {
    id: 'outer',
    name: 'Äußerer Arm',
    betaRange: [-16, 71],
    betaKink: 18,
    rKink: 12.24,
    pitchBefore: 3.0,
    pitchAfter: 9.4,
    width: 0.65,
    major: true,
  },
];

/** Steigung, mit der die Hauptarme jenseits des vermessenen Bereichs weiterlaufen. */
export const EXTENSION_PITCH_DEG = 12;

/** Langer Balken (Wegg, Gerhard & Portail 2015). */
export const BAR = { halfLengthKpc: 5.0, angleDeg: 27 } as const;

/** So weit reicht die Sternscheibe, die das Modell zeigt, in kpc. */
export const DISK_RADIUS_KPC = 16;

/** Die Übersicht der Milchstraße zeigt die ganze Scheibe, die Sonne frei über der Steuerleiste. */
export const MILKY_WAY_FRAME_LY = 1.05 * DISK_RADIUS_KPC * LY_PER_KPC;

/** Die Milchstraße in Suche und Infofeld. */
export const milkyWayInfo: Feature = {
  id: MILKY_WAY_ID,
  kind: 'galaxy',
  name: 'Milchstraße',
  nameEn: 'Milky Way',
  hint: 'Galaxie, als Modell',
  description:
    'Unsere Galaxie, eine Balkenspirale. Von außen hat sie noch niemand gesehen: Wir sitzen mitten in ihrer Scheibe, und Staub verdeckt große Teile. Was hier zu sehen ist, ist darum kein Foto, sondern ein Modell nach Messungen. Die Spiralarme folgen den Entfernungen von rund 200 Sternentstehungsgebieten, die Radioteleskope über ihre Parallaxe bestimmt haben. Wo die Messungen enden, vor allem hinter dem Zentrum, ist der Verlauf ergänzt und blasser gezeichnet. Die Sonne liegt im Orion-Arm, einem kleinen Arm zwischen Sagittarius- und Perseus-Arm.',
  display: { color: '#c9b8ff' },
  facts: [
    { icon: '📏', label: 'Durchmesser', value: 'rund 100.000 Lichtjahre' },
    { icon: '🥞', label: 'Dicke der Scheibe', value: 'rund 1.000 Lichtjahre' },
    { icon: '✨', label: 'Sterne', value: '100 bis 400 Milliarden' },
    { icon: '☀️', label: 'Sonne bis Zentrum', value: '26.700 Lichtjahre' },
    { icon: '🔄', label: 'Ein Umlauf der Sonne', value: 'rund 230 Mio. Jahre' },
    { icon: '💨', label: 'Tempo der Sonne', value: 'rund 230 km/s' },
    {
      icon: '🕳️',
      label: 'Im Zentrum',
      value: 'Sagittarius A*, ein Schwarzes Loch mit 4 Mio. Sonnenmassen',
      wide: true,
    },
  ],
  source: REID_2019,
  frameLy: MILKY_WAY_FRAME_LY,
};
