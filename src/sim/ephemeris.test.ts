import { describe, expect, it } from 'vitest';
import { smallBodyById } from '../data/smallBodies';
import { utFromMs } from './clock';
import {
  eclipticToScene,
  helioEcliptic,
  moonOffsetEcliptic,
  moonOrientation,
  orientation,
  sampleOrbit,
  spinDirection,
  type Vec3,
} from './ephemeris';
import horizons from './fixtures/horizons.json';
import horizonsHalley from './fixtures/horizons-halley.json';
import horizonsMoons from './fixtures/horizons-moons.json';
import horizonsMoons3d from './fixtures/horizons-moons-3d.json';
import horizonsSmall from './fixtures/horizons-small.json';
import { orbitNormal } from './kepler';

const JD_J2000 = 2451545.0;
const length = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const angleDeg = (a: Vec3, b: Vec3) =>
  (Math.acos(Math.min(1, Math.max(-1, dot(a, b) / (length(a) * length(b))))) * 180) / Math.PI;
const UP: Vec3 = { x: 0, y: 1, z: 0 };

describe('Positionen gegen JPL Horizons', () => {
  // Ziel aus dem Plan: 1 %. Tatsächlich liegt die Abweichung unter 0,01 %; der Test
  // prüft 0,1 %, damit eine Verschlechterung früh auffällt.
  const vectors = horizons.vectors as Record<
    string,
    { jd: number; x: number; y: number; z: number }[]
  >;
  for (const [id, rows] of Object.entries(vectors)) {
    it(`${id}: 1900 bis 2100 auf 0,1 % genau`, () => {
      expect(rows.length).toBe(6);
      for (const row of rows) {
        const p = helioEcliptic(id, row.jd - JD_J2000);
        const error = Math.hypot(p.x - row.x, p.y - row.y, p.z - row.z) / length(row);
        expect(error, `${id} JD ${row.jd}`).toBeLessThan(0.001);
      }
    });
  }
});

describe('Referenzwerte', () => {
  it('Erde: Perihel Anfang Januar 2026 bei rund 0,983 AE', () => {
    let best = { ut: 0, r: Number.POSITIVE_INFINITY };
    const start = utFromMs(Date.UTC(2025, 11, 20));
    for (let h = 0; h < 30 * 24; h++) {
      const ut = start + h / 24;
      const r = length(helioEcliptic('earth', ut));
      if (r < best.r) best = { ut, r };
    }
    expect(best.r).toBeCloseTo(0.9833, 3);
    const date = new Date(Date.UTC(2000, 0, 1, 12) + best.ut * 86_400_000);
    expect(date.getUTCMonth()).toBe(0);
    expect(date.getUTCDate()).toBeGreaterThanOrEqual(2);
    expect(date.getUTCDate()).toBeLessThanOrEqual(4);
  });

  it('Mars-Opposition am 16. Januar 2025: Erde und Mars auf gleicher Länge', () => {
    const longitudeGap = (ms: number) => {
      const ut = utFromMs(ms);
      const e = helioEcliptic('earth', ut);
      const m = helioEcliptic('mars', ut);
      const gap = Math.abs(Math.atan2(e.y, e.x) - Math.atan2(m.y, m.x)) * (180 / Math.PI);
      return Math.min(gap, 360 - gap);
    };
    expect(longitudeGap(Date.UTC(2025, 0, 16, 2))).toBeLessThan(0.3);
    expect(longitudeGap(Date.UTC(2025, 0, 6))).toBeGreaterThan(2);
    expect(longitudeGap(Date.UTC(2025, 0, 26))).toBeGreaterThan(2);
  });
});

describe('Szenenachsen', () => {
  it('ekliptischer Norden ist +y, die Bahnen laufen gegen den Uhrzeigersinn', () => {
    expect(eclipticToScene({ x: 0, y: 0, z: 1 })).toEqual({ x: 0, y: 1, z: -0 });
    // Ekliptische Länge 90° liegt in der Szene bei −z: von oben (+y) gesehen links herum
    expect(eclipticToScene({ x: 0, y: 1, z: 0 })).toEqual({ x: 0, y: 0, z: -1 });
  });

  it('tastet einen Umlauf um das Datum ab', () => {
    const samples = sampleOrbit('mars', 687, 9000, 100);
    expect(samples.length).toBe(300);
    const first = helioEcliptic('mars', 9000 - 687 / 2);
    expect(samples[0]).toBeCloseTo(first.x, 12);
    expect(samples[2]).toBeCloseTo(first.z, 12);
  });
});

