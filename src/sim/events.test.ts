import { describe, expect, it } from 'vitest';
import { utFromMs } from './clock';
import { findEvents, type SkyEvent, smallestArc } from './events';

const ut = (iso: string) => utFromMs(Date.parse(iso));
const day = (e: SkyEvent) =>
  new Date(Date.UTC(2000, 0, 1, 12) + e.ut * 86_400_000).toISOString().slice(0, 10);

describe('smallestArc', () => {
  it('findet den kürzesten Bogen, auch über 0° hinweg', () => {
    expect(smallestArc([10, 20, 30])).toBeCloseTo(20);
    expect(smallestArc([350, 5, 20])).toBeCloseTo(30);
    expect(smallestArc([0, 120, 240])).toBeCloseTo(240);
  });
});

describe('findEvents', () => {
  it('kennt die totale Sonnenfinsternis vom 2. August 2027 über Ägypten', () => {
    const events = findEvents(ut('2027-07-01'), ut('2027-09-01'));
    const eclipse = events.find((e) => e.kind === 'sonnenfinsternis');
    expect(eclipse && day(eclipse)).toBe('2027-08-02');
    if (eclipse?.kind !== 'sonnenfinsternis') throw new Error('keine Sonnenfinsternis');
    expect(eclipse.type).toBe('total');
    // NASA: größte Finsternis bei 25,5° N, 33,2° O (nahe Luxor)
    expect(eclipse.latitude).toBeCloseTo(25.5, 0);
    expect(eclipse.longitude).toBeCloseTo(33.2, 0);
  });

  it('lässt Halbschattenfinsternisse weg und findet die totale vom 31. Dezember 2028', () => {
    const in2027 = findEvents(ut('2027-01-01'), ut('2028-01-01'));
    // 2027 gibt es nur Halbschatten-Mondfinsternisse
    expect(in2027.filter((e) => e.kind === 'mondfinsternis')).toEqual([]);
    const lunar = findEvents(ut('2028-12-01'), ut('2029-01-15')).find(
      (e) => e.kind === 'mondfinsternis',
    );
    expect(lunar && day(lunar)).toBe('2028-12-31');
    expect(lunar?.kind === 'mondfinsternis' && lunar.type).toBe('total');
  });

  it('findet den Merkurtransit vom 13. November 2032', () => {
    const transit = findEvents(ut('2032-10-01'), ut('2032-12-31')).find(
      (e) => e.kind === 'transit',
    );
    expect(transit && day(transit)).toBe('2032-11-13');
    expect(transit?.kind === 'transit' && transit.planet).toBe('mercury');
    expect(transit?.kind === 'transit' && transit.hours).toBeGreaterThan(3);
  });

  it('findet die Große Konjunktion von Jupiter und Saturn am 21. Dezember 2020', () => {
    const conj = findEvents(ut('2020-12-01'), ut('2021-01-10')).find(
      (e) => e.kind === 'konjunktion' && e.pair.join() === 'jupiter,saturn',
    );
    expect(conj && day(conj)).toBe('2020-12-21');
    if (conj?.kind !== 'konjunktion') throw new Error('keine Konjunktion');
    // 6,1 Bogenminuten
    expect(conj.separation).toBeCloseTo(0.1, 1);
    expect(conj.side).toBe('abend');
  });

  it('findet Venus und Jupiter am Abendhimmel am 2. März 2023', () => {
    const conj = findEvents(ut('2023-02-15'), ut('2023-03-15')).find(
      (e) => e.kind === 'konjunktion' && e.pair.join() === 'venus,jupiter',
    );
    expect(conj && day(conj)).toBe('2023-03-02');
    expect(conj?.kind === 'konjunktion' && conj.side).toBe('abend');
    expect(conj?.kind === 'konjunktion' && conj.separation).toBeLessThan(0.6);
  });

  it('findet die Parade am Morgenhimmel im Juni 2022', () => {
    const parade = findEvents(ut('2022-05-01'), ut('2022-08-01')).find((e) => e.kind === 'parade');
    if (parade?.kind !== 'parade') throw new Error('keine Parade');
    expect(parade.side).toBe('morgen');
    expect(parade.end - parade.start).toBeGreaterThan(20);
  });

  it('findet die enge Gruppe vom 8. September 2040', () => {
    const parade = findEvents(ut('2040-08-01'), ut('2040-10-01')).find((e) => e.kind === 'parade');
    if (parade?.kind !== 'parade') throw new Error('keine Parade');
    expect(parade.side).toBe('abend');
    expect(day(parade)).toBe('2040-09-08');
    expect(parade.span).toBeLessThan(10);
  });

  it('meldet keine Konjunktion dicht an der Sonne und sortiert nach Datum', () => {
    const events = findEvents(ut('2026-12-10'), ut('2031-12-10'));
    const uts = events.map((e) => e.ut);
    expect(uts).toEqual([...uts].sort((a, b) => a - b));
    expect(events.length).toBeGreaterThan(15);
    for (const e of events) {
      if (e.kind === 'konjunktion') expect(e.separation).toBeLessThanOrEqual(1);
    }
  });
});
