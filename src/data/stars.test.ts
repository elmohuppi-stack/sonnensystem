import { describe, expect, it } from 'vitest';
import { starRgb, temperatureFromBv } from '../sim/starColor';
import { NEAR_STARS, NEAR_STARS_MAX_LY } from './nearStars';
import { namedStars } from './stars';

const byId = new Map(namedStars.map((s) => [s.id, s]));
const distance = (id: string) => byId.get(id)?.distanceLy ?? Number.NaN;

/** Ekliptikale Länge und Breite in Grad. */
function lonLat(id: string): [number, number] {
  const s = byId.get(id);
  if (!s) return [Number.NaN, Number.NaN];
  const { x, y, z } = s.ly;
  const lon = (Math.atan2(y, x) * 180) / Math.PI;
  return [(lon + 360) % 360, (Math.asin(z / s.distanceLy) * 180) / Math.PI];
}

describe('Nachbarsterne', () => {
  it('reichen bis 50 Lichtjahre und sind nach Entfernung sortiert', () => {
    expect(NEAR_STARS.length).toBeGreaterThan(900);
    let last = 0;
    for (const [x, y, z] of NEAR_STARS) {
      const d = Math.hypot(x, y, z);
      expect(d).toBeLessThanOrEqual(NEAR_STARS_MAX_LY + 0.01);
      // Sortiert nach der Entfernungsspalte des Katalogs; die Koordinaten sind gerundet
      expect(d).toBeGreaterThanOrEqual(last - 0.01);
      last = d;
    }
  });

  it('stehen in der richtigen Entfernung', () => {
    expect(namedStars[0]?.id).toBe('proxima');
    expect(distance('proxima')).toBeCloseTo(4.24, 1);
    expect(distance('alpha-cen-a')).toBeCloseTo(4.37, 0);
    expect(distance('sirius')).toBeCloseTo(8.6, 1);
    expect(distance('61-cygni')).toBeCloseTo(11.4, 1);
    expect(distance('vega')).toBeCloseTo(25, 0);
    expect(distance('capella')).toBeCloseTo(42.9, 0);
  });

  it('stehen in der richtigen Richtung (Ekliptik J2000)', () => {
    // Sirius: Länge 104,1°, Breite −39,6°; Wega: 285,3°, +61,7° (nach SIMBAD umgerechnet)
    const [siriusLon, siriusLat] = lonLat('sirius');
    expect(siriusLon).toBeCloseTo(104.1, 0);
    expect(siriusLat).toBeCloseTo(-39.6, 0);
    const [vegaLon, vegaLat] = lonLat('vega');
    expect(vegaLon).toBeCloseTo(285.3, 0);
    expect(vegaLat).toBeCloseTo(61.7, 0);
  });

  it('Proxima ist der Partner von Alpha Centauri: 0,2 Lichtjahre daneben', () => {
    const a = byId.get('alpha-cen-a')?.ly;
    const p = byId.get('proxima')?.ly;
    if (!a || !p) throw new Error('fehlt');
    expect(Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z)).toBeCloseTo(0.2, 1);
  });
});

describe('Sternfarbe', () => {
  it('folgt der Temperatur', () => {
    // Sonne B-V 0,65 → rund 5.800 K
    expect(temperatureFromBv(0.65)).toBeGreaterThan(5600);
    expect(temperatureFromBv(0.65)).toBeLessThan(6000);
    const [sr, , sb] = starRgb(0); // Sirius: bläulich weiß
    expect(sb).toBeGreaterThanOrEqual(sr - 0.05);
    const [pr, pg, pb] = starRgb(1.8); // Roter Zwerg: orange
    expect(pr).toBe(1);
    expect(pb).toBeLessThan(pg);
  });
});