describe('Ausrichtung', () => {
  const at = (iso: string) => utFromMs(Date.parse(iso));

  it('liefert ein rechtshändiges Achsenkreuz', () => {
    const o = orientation('saturn', at('2026-06-01T00:00:00Z'));
    for (const axis of [o.xAxis, o.yAxis, o.zAxis]) expect(length(axis)).toBeCloseTo(1, 9);
    expect(dot(o.xAxis, o.yAxis)).toBeCloseTo(0, 9);
    expect(dot(o.yAxis, o.zAxis)).toBeCloseTo(0, 9);
    const cross = {
      x: o.xAxis.y * o.yAxis.z - o.xAxis.z * o.yAxis.y,
      y: o.xAxis.z * o.yAxis.x - o.xAxis.x * o.yAxis.z,
      z: o.xAxis.x * o.yAxis.y - o.xAxis.y * o.yAxis.x,
    };
    expect(dot(cross, o.zAxis)).toBeCloseTo(1, 9);
  });

  it('neigt die Achsen wie in echt gegen die Ekliptik', () => {
    const ut = at('2026-01-01T00:00:00Z');
    // Achsneigung zählt nach der Rechte-Hand-Regel: Um diesen Pol dreht sich der Körper
    // links herum. Bei Venus und Uranus ist das der IAU-Südpol.
    const tilt = (id: string) => {
      const { yAxis } = orientation(id, ut);
      const d = spinDirection(id);
      return angleDeg({ x: yAxis.x * d, y: yAxis.y * d, z: yAxis.z * d }, UP);
    };
    expect(tilt('earth')).toBeCloseTo(23.44, 1);
    // Gegen die Ekliptik statt gegen die eigene Bahn, daher etwas Spielraum
    expect(Math.abs(tilt('uranus') - 97.8)).toBeLessThan(1.5);
    expect(Math.abs(tilt('venus') - 177.4)).toBeLessThan(4);
    expect(Math.abs(tilt('pluto') - 119.5)).toBeLessThan(18);
  });

  it('Erde: Ende Juni neigt sich der Nordpol zur Sonne, Ende Dezember weg', () => {
    for (const [iso, sign] of [
      ['2026-06-21T12:00:00Z', 1],
      ['2026-12-21T12:00:00Z', -1],
    ] as const) {
      const ut = at(iso);
      const toSun = eclipticToScene(helioEcliptic('earth', ut));
      toSun.x *= -1;
      toSun.y *= -1;
      toSun.z *= -1;
      const tilt = dot(orientation('earth', ut).yAxis, toSun) / length(toSun);
      expect(tilt * sign).toBeCloseTo(Math.sin((23.44 * Math.PI) / 180), 2);
    }
  });

  it('Erde: Um 12 Uhr UT steht die Sonne ungefähr über Greenwich', () => {
    const ut = at('2026-03-20T12:00:00Z');
    const o = orientation('earth', ut);
    // Nullmeridian am Äquator nach der Drehung um W
    const meridian = {
      x: Math.cos(o.spin) * o.xAxis.x - Math.sin(o.spin) * o.zAxis.x,
      y: Math.cos(o.spin) * o.xAxis.y - Math.sin(o.spin) * o.zAxis.y,
      z: Math.cos(o.spin) * o.xAxis.z - Math.sin(o.spin) * o.zAxis.z,
    };
    const p = eclipticToScene(helioEcliptic('earth', ut));
    const toSun = { x: -p.x, y: -p.y, z: -p.z };
    // Zeitgleichung (rund 7 Minuten im März) und Deklination nahe 0°
    expect(angleDeg(meridian, toSun)).toBeLessThan(5);
  });

  it('kennt die Drehrichtung', () => {
    expect(spinDirection('earth')).toBe(1);
    expect(spinDirection('venus')).toBe(-1);
    expect(spinDirection('uranus')).toBe(-1);
    expect(spinDirection('sun')).toBe(1);
  });
});

