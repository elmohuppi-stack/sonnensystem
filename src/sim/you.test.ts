import { describe, expect, it } from 'vitest';
import { planets } from '../data/bodies';
import { ageOn, EARTH_GRAVITY, earthAge, nextBirthday, parseBirthday, weightOn } from './you';

const DAY = 86_400_000;

describe('parseBirthday', () => {
  it('liest ein Datum aus dem Datumsfeld', () => {
    expect(parseBirthday('2001-03-15')).toBe(Date.UTC(2001, 2, 15, 12));
  });

  it('verwirft leere und unmögliche Daten', () => {
    expect(parseBirthday('')).toBeNull();
    expect(parseBirthday('2001-02-31')).toBeNull();
    expect(parseBirthday('15.03.2001')).toBeNull();
  });
});

describe('Alter auf anderen Welten', () => {
  const mars = planets.find((p) => p.id === 'mars');

  it('zählt Umläufe seit der Geburt', () => {
    const birth = Date.UTC(2000, 0, 1, 12);
    expect(ageOn(birth, birth + 687 * 10 * DAY, 687)).toBeCloseTo(10, 10);
    expect(mars?.orbitalPeriodDays).toBe(687);
  });

  it('findet den nächsten Geburtstag', () => {
    const birth = Date.UTC(2000, 0, 1, 12);
    const now = birth + 687 * 2.5 * DAY;
    expect(nextBirthday(birth, now, 687)).toEqual({ count: 3, ms: birth + 3 * 687 * DAY });
  });

  it('nennt vor dem ersten Umlauf den ersten Geburtstag', () => {
    const birth = Date.UTC(2020, 0, 1, 12);
    expect(nextBirthday(birth, birth + 10 * DAY, 90_560).count).toBe(1);
  });

  it('rechnet auf der Erde mit dem Kalender', () => {
    const birth = Date.UTC(2001, 2, 15, 12);
    const before = earthAge(birth, Date.UTC(2026, 2, 14, 18));
    expect(before.years).toBe(24);
    expect(before.next).toEqual({ count: 25, ms: Date.UTC(2026, 2, 15, 12) });
    const on = earthAge(birth, Date.UTC(2026, 2, 15, 13));
    expect(on.years).toBe(25);
    expect(new Date(on.next.ms).getUTCFullYear()).toBe(2027);
  });
});

describe('Gewicht auf anderen Welten', () => {
  it('zeigt auf der Erde das eigene Gewicht', () => {
    const earth = planets.find((p) => p.id === 'earth');
    expect(earth?.surfaceGravity).toBe(EARTH_GRAVITY);
    expect(weightOn(70, EARTH_GRAVITY)).toBe(70);
  });

  it('rechnet mit der Schwere des Körpers', () => {
    expect(weightOn(70, 3.7)).toBeCloseTo(26.43, 2);
    expect(weightOn(70, 23.1)).toBeCloseTo(165, 0);
  });

  it('kennt die Schwere aller Planeten und Plutos', () => {
    for (const p of planets) expect(p.surfaceGravity, p.id).toBeGreaterThan(0);
  });
});
