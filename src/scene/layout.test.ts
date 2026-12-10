import { describe, expect, it } from 'vitest';
import { AU_KM, type Planet, planets } from '../data/bodies';
import { moons, moonsOf } from '../data/moons';
import { smallBodies } from '../data/smallBodies';
import { utFromMs } from '../sim/clock';
import { eclipticToScene, helioEcliptic, sampleOrbit } from '../sim/ephemeris';
import {
  easeInOutCubic,
  fitDistance,
  focalOffsetY,
  focusDistance,
  overviewDistance,
} from './camera';
import { ionTailScene } from './cometView';
import {
  findBody,
  meanDistanceAu,
  moonDistance,
  moonExtent,
  moonRadius,
  planetExtent,
  planetRadius,
  SCALE_SECONDS_PER_LEVEL,
  SCENE_SCALE,
  SCENE_UNITS_PER_AU,
  scaleLevelAt,
  sceneDistance,
  scenePosition,
  schoenDistance,
  sunRadius,
  systemRadius,
  tailBoost,
} from './layout';

const byId = (id: string): Planet => {
  const planet = planets.find((p) => p.id === id);
  if (!planet) throw new Error(`Planet ${id} fehlt`);
  return planet;
};
const earth = byId('earth');
const saturn = byId('saturn');

/** Kleinster und größter Sonnenabstand in AE über einen Umlauf um das Jahr 2000. */
const distanceRange = new Map(
  planets.map((p) => {
    const s = sampleOrbit(p.id, p.orbitalPeriodDays, 0, 720);
    let min = Number.POSITIVE_INFINITY;
    let max = 0;
    for (let i = 0; i < s.length; i += 3) {
      const r = Math.hypot(s[i] ?? 0, s[i + 1] ?? 0, s[i + 2] ?? 0);
      min = Math.min(min, r);
      max = Math.max(max, r);
    }
    return [p.id, { min, max }];
  }),
);

describe('Abstände', () => {
  it('„Schön“ trifft die Bahnradien der Darstellungsdaten', () => {
    for (const p of planets) {
      expect(schoenDistance(meanDistanceAu(p)), p.id).toBeCloseTo(
        p.display.orbitRadius * SCENE_SCALE,
        9,
      );
    }
    expect(schoenDistance(0)).toBe(0);
  });

  it('wächst mit der Entfernung, auch jenseits von Pluto', () => {
    let last = -1;
    for (let au = 0; au < 60; au += 0.25) {
      expect(schoenDistance(au)).toBeGreaterThan(last);
      last = schoenDistance(au);
    }
  });

  it('echte Abstände: 1 AE = 10 Szeneneinheiten, auch bei echten Größen', () => {
    expect(sceneDistance(1, 1)).toBe(SCENE_UNITS_PER_AU);
    expect(sceneDistance(2, 30)).toBe(30 * SCENE_UNITS_PER_AU);
    expect(sceneDistance(0.5, 1)).toBeCloseTo((schoenDistance(1) + 10) / 2, 12);
  });

  it('behält die Richtung und rechnet in Szenenachsen um', () => {
    const p = scenePosition(0, { x: 0.6, y: 0.8, z: 0 });
    expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(schoenDistance(1), 12);
    expect(p.x / p.z).toBeCloseTo(0.6 / -0.8, 12);
    expect(p.y).toBeCloseTo(0, 12);
    expect(scenePosition(1, { x: 0, y: 0, z: 0 })).toEqual({ x: 0, y: 0, z: -0 });
  });
});

describe('Größen', () => {
  it('Saturn ist mit Ring größer als ohne', () => {
    expect(planetExtent(saturn, 0)).toBeCloseTo(planetRadius(saturn, 0) * 2.269, 9);
    expect(planetExtent(earth, 0)).toBe(planetRadius(earth, 0));
  });

  it('echte Größen sind maßstabsgetreu zu den Abständen', () => {
    const earthKm = (planetRadius(earth, 2) / SCENE_UNITS_PER_AU) * AU_KM;
    expect(earthKm).toBeCloseTo(6378, 0);
    expect((sunRadius(2) / SCENE_UNITS_PER_AU) * AU_KM).toBeCloseTo(695_700, -1);
  });

  it('schrumpfen stetig von Stufe 0 bis 2', () => {
    let last = Number.POSITIVE_INFINITY;
    for (let level = 0; level <= 2; level += 0.05) {
      const r = planetRadius(earth, level);
      expect(r).toBeLessThan(last);
      last = r;
    }
  });

  // Prüft die echten, elliptischen Bahnen: Merkur im Perihel gegen die Sonne, Jupiter
  // im Aphel gegen Saturn mit Ring im Perihel usw. Pluto kreuzt Neptuns Bahn wirklich,
  // läuft aber weit über oder unter ihr vorbei; das Paar ist ausgenommen.
  for (const [level, name] of [
    [0, 'Schön'],
    [1, 'Echte Abstände'],
  ] as const) {
    it(`${name}: Nachbarn und Sonne berühren sich nie`, () => {
      const band = (p: Planet) => {
        const range = distanceRange.get(p.id) ?? { min: 0, max: 0 };
        const extent = planetExtent(p, level);
        return {
          inner: sceneDistance(level, range.min) - extent,
          outer: sceneDistance(level, range.max) + extent,
        };
      };
      const mercury = band(byId('mercury'));
      expect(mercury.inner).toBeGreaterThan(sunRadius(level));
      for (let i = 1; i < planets.length; i++) {
        const inner = planets[i - 1];
        const outer = planets[i];
        if (!inner || !outer || outer.id === 'pluto') continue;
        expect(band(outer).inner, `${inner.id}–${outer.id}`).toBeGreaterThan(band(inner).outer);
      }
    });
  }

  it('Übersicht reicht bis Neptun', () => {
    const neptune = byId('neptune');
    const reach = sceneDistance(0, distanceRange.get('neptune')?.max ?? 0);
    expect(systemRadius(0)).toBeGreaterThan(reach + planetExtent(neptune, 0));
    expect(systemRadius(1)).toBeGreaterThan(300);
  });
});

