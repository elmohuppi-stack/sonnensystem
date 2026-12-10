import { describe, expect, it } from 'vitest';
import { MEDIAN_ORBIT, orbitPoint, PLANET_NINE, periodYears, sampleOrbits } from './planetNine';

const length = (p: { x: number; y: number; z: number }) => Math.hypot(p.x, p.y, p.z);
const DEG = 180 / Math.PI;

describe('Planet Neun, hypothetisch', () => {
  it('Medianbahn: Perihel 300 AE, Aphel 460 AE, in Richtung ϖ', () => {
    const peri = orbitPoint(MEDIAN_ORBIT, 0);
    expect(length(peri)).toBeCloseTo(300, 6);
    expect(length(orbitPoint(MEDIAN_ORBIT, Math.PI))).toBeCloseTo(460, 6);
    // Bei kleiner Neigung liegt das Perihel nahe der Länge ϖ
    const lon = (Math.atan2(peri.y, peri.x) * DEG + 360) % 360;
    expect(Math.abs(lon - PLANET_NINE.varpiDeg[1])).toBeLessThan(3);
  });

  it('die gezogenen Bahnen streuen wie in der Arbeit', () => {
    const orbits = sampleOrbits(2000);
    const sorted = (f: (o: (typeof orbits)[number]) => number) =>
      orbits.map(f).sort((x, y) => x - y);
    const median = (values: number[]) => values[Math.floor(values.length / 2)] ?? Number.NaN;
    expect(median(sorted((o) => o.a))).toBeGreaterThan(360);
    expect(median(sorted((o) => o.a))).toBeLessThan(420);
    expect(median(sorted((o) => o.a * (1 - o.e)))).toBeGreaterThan(280);
    expect(median(sorted((o) => o.a * (1 - o.e)))).toBeLessThan(320);
    expect(median(sorted((o) => o.i * DEG))).toBeCloseTo(16, 0);
    for (const o of orbits) {
      expect(o.e).toBeGreaterThanOrEqual(0);
      expect(o.e).toBeLessThanOrEqual(0.6);
    }
    // Immer dieselben Bahnen
    expect(sampleOrbits(5)).toEqual(sampleOrbits(5));
  });

  it('Umlaufzeit bei 380 AE rund 7.400 Jahre', () => {
    expect(periodYears(380)).toBeCloseTo(7408, -1);
  });
});
