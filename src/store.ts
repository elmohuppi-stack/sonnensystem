import { create } from 'zustand';
import { planets } from './data/bodies';
import { randomStartAngles } from './scene/layout';

export type Quality = 'high' | 'low';

interface SimState {
  playing: boolean;
  speed: number;
  selectedId: string | null;
  hoveredId: string | null;
  /** `low` schaltet Bloom ab und rendert mit einfacher Pixeldichte. */
  quality: Quality;
  togglePlaying: () => void;
  setSpeed: (speed: number) => void;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  setQuality: (quality: Quality) => void;
}

export const useSim = create<SimState>()((set) => ({
  playing: true,
  speed: 1,
  selectedId: null,
  hoveredId: null,
  quality: 'high',
  togglePlaying: () => set((s) => ({ playing: !s.playing })),
  setSpeed: (speed) => set({ speed }),
  select: (selectedId) => set({ selectedId }),
  hover: (hoveredId) => set({ hoveredId }),
  setQuality: (quality) => set({ quality }),
}));

/**
 * Simulationszeit in Tagen seit dem Start. Sie ändert sich jedes Frame und liegt
 * deshalb nicht im React-Zustand: Die Szene liest sie in `useFrame`, ohne dass
 * React neu rendert.
 */
export const simTime = { days: 0 };

/** Startwinkel der Planeten, einmal pro Seitenaufruf gewürfelt. */
export const startAngles = randomStartAngles(planets);
