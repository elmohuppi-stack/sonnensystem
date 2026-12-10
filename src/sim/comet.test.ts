import { describe, expect, it } from 'vitest';
import { cometActivity, cometTail, DUST_TAIL_AU, ION_TAIL_AU } from './comet';
import type { Vec3 } from './ephemeris';

const len = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;

describe('Kometenschweif', () => {
  it('erst innerhalb von 3 AE, voll im Perihel', () => {
    expect(cometActivity(35)).toBe(0);
    expect(cometActivity(3)).toBe(0);
    expect(cometActivity(1.5)).toBeGreaterThan(0.3);
    expect(cometActivity(0.6)).toBe(1);
  });

  it('Ionenschweif zeigt genau von der Sonne weg', () => {
    const pos = { x: 0.3, y: -0.5, z: 0.1 };
    const tail = cometTail(pos, { x: 0, y: 0, z: 1 });
    expect(len(tail.ion)).toBeCloseTo(ION_TAIL_AU, 6);
    expect(dot(tail.ion, pos) / (len(tail.ion) * len(pos))).toBeCloseTo(1, 9);
  });

  it('Staubschweif biegt gegen die Bewegung zurück', () => {
    const pos = { x: 0.6, y: 0, z: 0 };
    const velocity = { x: -0.2, y: 1, z: 0 };
    const tail = cometTail(pos, velocity);
    expect(len(tail.dustEnd)).toBeCloseTo(DUST_TAIL_AU, 6);
    // weg von der Sonne, aber hinter dem Kometen zurück
    expect(tail.dustEnd.x).toBeGreaterThan(0);
    expect(tail.dustEnd.y).toBeLessThan(0);
    expect(tail.dustEnd.z).toBeCloseTo(0, 9);
  });

  it('ohne Aktivität kein Schweif', () => {
    const tail = cometTail({ x: 20, y: 0, z: 0 }, { x: 0, y: 1, z: 0 });
    expect(len(tail.ion)).toBe(0);
    expect(len(tail.dustEnd)).toBe(0);
  });
});
