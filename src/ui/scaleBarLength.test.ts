import { describe, expect, it } from 'vitest';
import { AU_KM } from '../data/bodies';
import { AU_PER_LY } from '../scene/layout';
import { niceBelow, scaleBarLength } from './scaleBarLength';

describe('Maßstabsleiste', () => {
  it('rundet auf 1, 2 oder 5 mal eine Zehnerpotenz ab', () => {
    expect(niceBelow(7.3)).toBe(5);
    expect(niceBelow(1999)).toBe(1000);
    expect(niceBelow(0.031)).toBeCloseTo(0.02, 12);
    expect(niceBelow(50)).toBe(50);
  });

  it('wählt Kilometer, AE oder Lichtjahre', () => {
    // 1.000 km pro Pixel: höchstens 120.000 km → 100.000 km
    expect(scaleBarLength(1000 / AU_KM)).toMatchObject({ label: '100.000 km' });
    expect(scaleBarLength(1e5 / AU_KM)).toMatchObject({ label: '10 Mio. km' });
    expect(scaleBarLength(0.1)).toMatchObject({ label: '10 AE', px: 100 });
    expect(scaleBarLength(AU_PER_LY / 20)).toMatchObject({ label: '5 Lichtjahre', px: 100 });
    expect(scaleBarLength(AU_PER_LY / 120)).toMatchObject({ label: '1 Lichtjahr' });
    expect(scaleBarLength((AU_PER_LY * 1e6) / 100)).toMatchObject({
      label: '1 Mio. Lichtjahre',
    });
    // Die ganze Milchstraße
    expect(scaleBarLength((AU_PER_LY * 20_000) / 100)).toMatchObject({
      label: '20.000 Lichtjahre',
      px: 100,
    });
  });

  it('bleibt höchstens so lang wie erlaubt und nicht zu kurz', () => {
    for (let exp = -8; exp < 8; exp += 0.37) {
      const { px } = scaleBarLength(10 ** exp);
      expect(px).toBeLessThanOrEqual(120 + 1e-9);
      expect(px).toBeGreaterThan(23);
    }
  });
});
