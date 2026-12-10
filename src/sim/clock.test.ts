import { describe, expect, it } from 'vitest';
import {
  advanceDays,
  DAYS_PER_SECOND_AT_1X,
  MAX_FRAME_MS,
  MAX_SPEED,
  MIN_SPEED,
  sliderFromSpeed,
  speedFromSlider,
} from './clock';

describe('advanceDays', () => {
  it('läuft bei 60 Hz und 120 Hz gleich schnell', () => {
    let at60 = 0;
    let at120 = 0;
    for (let i = 0; i < 60; i++) at60 = advanceDays(at60, 1000 / 60, 1);
    for (let i = 0; i < 120; i++) at120 = advanceDays(at120, 1000 / 120, 1);
    expect(at60).toBeCloseTo(DAYS_PER_SECOND_AT_1X, 6);
    expect(at120).toBeCloseTo(at60, 6);
  });

  it('ein Erdjahr dauert bei 1× etwa zehn Sekunden', () => {
    expect(365.25 / DAYS_PER_SECOND_AT_1X).toBeCloseTo(10, 6);
  });

  it('skaliert mit der Geschwindigkeit', () => {
    expect(advanceDays(0, 50, 10)).toBeCloseTo(advanceDays(0, 50, 1) * 10, 9);
  });

  it('springt nach langer Pause nicht', () => {
    expect(advanceDays(0, 60_000, 1)).toBeCloseTo(advanceDays(0, MAX_FRAME_MS, 1), 9);
    expect(advanceDays(5, -20, 1)).toBe(5);
  });
});

describe('Geschwindigkeitsregler', () => {
  it('deckt den Bereich logarithmisch ab', () => {
    expect(speedFromSlider(0)).toBeCloseTo(MIN_SPEED, 9);
    expect(speedFromSlider(1)).toBeCloseTo(MAX_SPEED, 9);
    expect(speedFromSlider(0.5)).toBeCloseTo(Math.sqrt(MIN_SPEED * MAX_SPEED), 9);
  });

  it('lässt sich umkehren', () => {
    for (const speed of [0.1, 0.5, 1, 10, 100]) {
      expect(speedFromSlider(sliderFromSpeed(speed))).toBeCloseTo(speed, 9);
    }
  });

  it('begrenzt Werte außerhalb des Bereichs', () => {
    expect(speedFromSlider(2)).toBeCloseTo(MAX_SPEED, 9);
    expect(sliderFromSpeed(0)).toBe(0);
  });
});
