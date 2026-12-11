import { create } from 'zustand';
import { localGalaxyInfos } from './data/localGroupInfo';
import { MILKY_WAY_ID } from './data/milkyWay';
import { namedStars } from './data/stars';
import { TOUR } from './data/tour';
import type { ScaleMode } from './scene/layout';
import { clampUt, DEFAULT_RATE, utFromMs } from './sim/clock';
import type { SkyEvent } from './sim/events';

export type Quality = 'high' | 'low';

/** Stufen des Zooms, je mit eigener Übersicht: das Planetensystem, die Oortsche Wolke, die Nachbarsterne. */
export type Stage = 'planeten' | 'oort' | 'sterne' | 'galaxis' | 'gruppe';

/** Ein Lichtstrahl von der Sonne zu einem Körper; `speed` 1 ist echte Lichtgeschwindigkeit. */
/** Angaben für „Wie alt wäre ich auf …?“; bleiben nur in diesem Browser. */
export interface You {
  /** Wie im Datumsfeld: „2001-03-15“. */
  birthday: string | null;
  weightKg: number | null;
}

/** Zwei Körper im Größenvergleich. */
export interface Comparison {
  a: string;
  b: string;
}

export interface LightBeam {
  targetId: string;
  speed: number;
}

interface SimState {
  playing: boolean;
  /** Zeitfaktor in Tagen pro Sekunde, immer positiv. */
  rate: number;
  /** Läuft die Zeit rückwärts? */
  reverse: boolean;
  scaleMode: ScaleMode;
  selectedId: string | null;
  hoveredId: string | null;
  /** `low` schaltet Bloom ab und rendert mit einfacher Pixeldichte. */
  quality: Quality;
  /** Eigendrehung immer echt, auch wenn sie bei schnellem Zeitraffer flimmert. */
  trueSpin: boolean;
  /** Zählt hoch, wenn die Kamera den gewählten Körper neu ins Bild nehmen soll. */
  focusRequest: number;
  /** Liste der Himmelsereignisse offen? Sie nimmt dann den Platz des Infofelds ein. */
  eventsOpen: boolean;
  /** Gewähltes Ereignis; die Szene zeigt dazu Sichtlinien von der Erde. */
  activeEvent: SkyEvent | null;
  beam: LightBeam | null;
  /** Station der geführten Tour, `null` ohne Tour. */
  tourStop: number | null;
  /** Läuft die Tour von selbst weiter? */
  tourAuto: boolean;
  /** Ton an: Hintergrundklang und Klang des gewählten Körpers. */
  soundOn: boolean;
  /** Körper, dessen Klang gerade spielt. */
  playingClip: string | null;
  /** Stufe, deren Übersicht ohne Auswahl gezeigt wird. */
  stage: Stage;
  you: You;
  /** Offener Größenvergleich; er nimmt den Platz des Infofelds ein. */
  comparison: Comparison | null;
  togglePlaying: () => void;
  pause: () => void;
  setRate: (rate: number) => void;
  toggleReverse: () => void;
  setScaleMode: (mode: ScaleMode) => void;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  setQuality: (quality: Quality) => void;
  toggleTrueSpin: () => void;
  /** Kamera neu ausrichten, etwa nach einem Sprung im Datum. */
  refocus: () => void;
  setEventsOpen: (open: boolean) => void;
  setActiveEvent: (event: SkyEvent | null) => void;
  startBeam: (targetId: string) => void;
  setBeamSpeed: (speed: number) => void;
  stopBeam: () => void;
  startTour: () => void;
  /** Zur Station `index`; jenseits der letzten endet die Tour in der Übersicht. */
  setTourStop: (index: number) => void;
  /** Tour beenden; der Körper der Station bleibt gewählt. */
  endTour: () => void;
  setTourAuto: (auto: boolean) => void;
  toggleSound: () => void;
  setPlayingClip: (id: string | null) => void;
  /** Zur Übersicht einer Stufe; eine Auswahl und die Tour enden. */
  goToStage: (stage: Stage) => void;
  setYou: (you: Partial<You>) => void;
  setComparison: (comparison: Comparison | null) => void;
}

const STAR_IDS = new Set(namedStars.map((s) => s.id));

const LOCAL_GALAXY_IDS = new Set(localGalaxyInfos.map((g) => g.id));

function stageOf(id: string): Stage {
  if (id === MILKY_WAY_ID) return 'galaxis';
  if (LOCAL_GALAXY_IDS.has(id)) return 'gruppe';
  return STAR_IDS.has(id) ? 'sterne' : 'planeten';
}

const SOUND_KEY = 'sonnensystem:ton';

/** Zeitfaktor während der Tour höchstens, in Tagen pro Sekunde. */
const TOUR_MAX_RATE = 1;

const YOU_KEY = 'sonnensystem:du';

const NO_YOU: You = { birthday: null, weightKg: null };

function storedYou(): You {
  if (typeof window === 'undefined') return NO_YOU;
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(YOU_KEY) ?? 'null');
    if (typeof raw !== 'object' || raw === null) return NO_YOU;
    const { birthday, weightKg } = raw as Record<string, unknown>;
    return {
      birthday: typeof birthday === 'string' ? birthday : null,
      weightKg: typeof weightKg === 'number' && weightKg > 0 ? weightKg : null,
    };
  } catch {
    return NO_YOU;
  }
}

