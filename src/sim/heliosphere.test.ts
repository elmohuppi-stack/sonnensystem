import { describe, expect, it } from 'vitest';
import { utFromMs } from './clock';
import type { Vec3 } from './ephemeris';
import { boundaryAu, HELIOPAUSE, TERMINATION_SHOCK, UPWIND } from './heliosphere';
import { probeState } from './probe';

/** Richtung und Abstand einer Sonde an einem Datum. */
function probeAt(id: string, y: number, m: number, d: number): { dir: Vec3; r: number } {
  const p = { x: 0, y: 0, z: 0 };
  probeState(id, utFromMs(Date.UTC(y, m - 1, d)), p);
  const r = Math.hypot(p.x, p.y, p.z);
  return { dir: { x: p.x / r, y: p.y / r, z: p.z / r }, r };
}

describe('Form der Heliosphäre', () => {
  it('trifft die Durchgänge der Voyager-Sonden auf 3 AE', () => {
    const crossings = [
      { boundary: TERMINATION_SHOCK, ...probeAt('voyager1', 2004, 12, 16) }, // 94 AE
      { boundary: TERMINATION_SHOCK, ...probeAt('voyager2', 2007, 8, 31) }, // 84 AE
      { boundary: HELIOPAUSE, ...probeAt('voyager1', 2012, 8, 25) }, // 121,6 AE
      { boundary: HELIOPAUSE, ...probeAt('voyager2', 2018, 11, 5) }, // 119 AE
    ];
    for (const { boundary, dir, r } of crossings) {
      expect(Math.abs(boundaryAu(boundary, dir) - r)).toBeLessThan(3);
    }
  });

  it('Nase bei 120 und 90 AE, Schweif länger als die Flanken', () => {
    // Die Nase liegt 5° nördlich; der Nord-Süd-Unterschied schiebt sie etwas hinaus
    expect(Math.abs(boundaryAu(HELIOPAUSE, UPWIND) - 120)).toBeLessThan(1);
    expect(Math.abs(boundaryAu(TERMINATION_SHOCK, UPWIND) - 90)).toBeLessThan(1);
    const tail = { x: -UPWIND.x, y: -UPWIND.y, z: -UPWIND.z };
    expect(boundaryAu(HELIOPAUSE, tail)).toBeGreaterThan(300);
    // Der Termination Shock liegt überall innerhalb der Heliopause
    for (let k = 0; k < 200; k++) {
      const z = (k / 199) * 2 - 1;
      const phi = k * 2.399963;
      const s = Math.sqrt(1 - z * z);
      const dir = { x: s * Math.cos(phi), y: s * Math.sin(phi), z };
      expect(boundaryAu(TERMINATION_SHOCK, dir)).toBeLessThan(boundaryAu(HELIOPAUSE, dir) - 15);
    }
  });
});
