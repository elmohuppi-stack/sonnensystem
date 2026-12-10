import { describe, expect, it } from 'vitest';
import {
  advanceUt,
  atLimit,
  clampUt,
  DAYS_PER_YEAR,
  MAX_FRAME_MS,
  MAX_RATE,
  MAX_UT,
  MIN_UT,
  msFromUt,
  REAL_TIME,
  rateFromSlider,
  sliderFromRate,
  utFromMs,
} from './clock';

describe('Datum', () => {
  it('zählt Tage seit J2000 (1. Januar 2000, 12:00 UT)', () => {
    expect(utFromMs(Date.UTC(2000, 0, 1, 12))).toBe(0);
    expect(utFromMs(Date.UTC(2000, 0, 2, 12))).toBe(1);
    expect(utFromMs(Date.UTC(1999, 11, 31, 12))).toBe(-1);
    expect(new Date(msFromUt(utFromMs(Date.UTC(2025, 0, 16)))).toISOString()).toBe(
      '2025-01-16T00:00:00.000Z',
    );
  });

  it('bleibt im Zeitraum 1600 bis 2400', () => {
    expect(new Date(msFromUt(MIN_UT)).getUTCFullYear()).toBe(1600);
    expect(new Date(msFromUt(MAX_UT)).getUTCFullYear()).toBe(2400);
    expect(clampUt(MAX_UT + 100)).toBe(MAX_UT);
    expect(clampUt(MIN_UT - 100)).toBe(MIN_UT);
  });
});

describe('advanceUt', () => {
  it('rechnet mit dem Zeitfaktor in Tagen pro Sekunde', () => {
    expect(advanceUt(0, 1000 / 60, 60)).toBeCloseTo(1);
    expect(advanceUt(0, 50, DAYS_PER_YEAR)).toBeCloseTo(DAYS_PER_YEAR / 20);
  });

  it('läuft mit negativem Faktor rückwärts', () => {
    expect(advanceUt(10, 100, -10)).toBeCloseTo(9);
  });

  it('ist auf 60 Hz und 120 Hz nach einer Sekunde gleich weit', () => {
    let at60 = 0;
    for (let i = 0; i < 60; i++) at60 = advanceUt(at60, 1000 / 60, 30);
    let at120 = 0;
    for (let i = 0; i < 120; i++) at120 = advanceUt(at120, 1000 / 120, 30);
    expect(at60).toBeCloseTo(at120, 9);
  });

  it('begrenzt lange Pausen zwischen zwei Frames', () => {
    expect(advanceUt(0, 5000, 1)).toBeCloseTo(MAX_FRAME_MS / 1000);
    expect(advanceUt(0, -20, 1)).toBe(0);
  });

  it('hält am Rand des Zeitraums an', () => {
    expect(advanceUt(MAX_UT - 0.01, 100, 365)).toBe(MAX_UT);
    expect(atLimit(MAX_UT, 1)).toBe(true);
    expect(atLimit(MAX_UT, -1)).toBe(false);
    expect(atLimit(MIN_UT, -1)).toBe(true);
    expect(atLimit(0, 1)).toBe(false);
  });
});

describe('Zeitregler', () => {
  it('reicht von Echtzeit bis zehn Jahre pro Sekunde', () => {
    expect(rateFromSlider(0)).toBeCloseTo(REAL_TIME, 12);
    expect(rateFromSlider(1)).toBeCloseTo(MAX_RATE);
    expect(rateFromSlider(-1)).toBeCloseTo(REAL_TIME, 12);
  });

  it('ist logarithmisch und umkehrbar', () => {
    const middle = rateFromSlider(0.5);
    expect(middle / REAL_TIME).toBeCloseTo(MAX_RATE / middle, 6);
    for (const rate of [REAL_TIME, 1, 30, DAYS_PER_YEAR]) {
      expect(rateFromSlider(sliderFromRate(rate)) / rate).toBeCloseTo(1, 9);
    }
  });
});
