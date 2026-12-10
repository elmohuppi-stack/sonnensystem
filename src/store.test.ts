import { beforeEach, describe, expect, it } from 'vitest';
import { useSim } from './store';

describe('Stufen des Zooms', () => {
  beforeEach(() => useSim.setState({ selectedId: null, stage: 'planeten', tourStop: null }));

  it('eine Auswahl führt zu ihrer Stufe, Esc bleibt dort', () => {
    const { select } = useSim.getState();
    select('milkyway');
    expect(useSim.getState().stage).toBe('galaxis');
    select(null);
    expect(useSim.getState().stage).toBe('galaxis');
    select('sirius');
    expect(useSim.getState().stage).toBe('sterne');
    select('andromeda');
    expect(useSim.getState().stage).toBe('gruppe');
    select('lmc');
    expect(useSim.getState().stage).toBe('gruppe');
    select('earth');
    expect(useSim.getState().stage).toBe('planeten');
  });

  it('ein Sprung zur Stufe hebt Auswahl und Tour auf', () => {
    useSim.setState({ selectedId: 'mars', tourStop: 3 });
    const before = useSim.getState().focusRequest;
    useSim.getState().goToStage('galaxis');
    const s = useSim.getState();
    expect(s).toMatchObject({ stage: 'galaxis', selectedId: null, tourStop: null });
    expect(s.focusRequest).toBe(before + 1);
  });
});
