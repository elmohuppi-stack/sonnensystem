import { useEffect, useRef } from 'react';
import { MILKY_WAY_ID } from '../data/milkyWay';
import { world } from '../scene/world';
import { useSim } from '../store';

/** Ab dieser Entfernung der Kamera von der Sonne (Lichtjahre) steht der Hinweis da. */
const NOTE_FROM_LY = 5000;

/**
 * Hinweis, solange die Milchstraße zu sehen ist: Sie ist ein Modell, kein Foto. Ein
 * Klick öffnet das Infofeld mit der Erklärung. Liest die Kamera jedes Frame und
 * schreibt direkt ins DOM, wie die Maßstabsleiste.
 */
export function GalaxyNote({ className = '' }: { className?: string }) {
  const root = useRef<HTMLButtonElement>(null);
  const select = useSim((s) => s.select);
  const open = useSim((s) => s.selectedId === MILKY_WAY_ID);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const el = root.current;
      if (!el) return;
      const value = world.view.sunDistanceLy > NOTE_FROM_LY ? 'visible' : 'hidden';
      if (el.style.visibility !== value) el.style.visibility = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  if (open) return null;
  return (
    <button
      ref={root}
      type="button"
      onClick={() => select(MILKY_WAY_ID)}
      style={{ visibility: 'hidden' }}
      className={`rounded-full border border-violet-300/30 bg-black/60 px-3 py-1 text-[11px] whitespace-nowrap text-violet-100 backdrop-blur-md transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blue-400 ${className}`}
    >
      Modell nach Messungen, kein Foto · Mehr
    </button>
  );
}
