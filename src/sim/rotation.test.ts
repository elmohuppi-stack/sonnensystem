import { describe, expect, it } from 'vitest';
import { DAYS_PER_SECOND_AT_1X } from './clock';
import { TWO_PI } from './orbit';
import { degToRad, MAX_SPIN_REV_PER_SECOND, spinRadiansPerSecond } from './rotation';

const revPerSecond = (hours: number, speed: number) =>
  spinRadiansPerSecond(hours, DAYS_PER_SECOND_AT_1X * speed) / TWO_PI;

describe('spinRadiansPerSecond', () => {
  it('Erde dreht sich bei 1× gemächlich (etwa alle fünf Sekunden)', () => {
    expect(1 / revPerSecond(23.9, 1)).toBeGreaterThan(4);
    expect(1 / revPerSecond(23.9, 1)).toBeLessThan(6);
  });

  it('erhält das Verhältnis zwischen den Planeten, solange nichts begrenzt wird', () => {
    expect(revPerSecond(9.9, 1) / revPerSecond(23.9, 1)).toBeCloseTo(23.9 / 9.9, 6);
  });

  it('ist für rückläufige Planeten positiv (Richtung kommt aus der Achsneigung)', () => {
    expect(spinRadiansPerSecond(-5832.5, 10)).toBeGreaterThan(0);
    expect(spinRadiansPerSecond(-17.2, 10)).toBe(spinRadiansPerSecond(17.2, 10));
  });

  it('wird bei hoher Geschwindigkeit begrenzt', () => {
    expect(revPerSecond(9.9, 100)).toBe(MAX_SPIN_REV_PER_SECOND);
  });

  it('steht still, wenn die Zeit steht', () => {
    expect(spinRadiansPerSecond(23.9, 0)).toBe(0);
  });
});

describe('degToRad', () => {
  it('rechnet um', () => {
    expect(degToRad(180)).toBeCloseTo(Math.PI, 12);
  });
});
