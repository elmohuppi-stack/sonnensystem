import { useEffect, useId, useState } from 'react';
import { DAYS_PER_YEAR, MAX_UT, msFromUt } from '../sim/clock';
import { findEvents, type SkyEvent } from '../sim/events';
import { jumpTo, simTime, useSim } from '../store';
import { type EventGroup, eventGroup, eventText } from './eventText';
import { formatDate } from './format';

/** So viele Jahre rechnet die Liste auf einmal. */
const YEARS_PER_STEP = 5;

type Filter = 'alle' | EventGroup;
const FILTERS: readonly { id: Filter; label: string }[] = [
  { id: 'alle', label: 'Alle' },
  { id: 'finsternisse', label: 'Finsternisse' },
  { id: 'planeten', label: 'Planeten' },
];

function keyOf(event: SkyEvent): string {
  return `${event.kind}-${event.ut.toFixed(4)}`;
}

/** Springt zum Höhepunkt, hält an und zeigt die Erde mit Sichtlinien. */
function goTo(event: SkyEvent) {
  const s = useSim.getState();
  jumpTo(event.ut);
  s.pause();
  // Bei gestauchten Abständen stimmen die Richtungen zwischen den Planeten nicht
  if ((event.kind === 'konjunktion' || event.kind === 'parade') && s.scaleMode === 'schoen') {
    s.setScaleMode('abstand');
  }
  s.select('earth');
  s.setActiveEvent(event);
  s.refocus();
}

/** Kommende Finsternisse, Transits, Konjunktionen und Paraden ab dem angezeigten Datum. */
export function EventsPanel() {
  const titleId = useId();
  const activeEvent = useSim((s) => s.activeEvent);
  const setEventsOpen = useSim((s) => s.setEventsOpen);
  const [fromUt] = useState(() => simTime.ut);
  const [loadedTo, setLoadedTo] = useState(fromUt);
  const [wantedTo, setWantedTo] = useState(() =>
    Math.min(fromUt + YEARS_PER_STEP * DAYS_PER_YEAR, MAX_UT),
  );
  const [events, setEvents] = useState<SkyEvent[]>([]);
  const [filter, setFilter] = useState<Filter>('alle');
  const busy = loadedTo < wantedTo;

  useEffect(() => {
    if (loadedTo >= wantedTo) return;
    // Kurz warten, damit „Rechne …“ zu sehen ist, bevor die Rechnung den Thread belegt
    const timer = setTimeout(() => {
      const found = findEvents(loadedTo, wantedTo);
      setEvents((previous) => [...previous, ...found]);
      setLoadedTo(wantedTo);
    }, 30);
    return () => clearTimeout(timer);
  }, [loadedTo, wantedTo]);

  const shown = events.filter((e) => filter === 'alle' || eventGroup(e) === filter);
  const activeKey = activeEvent ? keyOf(activeEvent) : null;
  let lastYear: number | null = null;

  return (
    <aside
      aria-labelledby={titleId}
      className="animate-fade-in absolute inset-x-2 bottom-[calc(var(--controls-h,7rem)+1.25rem)] z-20 flex max-h-[45%] flex-col rounded-2xl border border-white/10 bg-black/75 backdrop-blur-xl sm:inset-x-4 md:inset-x-auto md:top-4 md:right-4 md:bottom-auto md:max-h-[calc(100%-var(--controls-h,7rem)-3rem)] md:w-80"
    >
      <div className="flex items-start justify-between gap-2 p-3 pb-2 sm:p-5 sm:pb-3">
        <div>
          <h2 id={titleId} className="text-lg font-bold sm:text-xl">
            Ereignisse
          </h2>
          <p className="text-xs text-gray-400">
            ab {formatDate(new Date(msFromUt(fromUt)))}, von der Erde aus gesehen
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEventsOpen(false)}
          aria-label="Ereignisse schließen"
          title="Schließen (Esc)"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      <fieldset className="flex gap-1 px-3 sm:px-5">
        <legend className="sr-only">Filter</legend>
        {FILTERS.map((f) => (
          <button
            type="button"
            key={f.id}
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`rounded-md px-2 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
              filter === f.id
                ? 'bg-blue-500/40 text-blue-200'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            {f.label}
          </button>
        ))}
      </fieldset>
      <p className="px-3 pt-2 text-[11px] text-gray-500 sm:px-5">
        Ein Klick springt hin und hält die Zeit an. Die Linien zeigen, wohin man von der Erde aus
        blickt.
      </p>

      <ul className="mt-2 min-h-0 flex-1 overflow-y-auto px-2 sm:px-4">
        {shown.map((event) => {
          const { icon, title, detail } = eventText(event);
          const date = new Date(msFromUt(event.ut));
          const year = date.getFullYear();
          const header = year !== lastYear;
          lastYear = year;
          const key = keyOf(event);
          const active = key === activeKey;
          return (
            <li key={key}>
              {header && (
                <p
                  aria-hidden="true"
                  className="px-1 pt-2 pb-1 text-[11px] font-semibold text-gray-500"
                >
                  {year}
                </p>
              )}
              <button
                type="button"
                onClick={() => goTo(event)}
                aria-current={active ? 'true' : undefined}
                className={`flex w-full gap-2 rounded-lg px-2 py-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
                  active ? 'bg-blue-500/25' : 'hover:bg-white/10'
                }`}
              >
                <span aria-hidden="true" className="pt-0.5 text-base">
                  {icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">{title}</span>
                    <span className="shrink-0 font-mono text-[11px] text-gray-400">
                      {formatDate(date)}
                    </span>
                  </span>
                  <span className="block text-xs text-gray-400">{detail}</span>
                </span>
              </button>
            </li>
          );
        })}
        {!busy && shown.length === 0 && (
          <li className="px-1 py-2 text-xs text-gray-400">Keine Ereignisse in diesem Zeitraum.</li>
        )}
      </ul>

      <div className="p-3 pt-2 sm:px-5 sm:pb-4" aria-live="polite">
        {busy ? (
          <p className="text-xs text-gray-400">Rechne …</p>
        ) : (
          loadedTo < MAX_UT && (
            <button
              type="button"
              onClick={() =>
                setWantedTo(Math.min(loadedTo + YEARS_PER_STEP * DAYS_PER_YEAR, MAX_UT))
              }
              className="rounded-md bg-white/10 px-2 py-1 text-xs transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-400"
            >
              Weitere {YEARS_PER_STEP} Jahre
            </button>
          )
        )}
      </div>
    </aside>
  );
}
