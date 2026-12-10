import { create } from 'zustand';
import type { ScaleMode } from './scene/layout';
import { clampUt, DEFAULT_RATE, utFromMs } from './sim/clock';
import type { SkyEvent } from './sim/events';

export type Quality = 'high' | 'low';

/** Ein Lichtstrahl von der Sonne zu einem Körper; `speed` 1 ist echte Lichtgeschwindigkeit. */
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
  togglePlaying: () => set((s) => ({ playing: !s.playing })),
  pause: () => set({ playing: false }),
  setRate: (rate) => set({ rate }),
  toggleReverse: () => set((s) => ({ reverse: !s.reverse })),
  setScaleMode: (scaleMode) => set({ scaleMode }),
  select: (selectedId) => set({ selectedId }),
  hover: (hoveredId) => set({ hoveredId }),
  setQuality: (quality) => set({ quality }),
  toggleTrueSpin: () => set((s) => ({ trueSpin: !s.trueSpin })),
  refocus: () => set((s) => ({ focusRequest: s.focusRequest + 1 })),
  // Mit der Liste verschwinden auch die Sichtlinien
  setEventsOpen: (eventsOpen) =>
    set((s) => ({ eventsOpen, activeEvent: eventsOpen ? s.activeEvent : null })),
  setActiveEvent: (activeEvent) => set({ activeEvent }),
  startBeam: (targetId) => {
    beamClock.elapsed = 0;
    beamClock.distanceAu = 0;
    beamClock.arrivedAtMs = null;
    set({ beam: { targetId, speed: 1 } });
  },
  setBeamSpeed: (speed) => set((s) => ({ beam: s.beam && { ...s.beam, speed } })),
  stopBeam: () => set({ beam: null }),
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
