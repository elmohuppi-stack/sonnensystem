import { type Stage, useSim } from '../store';

/** `short`: Name auf dem Handy, damit alle Knöpfe in eine Zeile passen. */
const STAGES: { stage: Stage; label: string; short: string; hint: string }[] = [
  { stage: 'planeten', label: 'Planeten', short: 'Planeten', hint: 'Alle Planeten bis Neptun' },
  {
    stage: 'oort',
    label: 'Oortsche Wolke',
    short: 'Oort',
    hint: 'Heliosphäre und Oortsche Wolke, bis 100.000 AE',
  },
  {
    stage: 'sterne',
    label: 'Nachbarsterne',
    short: 'Sterne',
    hint: 'Alle bekannten Sterne im Umkreis von 50 Lichtjahren',
  },
  {
    stage: 'galaxis',
    label: 'Milchstraße',
    short: 'Milchstraße',
    hint: 'Unsere Galaxie als Modell nach Messungen, 100.000 Lichtjahre groß',
  },
  {
    stage: 'gruppe',
    label: 'Lokale Gruppe',
    short: 'Lok. Gruppe',
    hint: 'Andromeda, die Magellanschen Wolken und rund 90 Zwerggalaxien, bis 5 Mio. Lichtjahre',
  },
];

/**
 * Sprung zwischen den Stufen des Zooms. Mit dem Mausrad wären es von den Planeten bis
 * zu den Nachbarsternen gut 20 Rasten, bis zur Milchstraße noch einmal so viele. Auf
 * dem Desktop stehen die Knöpfe zu zweit, der letzte über die ganze Breite.
 */
export function StageSwitch() {
  const stage = useSim((s) => s.stage);
  const overview = useSim((s) => s.selectedId === null);
  const goToStage = useSim((s) => s.goToStage);
  return (
    <fieldset className="flex justify-between gap-0.5 rounded-xl border border-white/10 bg-black/50 p-1 backdrop-blur-md md:grid md:w-56 md:grid-cols-2 md:gap-1">
      <legend className="sr-only">Zoomstufe</legend>
      {STAGES.map((s) => {
        const active = overview && s.stage === stage;
        return (
          <button
            type="button"
            key={s.stage}
            onClick={() => goToStage(s.stage)}
            aria-pressed={active}
            title={s.hint}
            className={`rounded-lg px-1 py-1 text-[11px] whitespace-nowrap last:md:col-span-2 md:px-2 md:text-xs transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
              active ? 'bg-white/15 text-white' : 'text-gray-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            <span className="md:hidden">{s.short}</span>
            <span className="hidden md:inline">{s.label}</span>
          </button>
        );
      })}
    </fieldset>
  );
}
