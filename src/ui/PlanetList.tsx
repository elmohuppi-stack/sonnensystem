import type { Planet } from '../data/bodies';

interface PlanetListProps {
  planets: readonly Planet[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/** Auf dem Handy eine waagerechte Leiste oben, ab mittlerer Breite eine Liste links. */
export function PlanetList({ planets, selectedId, onSelect }: PlanetListProps) {
  return (
    <nav
      aria-label="Planeten"
      className="w-full rounded-xl border border-white/10 bg-black/50 p-1.5 backdrop-blur-md md:w-auto md:p-3"
    >
      <h2 className="mb-2 hidden px-1 text-xs tracking-wider text-gray-400 uppercase md:block">
        Planeten
      </h2>
      <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {planets.map((planet) => {
          const selected = planet.id === selectedId;
          return (
            <li key={planet.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(planet.id)}
                aria-pressed={selected}
                title={planet.kind === 'dwarf' ? 'Zwergplanet' : undefined}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
                  selected
                    ? 'bg-white/15 text-white'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: planet.display.color }}
                  aria-hidden="true"
                />
                {planet.name}
                {planet.kind === 'dwarf' && (
                  <span className="hidden text-[10px] text-gray-500 md:inline">Zwergplanet</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
