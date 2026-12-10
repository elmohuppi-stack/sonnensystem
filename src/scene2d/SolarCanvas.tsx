import { useEffect, useRef } from 'react';
import { type Planet, SYSTEM_EXTENT } from '../data/bodies';
import { advanceDays } from '../sim/clock';
import { TWO_PI } from '../sim/orbit';
import { fitScale } from '../sim/scale';
import {
  createStars,
  drawScene,
  hitTest,
  type PlacedPlanet,
  placePlanets,
  renderBackground,
} from './draw';

interface SolarCanvasProps {
  planets: readonly Planet[];
  playing: boolean;
  speed: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

const STAR_COUNT = 200;

/**
 * Zeichnet das Sonnensystem in einer Animationsschleife, die nur einmal startet.
 *
 * Werte, die sich pro Frame ändern (Zeit, Hover), leben in der Schleife und
 * lösen kein React-Rendern aus. Props werden über eine Ref gelesen, damit die
 * Schleife bei Änderungen nicht neu startet.
 */
export function SolarCanvas({ planets, playing, speed, selectedId, onSelect }: SolarCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const props = useRef({ playing, speed, selectedId, onSelect });

  useEffect(() => {
    props.current = { playing, speed, selectedId, onSelect };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const startAngles = new Map(planets.map((p) => [p.id, Math.random() * TWO_PI]));
    const stars = createStars(STAR_COUNT);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let scale = 1;
    let background: HTMLCanvasElement | null = null;
    let simDays = 0;
    let lastTime = performance.now();
    let hoveredId: string | null = null;
    let placed: PlacedPlanet[] = [];
    let frame = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      scale = fitScale(width, height, SYSTEM_EXTENT);
      background = renderBackground(width, height, dpr, stars);
    };

    const tick = (now: number) => {
      // Fenster auf einen Bildschirm mit anderer Pixeldichte verschoben?
      if (window.devicePixelRatio !== dpr) resize();

      const { playing, speed, selectedId } = props.current;
      if (playing) simDays = advanceDays(simDays, now - lastTime, speed);
      lastTime = now;

      placed = placePlanets(planets, startAngles, simDays, { x: width / 2, y: height / 2 }, scale);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(ctx, background, { width, height, scale, placed, hoveredId, selectedId });

      frame = requestAnimationFrame(tick);
    };

    const planetAt = (event: PointerEvent | MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      return hitTest(placed, event.clientX - rect.left, event.clientY - rect.top);
    };

    const onPointerMove = (event: PointerEvent) => {
      const planet = planetAt(event);
      hoveredId = planet?.id ?? null;
      canvas.style.cursor = planet ? 'pointer' : 'default';
    };
    const onPointerLeave = () => {
      hoveredId = null;
    };
    const onClick = (event: MouseEvent) => {
      props.current.onSelect(planetAt(event)?.id ?? null);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('click', onClick);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('click', onClick);
    };
  }, [planets]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full"
      role="img"
      aria-label="Animation des Sonnensystems. Planeten lassen sich auch über die Planetenliste auswählen."
    />
  );
}