describe('Monde', () => {
  const levels = Array.from({ length: 41 }, (_, i) => i * 0.05);

  it('jeder Mond gehört zu einem Planeten und ist auffindbar', () => {
    for (const moon of moons) {
      expect(findBody(moon.parentId)?.kind, moon.id).not.toBe('moon');
      expect(findBody(moon.id)).toBe(moon);
    }
  });

  it('bei echten Größen echter Abstand und echte Größe', () => {
    const moon = moons.find((m) => m.id === 'moon');
    if (!moon) throw new Error('Mond fehlt');
    expect(moonDistance(moon, 2)).toBeCloseTo((384_400 / AU_KM) * SCENE_UNITS_PER_AU, 9);
    expect(moonRadius(moon, 2) / planetRadius(earth, 2)).toBeCloseTo(1737.4 / 6378, 2);
  });

  for (const planet of [...planets, ...smallBodies]) {
    const own = moonsOf(planet.id).sort((a, b) => a.semiMajorAxisKm - b.semiMajorAxisKm);
    if (own.length === 0) continue;
    it(`${planet.name}: Monde berühren weder Planet, Ring noch einander, auf jeder Stufe`, () => {
      for (const level of levels) {
        let inner = planetExtent(planet, level);
        for (const moon of own) {
          const d = moonDistance(moon, level);
          const r = moonExtent(moon, level);
          const e = moon.eccentricity;
          expect(d * (1 - e) - r, `${moon.id} Stufe ${level}`).toBeGreaterThan(inner);
          inner = d * (1 + e) + r;
        }
      }
    });
  }
});

describe('Maßstabswechsel', () => {
  it('läuft weich von einer Stufe zur nächsten', () => {
    const t = { from: 0, to: 2, startedAt: 1000 };
    expect(scaleLevelAt(t, 1000)).toBe(0);
    expect(scaleLevelAt(t, 1000 + SCALE_SECONDS_PER_LEVEL * 1000)).toBeCloseTo(1, 12);
    expect(scaleLevelAt(t, 1000 + 2 * SCALE_SECONDS_PER_LEVEL * 1000)).toBe(2);
    expect(scaleLevelAt(t, 99_999)).toBe(2);
    expect(scaleLevelAt({ from: 1, to: 1, startedAt: 0 }, 5)).toBe(1);
  });
});

describe('Kamera', () => {
  it('passt die Kugel ins Bild, im Quer- und im Hochformat', () => {
    // Querformat: die Höhe begrenzt, Kugel füllt den vertikalen Winkel genau aus
    const d = fitDistance(10, 45, 16 / 9);
    expect(Math.asin(10 / d) * 2).toBeCloseTo((45 * Math.PI) / 180, 9);
    // Hochformat braucht mehr Abstand
    expect(fitDistance(10, 45, 9 / 16)).toBeGreaterThan(d);
    expect(overviewDistance(10, 45, 1)).toBeCloseTo(fitDistance(10, 45, 1) * 0.9, 12);
  });

  it('fliegt nah, aber nicht in den Planeten, im Hochformat etwas weiter weg', () => {
    expect(focusDistance(0.4, 45, 16 / 9)).toBeGreaterThan(0.4 * 2);
    expect(focusDistance(3, 45, 9 / 16)).toBeGreaterThan(focusDistance(3, 45, 16 / 9));
    // Auch bei echten Größen, wo die Erde nur 0,0004 Einheiten misst
    const tiny = planetExtent(earth, 2);
    expect(focusDistance(tiny, 45, 1)).toBeGreaterThan(tiny * 2);
    expect(focusDistance(tiny, 45, 1)).toBeLessThan(tiny * 10);
  });

  it('verschiebt nur, wenn das Infofeld unten liegt', () => {
    expect(focalOffsetY(10, false)).toBe(0);
    expect(focalOffsetY(10, true)).toBeGreaterThan(0);
  });

  it('Anflug beginnt und endet sanft und genau', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5, 12);
    expect(easeInOutCubic(2)).toBe(1);
    expect(easeInOutCubic(0.1)).toBeLessThan(0.1);
  });
});

describe('Kometenschweif in der Szene', () => {
  it('bei „Schön“ dreimal, bei „Echte Größen“ einfach so lang', () => {
    expect(tailBoost(0)).toBeCloseTo(3);
    expect(tailBoost(2)).toBe(1);
  });

  it('Halley hat 2061 einen Schweif von der Sonne weg, 2026 keinen', () => {
    expect(ionTailScene('halley', utFromMs(Date.UTC(2026, 11, 10)), 0)).toBeUndefined();
    const ut = utFromMs(Date.UTC(2061, 6, 28));
    for (const level of [0, 1, 2]) {
      const tail = ionTailScene('halley', ut, level);
      expect(tail, `Stufe ${level}`).toBeDefined();
      const sun = eclipticToScene(helioEcliptic('halley', ut));
      const r = Math.hypot(sun.x, sun.y, sun.z);
      const cos =
        ((tail?.dir.x ?? 0) * sun.x + (tail?.dir.y ?? 0) * sun.y + (tail?.dir.z ?? 0) * sun.z) / r;
      expect(cos).toBeGreaterThan(0.99);
    }
    // Bei echten Größen 0,2 AE = 2 Einheiten
    expect(ionTailScene('halley', ut, 2)?.length).toBeCloseTo(2, 1);
  });
});
