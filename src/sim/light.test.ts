import { describe, expect, it } from 'vitest';
import { beamFraction, lightSeconds } from './light';

describe('Lichtlaufzeit', () => {
  it('braucht 8 Minuten 19 Sekunden für eine AE', () => {
    expect(lightSeconds(1)).toBeCloseTo(499.0, 0);
  });

  it('gibt den Anteil des Wegs, begrenzt auf 0 bis 1', () => {
    expect(beamFraction(249.5, 1)).toBeCloseTo(0.5, 3);
    expect(beamFraction(10_000, 1)).toBe(1);
    expect(beamFraction(-5, 1)).toBe(0);
    expect(beamFraction(5, 0)).toBe(1);
  });
});
