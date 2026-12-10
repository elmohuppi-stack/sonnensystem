import { describe, expect, it } from 'vitest';
import { fitScale, MIN_PLANET_RADIUS_PX, planetRadiusPx } from './scale';

describe('fitScale', () => {
  it('passt das System in die kürzere Seite', () => {
    const scale = fitScale(1600, 900, 430, 16);
    expect(430 * scale).toBeCloseTo(900 / 2 - 16, 9);
  });

  it('funktioniert im Hochformat (Handy)', () => {
    const scale = fitScale(375, 700, 430, 16);
    expect(430 * scale).toBeLessThanOrEqual(375 / 2);
  });

  it('wird bei winziger Fläche nicht negativ', () => {
    expect(fitScale(10, 10, 430, 16)).toBe(0);
  });
});

describe('planetRadiusPx', () => {
  it('hält kleine Planeten sichtbar', () => {
    expect(planetRadiusPx(4, 0.1)).toBe(MIN_PLANET_RADIUS_PX);
    expect(planetRadiusPx(18, 1)).toBe(18);
  });
});
