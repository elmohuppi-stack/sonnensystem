import { useEffect } from 'react';
import { featureById } from '../data/outer';
import { TOUR, TOUR_STOP_SECONDS } from '../data/tour';
import { findBody } from '../scene/layout';
import { useSim } from '../store';

const BUTTON =
  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 sm:text-sm';

/**
 * Tafel der geführten Tour: Station, Überschrift, Text und die Knöpfe. Läuft die Tour
 * von selbst, geht sie nach TOUR_STOP_SECONDS weiter; ein Balken zeigt, wie lange noch.
 */
export function TourPanel({ index }: { index: number }) {
  const auto = useSim((s) => s.tourAuto);
  const { setTourStop, setTourAuto, endTour } = useSim.getState();
  const stop = TOUR[index];
  const last = index === TOUR.length - 1;

  useEffect(() => {
    if (!auto || last) return;
    const timer = setTimeout(() => setTourStop(index + 1), TOUR_STOP_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [auto, index, last, setTourStop]);

  if (!stop) return null;
  const body = findBody(stop.id) ?? featureById.get(stop.id);
  const titleId = `tour-${stop.id}`;

  return (
    <aside
      aria-labelledby={titleId}
      aria-live="polite"
      className="animate-fade-in absolute inset-x-2 bottom-[calc(var(--controls-h,7rem)+1.25rem)] z-20 max-h-[45%] overflow-y-auto rounded-2xl border border-amber-200/20 bg-black/75 p-3 backdrop-blur-xl sm:inset-x-4 sm:p-5 md:inset-x-auto md:top-4 md:right-4 md:bottom-auto md:max-h-[calc(100%-var(--controls-h,7rem)-3rem)] md:w-80"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs text-amber-200/80">
          Tour · {body?.name} · {index + 1} von {TOUR.length}
        </p>
        <button
          type="button"
          onClick={endTour}
          aria-label="Tour beenden"
          title="Tour beenden (Esc)"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      <h2 id={titleId} className="mb-2 text-lg font-bold sm:text-xl">
        {stop.title}
      </h2>
      <p className="mb-3 text-xs leading-relaxed text-gray-200 sm:mb-4 sm:text-sm">{stop.text}</p>

      {!last && (
        <div className="mb-3 flex items-center gap-2">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            {/* Restzeit; beginnt mit jeder Station und nach jeder Pause von vorn */}
            {auto && (
              <div
                key={index}
                className="tour-progress h-full bg-amber-300/70"
                style={{ animationDuration: `${TOUR_STOP_SECONDS}s` }}
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => setTourAuto(!auto)}
            aria-label={auto ? 'Tour anhalten' : 'Tour von selbst weiterlaufen lassen'}
            title={
              auto
                ? `Geht nach ${TOUR_STOP_SECONDS} Sekunden von selbst weiter. Anhalten`
                : 'Wartet auf „Weiter“. Von selbst weiterlaufen lassen'
            }
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-amber-100 transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-400"
          >
            <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              {auto ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M8 5v14l11-7z" />}
            </svg>
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTourStop(index - 1)}
          disabled={index === 0}
          className={`${BUTTON} bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:hover:bg-white/10`}
        >
          ← Zurück
        </button>
        {last ? (
          <button
            type="button"
            onClick={() => setTourStop(TOUR.length)}
            className={`${BUTTON} bg-amber-500/80 text-black hover:bg-amber-400`}
          >
            Zur Übersicht
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setTourStop(index + 1)}
            className={`${BUTTON} bg-amber-500/80 text-black hover:bg-amber-400`}
          >
            Weiter →
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={endTour}
        className="mt-3 text-[11px] text-gray-400 underline hover:text-gray-200 focus-visible:outline-2 focus-visible:outline-blue-400"
      >
        Tour beenden, Steckbrief zeigen
      </button>
    </aside>
  );
}
