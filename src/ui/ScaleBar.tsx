import { useEffect, useRef } from 'react';
import { AU_PER_LY, sceneDistance, sceneUnitsPerLy } from '../scene/layout';
import { world } from '../scene/world';
import { scaleBarLength } from './scaleBarLength';

/**
 * Bei „Schön“ sind die Abstände bis hinter Pluto gestaucht und nicht linear; eine
 * Leiste stimmt dort erst, wenn die Kamera so weit weg ist, dass das Innere kaum zählt.
 */
const SCHOEN_VALID_FROM_AU = 2000;

/**
 * Maßstabsleiste in Kilometern, AE oder Lichtjahren für die Ebene des Blickpunkts.
 * Liest die Kamera jedes Frame und schreibt direkt ins DOM, ohne React neu zu rendern.
 */
export function ScaleBar() {
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const { level, view } = world;
      const linear = level >= 0.999 || view.distance > sceneDistance(level, SCHOEN_VALID_FROM_AU);
      if (root.current) root.current.style.visibility = linear ? 'visible' : 'hidden';
      if (!linear || !bar.current || !label.current) return;
      const unitsPerAu = sceneUnitsPerLy(level) / AU_PER_LY;
      const visibleHeight = 2 * view.distance * Math.tan((view.fovDeg * Math.PI) / 360);
      const auPerPx = visibleHeight / Math.max(view.heightPx, 1) / unitsPerAu;
      const { px, label: text } = scaleBarLength(auPerPx);
      bar.current.style.width = `${px.toFixed(1)}px`;
      if (label.current.textContent !== text) label.current.textContent = text;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className="pointer-events-none absolute bottom-[calc(var(--controls-h,7rem)+1rem)] left-3 z-10 md:bottom-4 md:left-4"
      style={{ visibility: 'hidden' }}
    >
      <span ref={label} className="mb-1 block text-[11px] text-gray-300" />
      <div ref={bar} className="h-1.5 border-x border-b border-gray-300/80" />
    </div>
  );
}
