import { describe, expect, it } from 'vitest';
import { DAYS_PER_MONTH, REAL_TIME } from './clock';
import {
  degToRad,
  displaySpin,
  MAX_TRUE_SPIN_REV_PER_SECOND,
  revolutionsPerSecond,
  TWO_PI,
} from './rotation';

describe('revolutionsPerSecond', () => {
  it('Erde: bei einem Tag pro Sekunde eine Umdrehung pro Sekunde', () => {
    expect(revolutionsPerSecond(24, 1)).toBeCloseTo(1, 12);
  });

  it('hängt nicht vom Vorzeichen ab', () => {
    expect(revolutionsPerSecond(-17.2, -2)).toBe(revolutionsPerSecond(17.2, 2));
  });
});

describe('displaySpin', () => {
  it('zeigt bei langsamer Zeit den echten Winkel', () => {
    const slow = revolutionsPerSecond(23.9, REAL_TIME);
    expect(displaySpin(1, 2.5, slow, 1, 0.016)).toBe(2.5);
  });

  it('dreht bei schneller Zeit gedeckelt in die richtige Richtung weiter', () => {
    const fast = revolutionsPerSecond(23.9, DAYS_PER_MONTH);
    expect(fast).toBeGreaterThan(MAX_TRUE_SPIN_REV_PER_SECOND);
    const step = MAX_TRUE_SPIN_REV_PER_SECOND * TWO_PI * 0.1;
    expect(displaySpin(1, 2.5, fast, 1, 0.1)).toBeCloseTo(1 + step, 12);
    expect(displaySpin(1, 2.5, fast, -1, 0.1)).toBeCloseTo(1 - step, 12);
  });

  it('bleibt bei Pause stehen', () => {
    expect(displaySpin(1, 2.5, 10, 1, 0)).toBe(1);
  });

  it('mit „Echte Drehung“ immer der echte Winkel, auch bei schnellem Zeitraffer', () => {
    expect(displaySpin(1, 2.5, 30, 1, 0.016, true)).toBe(2.5);
    expect(displaySpin(1, 2.5, 30, 1, 0, true)).toBe(2.5);
  });

  it('geht stetig vom echten in den gedeckelten Winkel über', () => {
    const limit = MAX_TRUE_SPIN_REV_PER_SECOND;
    expect(displaySpin(0, 0.5, limit, 1, 0.1)).toBe(0.5);
    expect(displaySpin(0.5, 0.9, limit * 1.001, 1, 0)).toBe(0.5);
  });
});

describe('degToRad', () => {
  it('rechnet um', () => {
    expect(degToRad(180)).toBeCloseTo(Math.PI, 12);
  });
});
