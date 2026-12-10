import { describe, expect, it } from 'vitest';
import { orbitAngle, pointOnCircle, TWO_PI } from './orbit';

describe('orbitAngle', () => {
  it('ist nach einer Umlaufzeit wieder am Start', () => {
    expect(orbitAngle(1, 687, 687)).toBeCloseTo(1, 9);
  });

  it('ist nach halber Umlaufzeit gegenüber', () => {
    expect(orbitAngle(0, 365.2, 182.6)).toBeCloseTo(Math.PI, 9);
  });

  it('bleibt im Bereich 0 … 2π, auch rückwärts', () => {
    for (const days of [-1000, -1, 0, 1, 1e6]) {
      const angle = orbitAngle(0.5, 88, days);
      expect(angle).toBeGreaterThanOrEqual(0);
      expect(angle).toBeLessThan(TWO_PI);
    }
  });
});

describe('pointOnCircle', () => {
  it('liegt im richtigen Abstand vom Mittelpunkt', () => {
    const p = pointOnCircle({ x: 10, y: 20 }, 5, 1.234);
    expect(Math.hypot(p.x - 10, p.y - 20)).toBeCloseTo(5, 9);
  });
});