function storeYou(you: You) {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(YOU_KEY, JSON.stringify(you));
  } catch {
    // Ohne Speicher gilt die Angabe nur bis zum Neuladen
  }
}

function storedSound(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_KEY) === 'an';
  } catch {
    return false;
  }
}

export const useSim = create<SimState>()((set) => ({
  playing: true,
  rate: DEFAULT_RATE,
  reverse: false,
  scaleMode: 'schoen',
  selectedId: null,
  hoveredId: null,
  quality: 'high',
  trueSpin: false,
  focusRequest: 0,
  eventsOpen: false,
  activeEvent: null,
  beam: null,
  tourStop: null,
  tourAuto: true,
  soundOn: storedSound(),
  playingClip: null,
  stage: 'planeten',
  you: storedYou(),
  comparison: null,
  togglePlaying: () => set((s) => ({ playing: !s.playing })),
  pause: () => set({ playing: false }),
  setRate: (rate) => set({ rate }),
  toggleReverse: () => set((s) => ({ reverse: !s.reverse })),
  setScaleMode: (scaleMode) => set({ scaleMode }),
  // Wer während der Tour selbst etwas wählt, verlässt sie
  // Ein Nachbarstern gehört zur Stufe der Sterne, die Milchstraße zu ihrer eigenen: Esc
  // führt dann dorthin zurück
  select: (selectedId) =>
    set((s) => ({
      selectedId,
      comparison: s.comparison && selectedId === s.comparison.a ? s.comparison : null,
      tourStop: s.tourStop !== null && TOUR[s.tourStop]?.id === selectedId ? s.tourStop : null,
      stage: selectedId === null ? s.stage : stageOf(selectedId),
    })),
  hover: (hoveredId) => set({ hoveredId }),
  setQuality: (quality) => set({ quality }),
  toggleTrueSpin: () => set((s) => ({ trueSpin: !s.trueSpin })),
  refocus: () => set((s) => ({ focusRequest: s.focusRequest + 1 })),
  // Mit der Liste verschwinden auch die Sichtlinien
  setEventsOpen: (eventsOpen) =>
    set((s) => ({
      eventsOpen,
      comparison: eventsOpen ? null : s.comparison,
      activeEvent: eventsOpen ? s.activeEvent : null,
      tourStop: eventsOpen ? null : s.tourStop,
    })),
  setActiveEvent: (activeEvent) => set({ activeEvent }),
  startBeam: (targetId) => {
    beamClock.elapsed = 0;
    beamClock.distanceAu = 0;
    beamClock.arrivedAtMs = null;
    set({ beam: { targetId, speed: 1 } });
  },
  setBeamSpeed: (speed) => set((s) => ({ beam: s.beam && { ...s.beam, speed } })),
  stopBeam: () => set({ beam: null }),
  // Höchstens ein Tag pro Sekunde: Sonst rast jeder Planet während seiner Station
  // ein gutes Stück um die Sonne
  startTour: () => {
    useSim.getState().setTourStop(0);
    set((s) => ({ tourAuto: true, rate: Math.min(s.rate, TOUR_MAX_RATE) }));
  },
  setTourStop: (index) => {
    const stop = TOUR[index];
    if (!stop) {
      set({ tourStop: null, selectedId: null });
      return;
    }
    set({
      tourStop: index,
      selectedId: stop.id,
      eventsOpen: false,
      activeEvent: null,
      comparison: null,
    });
  },
  endTour: () => set({ tourStop: null }),
  setTourAuto: (tourAuto) => set({ tourAuto }),
  toggleSound: () =>
    set((s) => {
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(SOUND_KEY, s.soundOn ? 'aus' : 'an');
        }
      } catch {
        // Ohne Speicher gilt die Wahl nur bis zum Neuladen
      }
      return { soundOn: !s.soundOn };
    }),
  setPlayingClip: (playingClip) => set({ playingClip }),
  goToStage: (stage) =>
    set((s) => ({
      stage,
      selectedId: null,
      tourStop: null,
      comparison: null,
      focusRequest: s.focusRequest + 1,
    })),
  setYou: (partial) =>
    set((s) => {
      const you = { ...s.you, ...partial };
      storeYou(you);
      return { you };
    }),
  setComparison: (comparison) => set({ comparison }),
}));

/**
 * Fortschritt des Lichtstrahls. Er ändert sich jedes Frame und liegt deshalb wie das
 * Datum außerhalb des React-Zustands; LightBeam.tsx schreibt, das Infofeld liest.
 */
export const beamClock = {
  /** Sekunden Lichtlaufzeit, die schon vergangen sind. */
  elapsed: 0,
  /** Aktueller Abstand des Ziels zur Sonne in AE. */
  distanceAu: 0,
  /** Zeitpunkt der Ankunft (performance.now()), danach blendet der Strahl aus. */
  arrivedAtMs: null as number | null,
};

/** Zeitfaktor mit Vorzeichen, 0 bei Pause. */
export function signedRate(s: Pick<SimState, 'playing' | 'rate' | 'reverse'>): number {
  if (!s.playing) return 0;
  return s.reverse ? -s.rate : s.rate;
}

/**
 * Simulationsdatum in Tagen seit J2000. Es ändert sich jedes Frame und liegt deshalb
 * nicht im React-Zustand: Szene und Datumsanzeige lesen es selbst, ohne dass React
 * neu rendert.
 */
export const simTime = { ut: utFromMs(Date.now()) };

export function jumpTo(ut: number) {
  simTime.ut = clampUt(ut);
}