describe('Monde gegen JPL Horizons', () => {
  const vectors = horizonsMoons.vectors as Record<
    string,
    { jd: number; x: number; y: number; z: number }[]
  >;
  // Erdmond und Galileische Monde rechnet astronomy-engine selbst.
  for (const id of ['moon', 'io', 'europa', 'ganymede', 'callisto']) {
    it(`${id}: 1950 bis 2050 auf 0,1 % genau`, () => {
      const rows = vectors[id] ?? [];
      expect(rows.length).toBe(4);
      for (const row of rows) {
        const p = moonOffsetEcliptic(id, row.jd - JD_J2000);
        const error = Math.hypot(p.x - row.x, p.y - row.y, p.z - row.z) / length(row);
        expect(error, `${id} JD ${row.jd}`).toBeLessThan(0.001);
      }
    });
  }

  // Die übrigen laufen auf angepassten Kreisbahnen: Richtung auf wenige Grad, Abstand
  // auf die Exzentrizität genau (Titan 2,9 %).
  for (const id of ['phobos', 'deimos', 'titan', 'triton']) {
    it(`${id}: Kreisbahn trifft Horizons`, () => {
      const rows = vectors[id] ?? [];
      expect(rows.length).toBe(4);
      for (const row of rows) {
        const p = moonOffsetEcliptic(id, row.jd - JD_J2000);
        const limit = row.jd < 2440000 ? 15 : 4;
        expect(angleDeg(p, row), `${id} JD ${row.jd}`).toBeLessThan(limit);
        expect(length(p) / length(row)).toBeCloseTo(1, 1);
        expect(Math.abs(length(p) / length(row) - 1)).toBeLessThan(0.035);
      }
    });
  }

  it('Triton läuft rückwärts, die anderen vorwärts', () => {
    const direction = (id: string) => {
      const a = moonOffsetEcliptic(id, 0);
      const b = moonOffsetEcliptic(id, 0.01);
      return Math.sign(a.x * b.y - a.y * b.x);
    };
    expect(direction('triton')).toBe(-1);
    for (const id of [
      'moon',
      'phobos',
      'deimos',
      'io',
      'europa',
      'ganymede',
      'callisto',
      'titan',
    ]) {
      expect(direction(id), id).toBe(1);
    }
  });
});

describe('Gebundene Rotation', () => {
  for (const id of ['moon', 'phobos', 'io', 'titan', 'triton']) {
    it(`${id}: Länge 0° zeigt zum Planeten, Nord nach ekliptisch Nord`, () => {
      for (const ut of [0, 9839.5, 12_345.6]) {
        const o = moonOrientation(id, ut);
        const toParent = eclipticToScene(moonOffsetEcliptic(id, ut));
        toParent.x = -toParent.x;
        toParent.y = -toParent.y;
        toParent.z = -toParent.z;
        expect(angleDeg(o.xAxis, toParent)).toBeLessThan(1);
        expect(dot(o.yAxis, UP)).toBeGreaterThan(0);
        // Rechtshändig: x × y = z
        const { xAxis: x, yAxis: y, zAxis: z } = o;
        expect(x.y * y.z - x.z * y.y).toBeCloseTo(z.x, 9);
        expect(x.z * y.x - x.x * y.z).toBeCloseTo(z.y, 9);
        expect(x.x * y.y - x.y * y.x).toBeCloseTo(z.z, 9);
      }
    });
  }
});

describe('Zwergplaneten und Asteroiden gegen JPL Horizons', () => {
  const vectors = horizonsSmall.vectors as Record<
    string,
    { jd: number; x: number; y: number; z: number }[]
  >;
  // Angepasste Kepler-Bahnen (scripts/fit-small-bodies.py). Ceres und Vesta stört
  // Jupiter; über 800 Jahre bleiben sie trotzdem auf gut 1° genau.
  const limits: Record<string, number> = {
    ceres: 1.5,
    vesta: 1,
    eris: 0.1,
    haumea: 0.3,
    makemake: 0.2,
  };
  for (const [id, limit] of Object.entries(limits)) {
    it(`${id}: 1600 bis 2400 auf ${limit}° genau`, () => {
      const rows = vectors[id] ?? [];
      expect(rows.length).toBe(10);
      for (const row of rows) {
        const p = helioEcliptic(id, row.jd - JD_J2000);
        expect(angleDeg(p, row), `${id} JD ${row.jd}`).toBeLessThan(limit);
        expect(Math.abs(length(p) / length(row) - 1)).toBeLessThan(0.015);
      }
    });
  }

  // Achsneigung gegen die Bahn: Ceres 4°, Vesta 27,5° (aus dem IAU-Pol; oft wird
  // rund 29° genannt). Ohne bekannten Pol steht die Achse senkrecht auf der Bahn.
  for (const [id, tilt] of [
    ['ceres', 4],
    ['vesta', 27.5],
    ['eris', 0],
    ['haumea', 0],
    ['makemake', 0],
  ] as const) {
    it(`${id}: Achse ${tilt}° gegen die Bahn geneigt`, () => {
      const body = smallBodyById.get(id);
      if (!body) throw new Error(id);
      const normal = eclipticToScene(orbitNormal(body.orbit));
      expect(angleDeg(orientation(id, 0).yAxis, normal)).toBeCloseTo(tilt, 0);
      expect(spinDirection(id)).toBe(1);
    });
  }
});

