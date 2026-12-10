import { describe, expect, it } from 'vitest';
import { planets } from './bodies';

const byId = (id: string) => {
  const planet = planets.find((p) => p.id === id);
  if (!planet) throw new Error(`Planet ${id} fehlt`);
  return planet;
};

describe('Planetendaten', () => {
  it('enthält die acht Planeten und Pluto in Reihenfolge ihrer Entfernung', () => {
    expect(planets.map((p) => p.id)).toEqual([
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
      'pluto',
    ]);
    expect(planets.filter((p) => p.kind === 'dwarf').map((p) => p.id)).toEqual(['pluto']);
    for (let i = 1; i < planets.length; i++) {
      const [inner, outer] = [planets[i - 1], planets[i]];
      expect(outer?.distanceFromSunMioKm).toBeGreaterThan(inner?.distanceFromSunMioKm ?? 0);
      expect(outer?.display.orbitRadius).toBeGreaterThan(inner?.display.orbitRadius ?? 0);
      expect(outer?.orbitalPeriodDays).toBeGreaterThan(inner?.orbitalPeriodDays ?? 0);
    }
  });

  it('Umlaufzeiten stehen im echten Verhältnis zur Erde', () => {
    const earth = byId('earth').orbitalPeriodDays;
    expect(byId('jupiter').orbitalPeriodDays / earth).toBeCloseTo(11.86, 1);
    expect(byId('neptune').orbitalPeriodDays / earth).toBeCloseTo(163.7, 0);
  });

  // Fängt Tippfehler in Umlaufzeit oder Entfernung ab. Die Toleranz ist 3 %, weil der Fact
  // Sheet die mittlere Entfernung angibt und nicht genau die große Halbachse (Neptun: 2,5 %).
  it('gehorcht dem 3. Keplerschen Gesetz (T² ~ a³) auf 3 % genau', () => {
    const earth = byId('earth');
    for (const planet of planets) {
      const t = planet.orbitalPeriodDays / earth.orbitalPeriodDays;
      const a = planet.distanceFromSunMioKm / earth.distanceFromSunMioKm;
      expect(t ** 2 / a ** 3, planet.id).toBeGreaterThan(0.97);
      expect(t ** 2 / a ** 3, planet.id).toBeLessThan(1.03);
    }
  });

  it('jeder Körper hat eine Textur, nur Saturn einen Ring', () => {
    for (const planet of planets) expect(planet.display.texture).toMatch(/\.jpg$/);
    expect(byId('pluto').display.textureCredit?.name).toBe('NASA/JHUAPL/SwRI');
    expect(planets.filter((p) => p.display.ring).map((p) => p.id)).toEqual(['saturn']);
  });
});
