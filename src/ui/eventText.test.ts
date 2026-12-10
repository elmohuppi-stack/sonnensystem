import { describe, expect, it } from 'vitest';
import { utFromMs } from '../sim/clock';
import { eventGroup, eventText, formatLatLon } from './eventText';
import { formatDuration } from './format';

const ut = (iso: string) => utFromMs(Date.parse(iso));

describe('formatLatLon', () => {
  it('schreibt Nord, Süd, Ost und West', () => {
    expect(formatLatLon(25.5, 33.2)).toBe('25,5° N, 33,2° O');
    expect(formatLatLon(-43.62, -71.2)).toBe('43,6° S, 71,2° W');
  });
});

describe('formatDuration', () => {
  it('nimmt Sekunden, Minuten oder Stunden', () => {
    expect(formatDuration(42.7)).toBe('42 Sek.');
    expect(formatDuration(499)).toBe('8 Min. 19 Sek.');
    expect(formatDuration(15_000)).toBe('4 Std. 10 Min.');
  });
});

describe('eventText', () => {
  it('beschreibt eine totale Sonnenfinsternis mit Ort', () => {
    const text = eventText({
      kind: 'sonnenfinsternis',
      ut: ut('2027-08-02T10:06Z'),
      type: 'total',
      latitude: 25.5,
      longitude: 33.2,
      bodies: ['sun', 'moon'],
    });
    expect(text.title).toBe('Totale Sonnenfinsternis');
    expect(text.detail).toBe('Am längsten bei 25,5° N, 33,2° O');
  });

  it('nennt bei einer partiellen Mondfinsternis den Anteil', () => {
    const event = {
      kind: 'mondfinsternis',
      ut: 0,
      type: 'partiell',
      obscuration: 0.334,
      bodies: ['sun', 'moon'],
    } as const;
    expect(eventText(event).detail).toBe('33 % des Monds im Kernschatten der Erde');
    expect(eventGroup(event)).toBe('finsternisse');
  });

  it('vergleicht eine enge Konjunktion mit dem Vollmond', () => {
    const event = {
      kind: 'konjunktion',
      ut: 0,
      pair: ['venus', 'jupiter'],
      separation: 0.49,
      side: 'abend',
      bodies: ['venus', 'jupiter'],
    } as const;
    const text = eventText(event);
    expect(text.title).toBe('Venus und Jupiter');
    expect(text.detail).toBe('0,5° auseinander, enger als der Vollmond breit, am Abendhimmel');
    expect(eventGroup(event)).toBe('planeten');
  });

  it('nennt bei einer engen Parade den engsten Tag', () => {
    const text = eventText({
      kind: 'parade',
      ut: ut('2040-09-08T12:00Z'),
      start: ut('2040-08-30T12:00Z'),
      end: ut('2040-09-15T12:00Z'),
      span: 9.3,
      side: 'abend',
      bodies: ['mercury', 'venus', 'mars', 'jupiter', 'saturn'],
    });
    expect(text.title).toBe('Planetenparade am Abendhimmel');
    expect(text.detail).toBe(
      'Alle fünf hellen Planeten zugleich, 30.08.2040 bis 15.09.2040; am 08.09.2040 alle in 9°',
    );
  });

  it('nennt den Planeten und die Dauer eines Transits', () => {
    const text = eventText({
      kind: 'transit',
      ut: 0,
      planet: 'mercury',
      hours: 4.43,
      bodies: ['sun', 'mercury'],
    });
    expect(text.title).toBe('Merkur vor der Sonne');
    expect(text.detail).toMatch(/^4 Std\. 25 Min\. lang/);
  });
});
