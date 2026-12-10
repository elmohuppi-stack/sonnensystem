/**
 * Zeichnet das Sonnensystem auf eine 2D-Canvas.
 *
 * Übergangslösung bis zur 3D-Szene (Phase 1). Die Funktionen kennen kein React;
 * alle Größen sind CSS-Pixel, die Umrechnung auf Gerätepixel macht der Aufrufer
 * per `ctx.setTransform`.
 */
import { type Planet, RING_EXTENT } from '../data/bodies';
import { orbitAngle, type Point, pointOnCircle, TWO_PI } from '../sim/orbit';
import { planetRadiusPx } from '../sim/scale';
import { lightenColor } from '../ui/color';

export const BACKGROUND = '#0a0a1a';

const SUN_GLOW_RADIUS = 45;
const SUN_CORE_RADIUS = 25;
/** So viel Spielraum um einen Planeten zählt beim Klicken und Hovern noch als Treffer. */
const HIT_PADDING_PX = 8;

export interface Star {
  /** Position relativ zur Fläche, 0 … 1. */
  x: number;
  y: number;
  size: number;
  opacity: number;
}

export function createStars(count: number, random: () => number = Math.random): Star[] {
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    size: random() * 1.5 + 0.5,
    opacity: random() * 0.7 + 0.3,
  }));
}

/** Hintergrund und Sterne ändern sich nur bei einer Größenänderung, daher einmal vorzeichnen. */
export function renderBackground(
  width: number,
  height: number,
  dpr: number,
  stars: readonly Star[],
): HTMLCanvasElement {
  const layer = document.createElement('canvas');
  layer.width = Math.round(width * dpr);
  layer.height = Math.round(height * dpr);
  const ctx = layer.getContext('2d');
  if (!ctx) return layer;
  ctx.scale(dpr, dpr);
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, width, height);
  for (const star of stars) {
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height, star.size, 0, TWO_PI);
    ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
    ctx.fill();
  }
  return layer;
}

export interface PlacedPlanet {
  planet: Planet;
  position: Point;
  /** Radius auf dem Bildschirm in CSS-Pixeln. */
  radius: number;
  /** Bahnradius auf dem Bildschirm in CSS-Pixeln. */
  orbitRadius: number;
}

export function placePlanets(
  planets: readonly Planet[],
  startAngles: ReadonlyMap<string, number>,
  simDays: number,
  center: Point,
  scale: number,
): PlacedPlanet[] {
  return planets.map((planet) => {
    const angle = orbitAngle(startAngles.get(planet.id) ?? 0, planet.orbitalPeriodDays, simDays);
    const orbitRadius = planet.display.orbitRadius * scale;
    return {
      planet,
      position: pointOnCircle(center, orbitRadius, angle),
      radius: planetRadiusPx(planet.display.radius, scale),
      orbitRadius,
    };
  });
}

/** Der oberste Planet unter dem Punkt, oder `null`. */
export function hitTest(placed: readonly PlacedPlanet[], x: number, y: number): Planet | null {
  for (let i = placed.length - 1; i >= 0; i--) {
    const p = placed[i];
    if (p && Math.hypot(x - p.position.x, y - p.position.y) <= p.radius + HIT_PADDING_PX) {
      return p.planet;
    }
  }
  return null;
}

export interface SceneState {
  width: number;
  height: number;
  scale: number;
  placed: readonly PlacedPlanet[];
  hoveredId: string | null;
  selectedId: string | null;
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  background: CanvasImageSource | null,
  state: SceneState,
): void {
  const { width, height, scale, placed, hoveredId, selectedId } = state;
  const center = { x: width / 2, y: height / 2 };

  if (background) {
    ctx.drawImage(background, 0, 0, width, height);
  } else {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, width, height);
  }

  for (const p of placed) {
    const highlighted = p.planet.id === hoveredId || p.planet.id === selectedId;
    drawOrbit(ctx, center, p.orbitRadius, highlighted);
  }

  drawSun(ctx, center, scale);

  for (const p of placed) {
    drawPlanet(ctx, p, scale, {
      hovered: p.planet.id === hoveredId,
      selected: p.planet.id === selectedId,
    });
  }
}

function drawSun(ctx: CanvasRenderingContext2D, c: Point, scale: number): void {
  const glowRadius = SUN_GLOW_RADIUS * scale;
  const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, glowRadius);
  glow.addColorStop(0, '#fff7a0');
  glow.addColorStop(0.3, '#ffdd44');
  glow.addColorStop(0.7, '#ff9900');
  glow.addColorStop(1, 'rgba(255, 100, 0, 0)');
  ctx.beginPath();
  ctx.arc(c.x, c.y, glowRadius, 0, TWO_PI);
  ctx.fillStyle = glow;
  ctx.fill();

  const coreRadius = SUN_CORE_RADIUS * scale;
  const core = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, coreRadius);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.5, '#ffee55');
  core.addColorStop(1, '#ffaa00');
  ctx.beginPath();
  ctx.arc(c.x, c.y, coreRadius, 0, TWO_PI);
  ctx.fillStyle = core;
  ctx.fill();
}

function drawOrbit(
  ctx: CanvasRenderingContext2D,
  c: Point,
  radius: number,
  highlighted: boolean,
): void {
  ctx.beginPath();
  ctx.arc(c.x, c.y, radius, 0, TWO_PI);
  ctx.strokeStyle = highlighted ? 'rgba(255, 255, 255, 0.4)' : 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = highlighted ? 1.5 : 1;
  ctx.setLineDash(highlighted ? [] : [4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPlanet(
  ctx: CanvasRenderingContext2D,
  placed: PlacedPlanet,
  scale: number,
  { hovered, selected }: { hovered: boolean; selected: boolean },
): void {
  const { planet, radius } = placed;
  const { x, y } = placed.position;

  if (hovered || selected) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, 0, TWO_PI);
    ctx.fillStyle = hovered ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.12)';
    ctx.fill();
  }
  if (selected) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, 0, TWO_PI);
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  if (planet.display.ringColor) {
    const rx = radius + RING_EXTENT * scale;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * 0.3, 0, 0, TWO_PI);
    ctx.strokeStyle = planet.display.ringColor;
    ctx.lineWidth = Math.max(3 * scale, 1);
    ctx.stroke();
  }

  const body = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius);
  body.addColorStop(0, lightenColor(planet.display.color, 40));
  body.addColorStop(1, planet.display.color);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TWO_PI);
  ctx.fillStyle = body;
  ctx.fill();

  if (hovered || selected) {
    ctx.font = 'bold 12px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(planet.name, x, y - radius - 10);
  }
}
