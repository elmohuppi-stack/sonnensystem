import { describe, expect, it } from 'vitest';
import { LOCAL_GROUP_MAX_KPC } from '../data/localGroup';
import { formatLy, formatSuns, localGalaxyInfos } from '../data/localGroupInfo';
import {
  dwarfPoints,
  generateLocalGroup,
  LOCAL_GALAXIES,
  LOCAL_GROUP_VIEW,
  localGalaxyById,
  localGroupCenter,
  MILKY_WAY_CENTER_KPC,
  surfaceBrightness,
} from './localGroup';

const OBLIQUITY = (23.4392794 * Math.PI) / 180;

/** Ekliptik → RA und Dek in Grad. */
function raDec(v: { x: number; y: number; z: number }) {
  const r = Math.hypot(v.x, v.y, v.z);
  const y = Math.cos(OBLIQUITY) * v.y - Math.sin(OBLIQUITY) * v.z;
  const z = Math.sin(OBLIQUITY) * v.y + Math.cos(OBLIQUITY) * v.z;
  return {
    ra: ((Math.atan2(y, v.x) * 180) / Math.PI + 360) % 360,
    dec: (Math.asin(z / r) * 180) / Math.PI,
  };
}

const galaxy = (id: string) => {
  const g = localGalaxyById.get(id);
  if (!g) throw new Error(id);
  return g;
};

describe('Katalog der Lokalen Gruppe', () => {
  it('enthält die Galaxien bis 1.500 kpc, nach Entfernung sortiert', () => {
    expect(LOCAL_GALAXIES.length).toBeGreaterThan(80);
    for (let i = 1; i < LOCAL_GALAXIES.length; i++) {
      // Sortiert nach der Entfernung vor dem Runden der Koordinaten
      expect(LOCAL_GALAXIES[i]?.kpc ?? 0).toBeGreaterThan((LOCAL_GALAXIES[i - 1]?.kpc ?? 0) - 0.01);
    }
    expect(LOCAL_GALAXIES.at(-1)?.kpc ?? 0).toBeLessThanOrEqual(LOCAL_GROUP_MAX_KPC);
    // Kandidaten (im Katalog mit „*“) fehlen
    expect(LOCAL_GALAXIES.some((g) => g.name.startsWith('*'))).toBe(false);
  });

  it('Andromeda steht 783 kpc entfernt bei RA 10,68°, Dek +41,27°', () => {
    const m31 = galaxy('andromeda');
    expect(m31.kpc).toBeCloseTo(783, 0);
    const { ra, dec } = raDec(m31.pos);
    expect(ra).toBeCloseTo(10.68, 2);
    expect(dec).toBeCloseTo(41.27, 2);
    // Rund 26 Milliarden Sonnen im sichtbaren Licht
    expect(m31.luminosity / 1e9).toBeCloseTo(26, -1);
  });

  it('die Magellanschen Wolken haben die Helligkeit aus Tabelle 3', () => {
    expect(galaxy('lmc').kpc).toBeCloseTo(51, 0);
    expect(galaxy('lmc').absMag).toBe(-18.1);
    expect(galaxy('smc').absMag).toBe(-16.8);
    // Die LMC steht nahe dem südlichen Himmelspol, bei Dek −69,8°
    expect(raDec(galaxy('lmc').pos).dec).toBeCloseTo(-69.76, 1);
  });

  it('die große Achse steht senkrecht zur Sichtlinie', () => {
    for (const g of LOCAL_GALAXIES) {
      const dot = (g.major.x * g.pos.x + g.major.y * g.pos.y + g.major.z * g.pos.z) / g.kpc;
      expect(Math.abs(dot), g.name).toBeLessThan(2e-3);
    }
  });
});

describe('Infofelder', () => {
  it('gibt es für die bekannten Galaxien, mit Entfernung und Lichtlaufzeit', () => {
    expect(localGalaxyInfos.map((g) => g.id)).toContain('andromeda');
    const m31 = localGalaxyInfos.find((g) => g.id === 'andromeda');
    expect(m31?.facts[0]?.value).toBe('2,56 Mio. Lichtjahre');
    expect(m31?.facts.at(-1)?.value).toBe('2,56 Mio. Jahren');
  });

  it('schreibt Entfernungen und Leuchtkräfte lesbar', () => {
    expect(formatLy(165_400)).toBe('165.000 Lichtjahre');
    expect(formatLy(2_553_000)).toBe('2,55 Mio. Lichtjahre');
    expect(formatSuns(2.6e10)).toBe('26 Mrd. Sonnen');
    expect(formatSuns(1.5e9)).toBe('1,5 Mrd. Sonnen');
    expect(formatSuns(3.4e5)).toBe('340.000 Sonnen');
  });
});

describe('Übersicht', () => {
  it('liegt zwischen Milchstraße und Andromeda und blickt quer auf beide', () => {
    const c = localGroupCenter();
    const m31 = galaxy('andromeda').pos;
    const mw = MILKY_WAY_CENTER_KPC;
    expect(Math.hypot(c.x - mw.x, c.y - mw.y, c.z - mw.z)).toBeCloseTo(
      Math.hypot(c.x - m31.x, c.y - m31.y, c.z - m31.z),
      6,
    );
    const axis = { x: m31.x - mw.x, y: m31.y - mw.y, z: m31.z - mw.z };
    const v = LOCAL_GROUP_VIEW;
    expect(Math.hypot(v.x, v.y, v.z)).toBeCloseTo(1, 9);
    const along = (v.x * axis.x + v.y * axis.y + v.z * axis.z) / Math.hypot(axis.x, axis.y, axis.z);
    expect(Math.abs(along)).toBeLessThan(1e-9);
  });
});

describe('Punktwolke', () => {
  it('ist reproduzierbar, und jeder Punkt gehört zu einer Galaxie', () => {
    const a = generateLocalGroup();
    const b = generateLocalGroup();
    expect(Array.from(a.positions.slice(0, 30))).toEqual(Array.from(b.positions.slice(0, 30)));
    const n = a.sizes.length;
    for (let i = 0; i < n; i += 97) {
      const p = {
        x: a.positions[i * 3] ?? 0,
        y: a.positions[i * 3 + 1] ?? 0,
        z: a.positions[i * 3 + 2] ?? 0,
      };
      const nearest = Math.min(
        ...LOCAL_GALAXIES.map((g) => Math.hypot(p.x - g.pos.x, p.y - g.pos.y, p.z - g.pos.z)),
      );
      expect(nearest).toBeLessThan(40);
    }
  });

  it('gibt hellen Galaxien mehr Punkte und mehr Flächenhelligkeit', () => {
    expect(dwarfPoints(10)).toBe(24);
    expect(dwarfPoints(1e7)).toBeGreaterThan(dwarfPoints(1e5));
    expect(dwarfPoints(1e12)).toBe(1500);
    expect(surfaceBrightness(1e10)).toBeGreaterThan(surfaceBrightness(1e5));
    expect(surfaceBrightness(1e3)).toBe(0.03);
  });
});
