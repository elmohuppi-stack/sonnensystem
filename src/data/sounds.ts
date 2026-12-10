/**
 * Klänge aus dem All: echte Messungen von Raumsonden, die Plasmawellen und Funkwellen
 * hörbar machen. Im All gibt es keinen Schall; die Antennen messen elektrische Felder,
 * die oft schon im Hörbereich schwingen und dann einfach abgespielt werden.
 *
 * Alle Aufnahmen stammen von der University of Iowa, unverändert übernommen. Für Merkur,
 * Venus, Mars, Uranus, Neptun und Pluto gibt es dort keine Aufnahmen; sie bleiben stumm.
 */
import type { Credit } from './bodies';

export interface SpaceClip {
  /** Datei in public/audio/. */
  file: string;
  title: string;
  /** Was zu hören ist, wer es aufgenommen hat und was verändert wurde. */
  detail: string;
  credit: Credit;
}

const IOWA_CC_BY_4: Omit<Credit, 'url'> = {
  name: 'NASA/University of Iowa',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
};

const SUN_BURST: SpaceClip = {
  file: 'sonne-funkausbruch.wav',
  title: 'Funkausbrüche nach einer Sonneneruption',
  detail:
    'Nach der gewaltigen Eruption vom 28. Oktober 2003 rasten Elektronen von der Sonne fort und brachten das Gas unterwegs zum Senden, immer tiefer, je weiter draußen. Cassini fing die Funkwellen in 8,7 AE Entfernung auf. Vier Stunden sind auf 15 Sekunden gerafft, die Töne tausendfach tiefer.',
  credit: {
    ...IOWA_CC_BY_4,
    url: 'https://space.physics.uiowa.edu/plasma-wave/space-audio/typeIII.html',
  },
};

const EARTH_CHORUS: SpaceClip = {
  file: 'erde-chorus.mp3',
  title: 'Chorus in den Strahlungsgürteln',
  detail:
    'Elektronen, die in den Van-Allen-Gürteln um die Magnetfeldlinien kreisen, erzeugen kurze steigende Töne. Sie klingen wie Vögel im Morgengrauen, daher der Name. Die Wellen schwingen schon im Hörbereich; aufgenommen hat sie der Satellit Injun 3 in den 1960er-Jahren.',
  credit: {
    ...IOWA_CC_BY_4,
    url: 'https://space.physics.uiowa.edu/plasma-wave/space-audio/sounds/EarthChorus/',
  },
};

const JUPITER_WHISTLER: SpaceClip = {
  file: 'jupiter-whistler.mp3',
  title: 'Blitze auf Jupiter',
  detail:
    'Ein Blitz schickt Funkwellen an den Magnetfeldlinien entlang; hohe Töne laufen schneller als tiefe, so kommt ein fallender Pfeifton an. Voyager 1 hörte diese „Whistler“ 1979, der erste Hinweis auf Gewitter auf Jupiter. Die Töne liegen schon im Hörbereich.',
  credit: {
    ...IOWA_CC_BY_4,
    url: 'https://space.physics.uiowa.edu/plasma-wave/space-audio/sounds/JupiterWhistlers/',
  },
};

const SATURN_AURORA: SpaceClip = {
  file: 'saturn-polarlicht.wav',
  title: 'Funkwellen aus Saturns Polarlichtern',
  detail:
    'Über Saturns Polarlichtern entstehen Funkwellen mit steigenden und fallenden Tönen, ganz ähnlich wie bei der Erde. Cassini empfing sie schon auf dem Anflug. 27 Minuten sind auf 73 Sekunden gerafft, die Töne 44-mal tiefer.',
  // Die Seite dieser Aufnahme nennt noch die ältere Lizenz CC BY 3.0
  credit: {
    name: 'NASA/University of Iowa',
    url: 'https://space.physics.uiowa.edu/plasma-wave/space-audio/cassini/SKR1/',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
};

const HELIOPAUSE: SpaceClip = {
  file: 'voyager-heliopause.wav',
  title: 'Funkwellen von der Heliopause',
  detail:
    'Etwa einmal in jedem Sonnenzyklus läuft eine gewaltige Stoßwelle der Sonne bis zur Heliopause. Wo sie auf das dichtere Gas zwischen den Sternen trifft, sendet sie Funkwellen von 2 bis 3 kHz. Voyager 1 hörte sie von 1982 bis 2003; 22 Jahre sind auf 72 Sekunden gerafft.',
  credit: {
    ...IOWA_CC_BY_4,
    url: 'https://space.physics.uiowa.edu/plasma-wave/space-audio/vgr-helio.html',
  },
};

/** Klang je Körper oder Bereich. */
export const clipById: ReadonlyMap<string, SpaceClip> = new Map([
  ['sun', SUN_BURST],
  ['earth', EARTH_CHORUS],
  ['jupiter', JUPITER_WHISTLER],
  ['saturn', SATURN_AURORA],
  ['heliosphere', HELIOPAUSE],
  ['voyager1', HELIOPAUSE],
]);

export const SOUND_CREDIT: Credit = {
  ...IOWA_CC_BY_4,
  url: 'https://space-audio.org/',
};
