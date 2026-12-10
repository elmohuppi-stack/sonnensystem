/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { beltPosition, decodeBelt, TROJAN_GROUP } from './belt';
import { helioEcliptic } from './ephemeris';

const file = readFileSync(new URL('../../public/data/small-bodies.bin', import.meta.url));
const data = decodeBelt(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

const indices = (group: number) =>
  Array.from({ length: data.count }, (_, k) => k).filter((k) => data.group[k] === group);

describe('Gürtel', () => {
  it('enthält Hauptgürtel, Trojaner und Kuipergürtel', () => {
    expect(data.count).toBeGreaterThan(30_000);
    const counts = [0, 1, 2].map((g) => indices(g).length);
    expect(counts[0]).toBeGreaterThan(18_000);
    expect(counts[1]).toBeGreaterThan(4_000);
    expect(counts[2]).toBeGreaterThan(8_000);
    expect(counts.reduce((a, b) => a + b)).toBe(data.count);
  });

  it('große Halbachsen liegen im richtigen Bereich', () => {
    for (const k of indices(0)) expect(data.a[k]).toBeGreaterThan(1.7);
    for (const k of indices(0)) expect(data.a[k]).toBeLessThan(4.7);
    for (const k of indices(2)) expect(data.a[k]).toBeGreaterThan(25);
  });

  // Die Trojaner laufen Jupiter 60° voraus (L4) oder hinterher (L5), zu jedem Datum.
  for (const [year, ut] of [
    [1600, -146_097],
    [2026, 9840],
    [2400, 146_097],
  ] as const) {
    it(`Trojaner stehen ${year} um L4 und L5`, () => {
      const jupiter = helioEcliptic('jupiter', ut);
      const lj = Math.atan2(jupiter.y, jupiter.x);
      const p = { x: 0, y: 0, z: 0 };
      let near = 0;
      const trojans = indices(TROJAN_GROUP);
      for (const k of trojans) {
        beltPosition(data, k, ut, p);
        const d = ((((Math.atan2(p.y, p.x) - lj) * 180) / Math.PI + 540) % 360) - 180;
        if (Math.abs(Math.abs(d) - 60) < 35) near++;
      }
      expect(near / trojans.length).toBeGreaterThan(0.9);
    });
  }
});
