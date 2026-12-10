import { create } from 'zustand';
import type { ScaleMode } from './scene/layout';
import { clampUt, DEFAULT_RATE, utFromMs } from './sim/clock';

export type Quality = 'high' | 'low';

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
}));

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
