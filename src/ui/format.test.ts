import { describe, expect, it } from 'vitest';
import { DAYS_PER_MONTH, DAYS_PER_YEAR, MAX_RATE, REAL_TIME } from '../sim/clock';
import {
  formatAu,
  formatKm,
  formatLightTime,
  formatMioKm,
  formatOrbitalPeriod,
  formatRate,
  formatRelative,
  formatRotationPeriod,
  formatSpeed,
  formatTemperature,
  formatTime,
  toDateInputValue,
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

  it('Abstand in AE, Lichtlaufzeit und Geschwindigkeit der Sonden', () => {
    expect(formatAu(172.64)).toBe('172,6 AE');
    expect(formatAu(120)).toBe('120,0 AE');
    expect(formatLightTime(1)).toBe('8 Min.');
    expect(formatLightTime(172.6)).toBe('23 Std. 55 Min.');
    expect(formatSpeed(16.93)).toBe('16,9 km/s');
  });

  it('Umlaufzeit in Stunden, Tagen oder Jahren', () => {
    expect(formatOrbitalPeriod(0.31891)).toBe('7,7 Std.');
    expect(formatOrbitalPeriod(1.769138)).toBe('42,5 Std.');
    expect(formatOrbitalPeriod(27.322)).toBe('27,3 Tage');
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

  it('Zeitfaktor in der passenden Einheit, Einzahl und Mehrzahl', () => {
    expect(formatRate(REAL_TIME)).toBe('Echtzeit');
    expect(formatRate(2 * REAL_TIME)).toBe('2 Sek./s');
    expect(formatRate(1 / 24)).toBe('1 Std./s');
    expect(formatRate(1)).toBe('1 Tag/s');
    expect(formatRate(2.5)).toBe('2,5 Tage/s');
    expect(formatRate(7)).toBe('1 Woche/s');
    expect(formatRate(DAYS_PER_MONTH)).toBe('1 Monat/s');
    expect(formatRate(30.4)).toBe('1 Monat/s');
    expect(formatRate(DAYS_PER_YEAR)).toBe('1 Jahr/s');
    expect(formatRate(MAX_RATE)).toBe('10 Jahre/s');
  });

  it('Abstand zu heute', () => {
    expect(formatRelative(0)).toBe('jetzt');
    expect(formatRelative(0.25)).toBe('in 6 Stunden');
    expect(formatRelative(1)).toBe('morgen');
    expect(formatRelative(-3)).toBe('vor 3 Tagen');
    expect(formatRelative(2 * DAYS_PER_MONTH)).toBe('in 2 Monaten');
    expect(formatRelative(-1.5 * DAYS_PER_YEAR)).toBe('vor 1,5 Jahren');
    expect(formatRelative(74.4 * DAYS_PER_YEAR)).toBe('in 74 Jahren');
  });

  it('Datum für das Datumsfeld und Uhrzeit, in Ortszeit', () => {
    const date = new Date(2025, 0, 6, 9, 5);
    expect(toDateInputValue(date)).toBe('2025-01-06');
    expect(formatTime(date)).toBe('09:05 Uhr');
  });
});
