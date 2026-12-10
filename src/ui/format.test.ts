import { describe, expect, it } from 'vitest';
import {
  formatKm,
  formatMioKm,
  formatOrbitalPeriod,
  formatRotationPeriod,
  formatSpeed,
  formatTemperature,
} from './format';

describe('Formatierung', () => {
  it('Durchmesser mit Tausenderpunkt, auch vierstellig', () => {
    expect(formatKm(4879)).toBe('4.879 km');
    expect(formatKm(142984)).toBe('142.984 km');
  });

  it('Entfernung in Mio. km', () => {
    expect(formatMioKm(57.9)).toBe('57,9 Mio. km');
    expect(formatMioKm(1432.0)).toBe('1.432 Mio. km');
  });

  it('Umlaufzeit in Tagen oder Jahren', () => {
    expect(formatOrbitalPeriod(88.0)).toBe('88 Tage');
    expect(formatOrbitalPeriod(224.7)).toBe('224,7 Tage');
    expect(formatOrbitalPeriod(4331)).toBe('11,86 Jahre');
    expect(formatOrbitalPeriod(59800)).toBe('163,72 Jahre');
  });

  it('Eigendrehung in Stunden oder Tagen, rückläufig markiert', () => {
    expect(formatRotationPeriod(23.9)).toBe('23,9 Std.');
    expect(formatRotationPeriod(1407.6)).toBe('58,7 Tage');
    expect(formatRotationPeriod(-5832.5)).toBe('243 Tage, rückläufig');
    expect(formatRotationPeriod(-17.2)).toBe('17,2 Std., rückläufig');
  });

  it('Temperatur mit echtem Minuszeichen', () => {
    expect(formatTemperature(15)).toBe('15 °C');
    expect(formatTemperature(-65)).toBe('−65 °C');
  });

  it('Geschwindigkeit', () => {
    expect(formatSpeed(0.5)).toBe('0,5×');
    expect(formatSpeed(1)).toBe('1×');
    expect(formatSpeed(100)).toBe('100×');
  });
});
