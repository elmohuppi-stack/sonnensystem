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

describe('Größenvergleich und eigene Angaben', () => {
  beforeEach(() =>
    useSim.setState({ selectedId: 'saturn', comparison: null, eventsOpen: false, tourStop: null }),
  );

  it('der Vergleich endet mit einer anderen Auswahl, der Ereignisliste oder der Tour', () => {
    const { setComparison, select, setEventsOpen, setTourStop } = useSim.getState();
    setComparison({ a: 'saturn', b: 'earth' });
    select('saturn');
    expect(useSim.getState().comparison).toEqual({ a: 'saturn', b: 'earth' });
    select('mars');
    expect(useSim.getState().comparison).toBeNull();
    setComparison({ a: 'mars', b: 'earth' });
    setEventsOpen(true);
    expect(useSim.getState().comparison).toBeNull();
    setEventsOpen(false);
    setComparison({ a: 'mars', b: 'earth' });
    setTourStop(0);
    expect(useSim.getState().comparison).toBeNull();
  });

  it('Geburtstag und Gewicht lassen sich einzeln setzen', () => {
    const { setYou } = useSim.getState();
    setYou({ birthday: '2001-03-15', weightKg: null });
    setYou({ weightKg: 70 });
    expect(useSim.getState().you).toEqual({ birthday: '2001-03-15', weightKg: 70 });
  });
});
