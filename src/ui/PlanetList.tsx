import type { HelioBody } from '../data/bodies';
import { type Moon, moons } from '../data/moons';

const HINT: Record<HelioBody['kind'], string | undefined> = {
  planet: undefined,
  dwarf: 'Zwergplanet',
  asteroid: 'Asteroid',
  comet: 'Komet',
};

interface PlanetListProps {
  /** Nach Sonnenabstand sortiert. */
  planets: readonly HelioBody[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/**
 * Auf dem Handy eine waagerechte Leiste oben, ab mittlerer Breite eine Liste links.
 * Die Monde eines Planeten erscheinen darunter, sobald er oder einer seiner Monde
 * ausgewählt ist.
 */
export function PlanetList({ planets, selectedId, onSelect }: PlanetListProps) {
  const openParent = moons.find((m) => m.id === selectedId)?.parentId ?? selectedId;

  return (
    <nav
      aria-label="Himmelskörper"
      className="w-full rounded-xl border border-white/10 bg-black/50 p-1.5 backdrop-blur-md md:max-h-[calc(100dvh-19rem)] md:w-auto md:overflow-y-auto md:p-3"
    >
      <h2 className="mb-2 hidden px-1 text-xs tracking-wider text-gray-400 uppercase md:block">
        Himmelskörper
      </h2>
      <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        {planets.map((planet) => {
          const own = planet.id === openParent ? moons.filter((m) => m.parentId === planet.id) : [];
          return (
            <li key={planet.id} className="flex shrink-0 gap-1 md:flex-col">
              <BodyButton
                body={planet}
                selected={planet.id === selectedId}
                onSelect={onSelect}
                hint={HINT[planet.kind]}
              />
              {own.length > 0 && (
                <ul aria-label={`Monde: ${planet.name}`} className="flex gap-1 md:flex-col md:pl-4">
                  {own.map((moon) => (
                    <li key={moon.id} className="shrink-0">
                      <BodyButton
                        body={moon}
                        selected={moon.id === selectedId}
                        onSelect={onSelect}
                        small
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function BodyButton({
  body,
  selected,
  onSelect,
  hint,
  small = false,
}: {
  body: HelioBody | Moon;
  selected: boolean;
  onSelect: (id: string) => void;
  hint?: string;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(body.id)}
      aria-pressed={selected}
      title={hint}
      className={`flex w-full items-center gap-2 rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
        small ? 'px-2 py-1 text-xs' : 'px-2 py-1.5 text-sm'
      } ${selected ? 'bg-white/15 text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}
    >
      <span
        className={`shrink-0 rounded-full ${small ? 'h-2 w-2' : 'h-3 w-3'}`}
        style={{ backgroundColor: body.display.color }}
        aria-hidden="true"
      />
      {body.name}
      {hint && <span className="hidden text-[10px] text-gray-500 md:inline">{hint}</span>}
    </button>
  );
}