describe('Komet Halley gegen JPL Horizons', () => {
  const rows = horizonsHalley.vectors;

  it('liegt 1600 bis 2400 auf 0,35° und 2 % genau, auch an den Umlaufgrenzen', () => {
    expect(rows.length).toBeGreaterThan(20);
    for (const row of rows) {
      const p = helioEcliptic('halley', row.jd - JD_J2000);
      expect(angleDeg(p, row), `JD ${row.jd}`).toBeLessThan(0.35);
      expect(Math.abs(length(p) / length(row) - 1), `JD ${row.jd}`).toBeLessThan(0.02);
    }
  });

  it('Perihel am 9.2.1986 bei 0,587 AE, Aphel 2023 bei 35 AE', () => {
    const perihelion = utFromMs(Date.UTC(1986, 1, 9));
    expect(length(helioEcliptic('halley', perihelion))).toBeCloseTo(0.587, 2);
    const aphelion = utFromMs(Date.UTC(2023, 11, 9));
    expect(length(helioEcliptic('halley', aphelion))).toBeCloseTo(35.1, 0);
  });

  it('springt nicht an den Umlaufgrenzen', () => {
    const body = smallBodyById.get('halley');
    for (const segment of body?.comet?.segments.slice(0, -1) ?? []) {
      const a = helioEcliptic('halley', segment.until - 0.5);
      const b = helioEcliptic('halley', segment.until + 0.5);
      // Im Aphel läuft Halley rund 0,0005 AE am Tag
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.002);
    }
  });

  it('Bahnlinie hat auch im Perihel dicht liegende Punkte', () => {
    const body = smallBodyById.get('halley');
    if (!body) throw new Error('halley');
    const ut = utFromMs(Date.UTC(1986, 1, 9));
    const points = sampleOrbit('halley', body.orbitalPeriodDays, ut, 512);
    let nearest = Number.POSITIVE_INFINITY;
    let maxStepNearSun = 0;
    for (let i = 0; i < 512; i++) {
      const j = ((i + 1) % 512) * 3;
      const r = Math.hypot(points[i * 3] ?? 0, points[i * 3 + 1] ?? 0, points[i * 3 + 2] ?? 0);
      nearest = Math.min(nearest, r);
      if (r < 1.5) {
        const step = Math.hypot(
          (points[j] ?? 0) - (points[i * 3] ?? 0),
          (points[j + 1] ?? 0) - (points[i * 3 + 1] ?? 0),
          (points[j + 2] ?? 0) - (points[i * 3 + 2] ?? 0),
        );
        maxStepNearSun = Math.max(maxStepNearSun, step);
      }
    }
    expect(nearest).toBeLessThan(0.59);
    expect(maxStepNearSun).toBeLessThan(0.1);
  });
});

describe('Monde aus Phase 3d gegen JPL Horizons', () => {
  // Grenzen von 2000 bis 2050 (bei Dysnomia bis 2029, weiter rechnet Horizons nicht):
  // Mimas pendelt in Resonanz mit Tethys, Mirandas geneigte Bahn präzediert.
  const limits: Record<string, number> = {
    mimas: 4,
    enceladus: 1,
    tethys: 1.5,
    dione: 0.5,
    rhea: 0.5,
    iapetus: 0.5,
    miranda: 5,
    ariel: 0.5,
    umbriel: 0.75,
    titania: 0.5,
    oberon: 0.5,
    charon: 0.1,
    dysnomia: 0.1,
  };
  const vectors = horizonsMoons3d.vectors as Record<
    string,
    { jd: number; x: number; y: number; z: number }[]
  >;
  for (const [id, limit] of Object.entries(limits)) {
    it(`${id}: auf ${limit}° genau, Abstand auf 1 % (Mimas 2,5 %)`, () => {
      const rows = (vectors[id] ?? []).filter((r) => r.jd >= 2451544.5 && r.jd <= 2469807.5);
      expect(rows.length).toBeGreaterThanOrEqual(3);
      for (const row of rows) {
        const p = moonOffsetEcliptic(id, row.jd - JD_J2000);
        expect(angleDeg(p, row), `${id} JD ${row.jd}`).toBeLessThan(limit);
        // Mimas' Ellipse (e = 0,02) dreht sich einmal im Jahr; die feste Ellipse ist ein Kreis
        const distance = id === 'mimas' ? 0.025 : 0.01;
        expect(Math.abs(length(p) / length(row) - 1), `${id} JD ${row.jd}`).toBeLessThan(distance);
      }
    });
  }
});
