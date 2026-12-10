import type { HelioBody } from '../data/bodies';
import { moons } from '../data/moons';
import type { Feature } from '../data/outer';

const HINT: Record<HelioBody['kind'], string | undefined> = {
  planet: undefined,
  dwarf: 'Zwergplanet',
  asteroid: 'Asteroid',
  comet: 'Komet',
};

interface PlanetListProps {
  /** Nach Sonnenabstand sortiert. */
  planets: readonly HelioBody[];
  /** Heliosphäre, Sonden, Oortsche Wolke: am Ende, abgesetzt. */
  beyond: readonly Feature[];
  /** Die Sonne, ganz oben. */
  star: Feature;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

/**
 * Auf dem Handy eine waagerechte Leiste oben, ab mittlerer Breite eine Liste links.
 * Die Monde eines Planeten erscheinen darunter, sobald er oder einer seiner Monde
 * ausgewählt ist.
 */
export function PlanetList({ planets, beyond, star, selectedId, onSelect }: PlanetListProps) {
  const openParent = moons.find((m) => m.id === selectedId)?.parentId ?? selectedId;

  return (
    <nav
      aria-label="Himmelskörper"
      className="w-full rounded-xl border border-white/10 bg-black/50 p-1.5 backdrop-blur-md md:max-h-[calc(100dvh-21.5rem)] lg:max-h-[calc(100dvh-24rem)] md:w-auto md:overflow-y-auto md:p-3"
    >
      <h2 className="mb-2 hidden px-1 text-xs tracking-wider text-gray-400 uppercase md:block">
        Himmelskörper
      </h2>
      <ul className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
        <li className="flex shrink-0">
          <BodyButton body={star} selected={star.id === selectedId} onSelect={onSelect} />
        </li>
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
        <li
          aria-hidden="true"
          className="hidden px-1 pt-3 pb-1 text-xs tracking-wider text-gray-400 uppercase md:block"
        >
          Weiter draußen
        </li>
        {beyond.map((feature) => (
          <li key={feature.id} className="flex shrink-0">
            <BodyButton
              body={feature}
              selected={feature.id === selectedId}
              onSelect={onSelect}
              hint={feature.hint}
            />
          </li>
        ))}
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
  body: { id: string; name: string; display: { color: string } };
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
