import { describe, expect, it } from 'vitest';
import { AU_KM } from '../data/bodies';
import { utFromMs } from './clock';
import type { Vec3 } from './ephemeris';
import horizonsVoyager from './fixtures/horizons-voyager.json';
import { probeStart, probeState } from './probe';

const fixture = horizonsVoyager as Record<string, number[][]>;
const v = (): Vec3 => ({ x: 0, y: 0, z: 0 });
const length = (p: Vec3) => Math.hypot(p.x, p.y, p.z);
const ut = (y: number, m: number, d: number) => utFromMs(Date.UTC(y, m - 1, d));

describe('Voyager gegen JPL Horizons', () => {
  for (const id of ['voyager1', 'voyager2']) {
    it(`${id}: jeder Prüfpunkt auf 0,0002 AE genau`, () => {
      const rows = fixture[id] ?? [];
      expect(rows.length).toBeGreaterThan(30);
      const p = v();
      for (const [t, x, y, z] of rows) {
        expect(probeState(id, t ?? 0, p)).toBe(true);
        expect(Math.hypot(p.x - (x ?? 0), p.y - (y ?? 0), p.z - (z ?? 0))).toBeLessThan(2e-4);
      }
    });
  }

  it('vor dem Start gibt es keine Position', () => {
    expect(probeStart('voyager2')).toBeLessThan(probeStart('voyager1'));
    expect(probeState('voyager1', ut(1977, 9, 4), v())).toBe(false);
    expect(probeState('voyager1', ut(1977, 9, 6), v())).toBe(true);
  });

  it('Heliopause: Voyager 1 bei 121,6 AE (25.08.2012), Voyager 2 bei 119 AE (05.11.2018)', () => {
    const p = v();
    probeState('voyager1', ut(2012, 8, 25), p);
    expect(length(p)).toBeCloseTo(121.6, 0);
    probeState('voyager2', ut(2018, 11, 5), p);
    expect(Math.abs(length(p) - 119)).toBeLessThan(0.5);
  });

  it('Geschwindigkeit passt zur Änderung des Orts, Voyager 1 mit etwa 17 km/s', () => {
    const p = v();
    const q = v();
    const vel = v();
    const t = ut(2026, 12, 10);
    probeState('voyager1', t, p, vel);
    probeState('voyager1', t + 1, q);
    expect(q.x - p.x).toBeCloseTo(vel.x, 5);
    expect(q.y - p.y).toBeCloseTo(vel.y, 5);
    const kmPerS = (length(vel) * AU_KM) / 86_400;
    expect(kmPerS).toBeGreaterThan(16.5);
    expect(kmPerS).toBeLessThan(17.5);
  });

  it('reicht bis Ende 2400 und fliegt nach 2100 weiter nach außen', () => {
    const p = v();
    probeState('voyager1', ut(2100, 6, 1), p);
    const r2100 = length(p);
    expect(probeState('voyager1', ut(2400, 12, 31), p)).toBe(true);
    expect(length(p)).toBeGreaterThan(r2100 + 900);
  });
});
