import { describe, expect, it } from 'vitest';
import { ARMS, LY_PER_KPC, R0_KPC } from '../data/milkyWay';
import {
  armDensity,
  armDrawRange,
  armRadius,
  GALACTIC_CENTER_LY,
  GALAXY_VIEW,
  galacticToEcliptic,
  generateGalaxy,
} from './galaxy';

const arm = (id: string) => {
  const a = ARMS.find((x) => x.id === id);
  if (!a) throw new Error(id);
  return a;
};

describe('Galaktische Koordinaten', () => {
  it('das Zentrum liegt in Richtung Sagittarius A*', () => {
    // Galaktisch (1, 0, 0) → äquatorial: RA 266,40°, Dek −28,94°; hier über die Ekliptik
    const e = galacticToEcliptic({ x: 1, y: 0, z: 0 });
    const lon = ((Math.atan2(e.y, e.x) * 180) / Math.PI + 360) % 360;
    const lat = (Math.asin(e.z) * 180) / Math.PI;
    // Ekliptikale Koordinaten von l = 0°, b = 0°: Länge 266,84°, Breite −5,54°
    expect(lon).toBeCloseTo(266.84, 1);
    expect(lat).toBeCloseTo(-5.54, 1);
  });

  it('der galaktische Nordpol liegt bei RA 192,86°, Dek +27,13°', () => {
    const e = galacticToEcliptic({ x: 0, y: 0, z: 1 });
    // Zurück nach äquatorial
    const eps = (23.4392794 * Math.PI) / 180;
    const y = Math.cos(eps) * e.y - Math.sin(eps) * e.z;
    const z = Math.sin(eps) * e.y + Math.cos(eps) * e.z;
    expect(((Math.atan2(y, e.x) * 180) / Math.PI + 360) % 360).toBeCloseTo(192.86, 1);
    expect((Math.asin(z) * 180) / Math.PI).toBeCloseTo(27.13, 1);
  });
});

describe('Spiralarme (Reid u. a. 2019)', () => {
  it('treffen am Knick ihren Radius', () => {
    for (const a of ARMS) expect(armRadius(a, a.betaKink)).toBeCloseTo(a.rKink, 6);
  });

  it('liegen in Richtung Sonne (β = 0) dort, wo man sie kennt', () => {
    // Sagittarius gut 1 kpc innen, Perseus knapp 2 kpc außen, der Orion-Arm bei der Sonne
    expect(R0_KPC - armRadius(arm('sagittarius'), 0)).toBeCloseTo(1.3, 0);
    expect(armRadius(arm('perseus'), 0) - R0_KPC).toBeCloseTo(1.9, 0);
    expect(Math.abs(armRadius(arm('local'), 0) - R0_KPC)).toBeLessThan(0.5);
  });

  it('sind stetig, auch an den Enden des vermessenen Bereichs', () => {
    for (const a of ARMS) {
      const [from, to] = armDrawRange(a);
      for (let b = from; b < to; b += 0.5) {
        const step = Math.abs(armRadius(a, b + 0.5) / armRadius(a, b) - 1);
        expect(step, `${a.id} bei ${b}`).toBeLessThan(0.02);
      }
    }
  });
});

describe('Ort und Blick', () => {
  it('das Zentrum liegt 26.700 Lichtjahre entfernt', () => {
    const d = Math.hypot(GALACTIC_CENTER_LY.x, GALACTIC_CENTER_LY.y, GALACTIC_CENTER_LY.z);
    expect(d).toBeCloseTo(R0_KPC * LY_PER_KPC, 3);
    expect(Math.round(d / 100) * 100).toBe(26_700);
  });

  it('die Übersicht blickt von Norden und von der Seite der Sonne', () => {
    expect(Math.hypot(GALAXY_VIEW.x, GALAXY_VIEW.y, GALAXY_VIEW.z)).toBeCloseTo(1, 9);
    const north = galacticToEcliptic({ x: 0, y: 0, z: 1 });
    const toCenter = galacticToEcliptic({ x: 1, y: 0, z: 0 });
    const dot = (a: typeof north, b: typeof north) => a.x * b.x + a.y * b.y + a.z * b.z;
    expect(dot(GALAXY_VIEW, north)).toBeGreaterThan(0.8);
    expect(dot(GALAXY_VIEW, toCenter)).toBeLessThan(0);
  });
});

describe('Ergänzte Arme', () => {
  it('sind im vermessenen Bereich voll besetzt und dünnen dahinter aus', () => {
    const perseus = ARMS.find((a) => a.id === 'perseus');
    if (!perseus) throw new Error('perseus');
    expect(armDensity(perseus, 0)).toBe(1);
    expect(armDensity(perseus, 160)).toBeLessThan(0.5);
    expect(armDensity(perseus, -70)).toBeLessThan(armDensity(perseus, -40));
  });

  it('laufen höchstens 70° nach innen und 100° nach außen weiter', () => {
    for (const a of ARMS) {
      const [from, to] = armDrawRange(a);
      expect(a.betaRange[0] - from).toBeLessThanOrEqual(100);
      expect(to - a.betaRange[1]).toBeLessThanOrEqual(70);
    }
  });
});

describe('Punktwolke', () => {
  it('ist reproduzierbar und bleibt in der Scheibe', () => {
    const a = generateGalaxy(2000);
    const b = generateGalaxy(2000);
    expect(Array.from(a.positions.slice(0, 30))).toEqual(Array.from(b.positions.slice(0, 30)));
    for (let i = 0; i < 2000; i++) {
      const gx = (a.positions[i * 3 + 1] ?? 0) - 0;
      const toCenter = Math.hypot(R0_KPC - (a.positions[i * 3] ?? 0), gx);
      expect(toCenter).toBeLessThan(20);
      expect(Math.abs(a.positions[i * 3 + 2] ?? 0)).toBeLessThan(5);
    }
  });
});
