import { describe, expect, it } from 'vitest';
import { planets } from '../data/bodies';
import { easeInOutCubic, fitDistance, focalOffsetY, focusDistance } from './camera';
import {
  planetExtent,
  planetPosition,
  planetRadius,
  randomStartAngles,
  SCENE_SCALE,
  SYSTEM_RADIUS,
} from './layout';

const earth = planets.find((p) => p.id === 'earth');
const saturn = planets.find((p) => p.id === 'saturn');
if (!earth || !saturn) throw new Error('Testdaten fehlen');

describe('planetPosition', () => {
  it('liegt auf der Bahn in der x-z-Ebene', () => {
    const p = planetPosition(earth, 0.7, 123);
    expect(p.y).toBe(0);
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(earth.display.orbitRadius * SCENE_SCALE, 9);
  });

  it('läuft von oben gesehen gegen den Uhrzeigersinn (+x → −z)', () => {
    const start = planetPosition(earth, 0, 0);
    const later = planetPosition(earth, 0, earth.orbitalPeriodDays / 4);
    expect(start.x).toBeCloseTo(earth.display.orbitRadius * SCENE_SCALE, 9);
    expect(later.z).toBeCloseTo(-earth.display.orbitRadius * SCENE_SCALE, 9);
  });

  it('schreibt in ein übergebenes Objekt, ohne neu anzulegen', () => {
    const out = { x: 0, y: 0, z: 0 };
    expect(planetPosition(earth, 0, 10, out)).toBe(out);
  });
});

describe('Größen', () => {
  it('Saturn ist mit Ring größer als ohne', () => {
    expect(planetExtent(saturn)).toBeCloseTo(planetRadius(saturn) * 2.269, 9);
    expect(planetExtent(earth)).toBe(planetRadius(earth));
  });

  it('Systemradius schließt Neptun ein', () => {
    expect(SYSTEM_RADIUS).toBeCloseTo(43, 9);
  });

  it('benachbarte Planeten überlappen sich nie, auch nicht Jupiter und Saturn mit Ring', () => {
    for (let i = 1; i < planets.length; i++) {
      const inner = planets[i - 1];
      const outer = planets[i];
      if (!inner || !outer) continue;
      const gap =
        (outer.display.orbitRadius - inner.display.orbitRadius) * SCENE_SCALE -
        planetExtent(inner) -
        planetExtent(outer);
      expect(gap, `${inner.id}–${outer.id}`).toBeGreaterThan(0);
    }
  });

  it('Startwinkel gibt es für jeden Planeten', () => {
    const angles = randomStartAngles(planets, () => 0.5);
    expect(angles.size).toBe(planets.length);
    expect(angles.get('mars')).toBeCloseTo(Math.PI, 12);
  });
});

describe('Kamera', () => {
  it('passt die Kugel ins Bild, im Quer- und im Hochformat', () => {
    // Querformat: die Höhe begrenzt, Kugel füllt den vertikalen Winkel genau aus
    const d = fitDistance(10, 45, 16 / 9);
    expect(Math.asin(10 / d) * 2).toBeCloseTo((45 * Math.PI) / 180, 9);
    // Hochformat braucht mehr Abstand
    expect(fitDistance(10, 45, 9 / 16)).toBeGreaterThan(d);
  });

  it('fliegt nah, aber nicht in den Planeten, im Hochformat etwas weiter weg', () => {
    expect(focusDistance(0.4, 45, 16 / 9)).toBeGreaterThan(0.4 * 2);
    expect(focusDistance(3, 45, 9 / 16)).toBeGreaterThan(focusDistance(3, 45, 16 / 9));
    expect(focusDistance(0.01, 45, 1)).toBe(1.5);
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
