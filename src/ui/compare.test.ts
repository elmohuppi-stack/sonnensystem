import { describe, expect, it } from 'vitest';
import {
  COMPARABLE,
  comparableById,
  compareLayout,
  compareSentence,
  defaultPartner,
  withArticle,
} from './compare';

function body(id: string) {
  const b = comparableById.get(id);
  if (!b) throw new Error(id);
  return b;
}

describe('Vergleichbare Körper', () => {
  it('enthält Sonne, Planeten, Kleinkörper und Monde, jeden einmal', () => {
    const ids = COMPARABLE.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe('sun');
    for (const id of ['earth', 'saturn', 'pluto', 'ceres', 'halley', 'moon', 'titan']) {
      expect(ids).toContain(id);
    }
  });

  it('kennt Ring, Umlauf und Drehung', () => {
    expect(body('saturn').ring?.outerRadius).toBeGreaterThan(2);
    expect(body('io').orbits).toBe('Jupiter');
    expect(body('moon').rotationHours).toBeNull();
    expect(body('dysnomia').rotationHours).toBeUndefined();
    expect(body('sun').diameterKm).toBe(1_391_400);
  });

  it('beginnt mit der Erde, bei der Erde mit dem Mond', () => {
    expect(defaultPartner('mars')).toBe('earth');
    expect(defaultPartner('earth')).toBe('moon');
  });
});

describe('Satz zum Vergleich', () => {
  it('setzt Artikel nur, wo sie hingehören', () => {
    expect(withArticle('Erde')).toBe('die Erde');
    expect(withArticle('Mond')).toBe('der Mond');
    expect(withArticle('Venus')).toBe('die Venus');
    expect(withArticle('Jupiter')).toBe('Jupiter');
  });

  it('nennt Breite und wie oft der kleinere hineinpasst', () => {
    expect(compareSentence(body('jupiter'), body('earth'))).toBe(
      'Jupiter ist 11-mal so breit wie die Erde. Die Erde passt rund 1.400-mal hinein.',
    );
    expect(compareSentence(body('earth'), body('sun'))).toBe(
      'Die Sonne ist 109-mal so breit wie die Erde. Die Erde passt rund 1,3 Millionen Mal hinein.',
    );
    expect(compareSentence(body('earth'), body('moon'))).toBe(
      'Die Erde ist 3,7-mal so breit wie der Mond. Der Mond passt rund 49-mal hinein.',
    );
  });

  it('rundet sehr große Verhältnisse und nennt sie in Worten', () => {
    expect(compareSentence(body('halley'), body('sun'))).toBe(
      'Die Sonne ist rund 140.000-mal so breit wie Halley. Halley passt rund 2,8 Billiarden Mal hinein.',
    );
  });

  it('erkennt fast gleich große Körper', () => {
    expect(compareSentence(body('venus'), body('earth'))).toBe(
      'Die Venus und die Erde sind fast gleich groß.',
    );
  });
});

describe('Anordnung im Bild', () => {
  it('stellt beide im selben Maßstab unten bündig nebeneinander', () => {
    const [a, b] = compareLayout(body('jupiter'), body('earth'), 400, 200, 10, 16);
    expect(a.r / b.r).toBeCloseTo(142_984 / 12_756, 6);
    expect(a.y - a.r).toBeCloseTo(b.y - b.r, 6);
    // Der größere füllt die Höhe
    expect(2 * a.r).toBeCloseTo(180, 6);
    expect(a.x + a.r + 16).toBeLessThanOrEqual(b.x - b.r + 1e-9);
  });

  it('lässt Platz für den Saturnring und bleibt im Bild', () => {
    const [a, b] = compareLayout(body('saturn'), body('jupiter'), 300, 200, 10, 16);
    const ring = body('saturn').ring?.outerRadius ?? 1;
    expect(a.x - a.r * ring).toBeGreaterThanOrEqual(-150 + 10 - 1e-9);
    expect(b.x + b.r).toBeLessThanOrEqual(150 - 10 + 1e-9);
    expect(a.x + a.r * ring + 16).toBeCloseTo(b.x - b.r, 6);
  });
});
