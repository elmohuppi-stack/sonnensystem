import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { findBody } from '../scene/layout';
import { useSim } from '../store';
import { SEARCH_ENTRIES } from '../ui/bodySearch';
import { featureById } from './outer';
import { clipById } from './sounds';
import { TOUR } from './tour';

describe('Tour', () => {
  afterEach(() => {
    useSim.setState({ tourStop: null, selectedId: null, eventsOpen: false });
  });

  it('führt von der Sonne bis Pluto, jede Station ist wählbar', () => {
    expect(TOUR[0]?.id).toBe('sun');
    expect(TOUR.at(-1)?.id).toBe('pluto');
    for (const stop of TOUR) {
      expect(findBody(stop.id) ?? featureById.get(stop.id), stop.id).toBeDefined();
      expect(stop.title.length).toBeGreaterThan(5);
      // Eine Tafel soll in die Zeit passen, die die Station dauert
      expect(stop.text.length, stop.id).toBeLessThan(330);
    }
  });

  it('wählt den Körper der Station und endet nach der letzten in der Übersicht', () => {
    const { startTour, setTourStop } = useSim.getState();
    useSim.setState({ rate: 30 });
    startTour();
    // Höchstens ein Tag pro Sekunde, damit die Planeten nicht davonrasen
    expect(useSim.getState()).toMatchObject({
      tourStop: 0,
      selectedId: 'sun',
      tourAuto: true,
      rate: 1,
    });
    setTourStop(3);
    expect(useSim.getState()).toMatchObject({ tourStop: 3, selectedId: 'earth' });
    setTourStop(TOUR.length);
    expect(useSim.getState()).toMatchObject({ tourStop: null, selectedId: null });
  });

  it('endet, wenn jemand selbst etwas wählt oder die Ereignisse öffnet', () => {
    const s = useSim.getState();
    s.startTour();
    s.select('sun');
    expect(useSim.getState().tourStop).toBe(0);
    s.select('mars');
    expect(useSim.getState()).toMatchObject({ tourStop: null, selectedId: 'mars' });

    s.startTour();
    s.setEventsOpen(true);
    expect(useSim.getState().tourStop).toBeNull();
    s.setTourStop(2);
    expect(useSim.getState().eventsOpen).toBe(false);
  });
});

describe('Sonne', () => {
  it('steht in der Suche und hat ein Infofeld', () => {
    expect(SEARCH_ENTRIES[0]).toMatchObject({ id: 'sun', name: 'Sonne', hint: 'Stern' });
    expect(featureById.get('sun')?.kind).toBe('star');
  });
});

describe('Klänge', () => {
  it('gehören zu wählbaren Körpern, die Dateien liegen in public/audio', () => {
    for (const [id, clip] of clipById) {
      expect(findBody(id) ?? featureById.get(id), id).toBeDefined();
      expect(existsSync(`public/audio/${clip.file}`), clip.file).toBe(true);
      expect(clip.credit.license).toMatch(/^CC BY/);
    }
  });
});
