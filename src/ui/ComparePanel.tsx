import { lazy, Suspense, useId } from 'react';
import { type Comparison, useSim } from '../store';
import {
  COMPARABLE,
  type ComparableBody,
  type CompareGroup,
  comparableById,
  compareSentence,
} from './compare';
import { formatKm, formatOrbitalPeriod, formatRotationPeriod, number } from './format';

// Eigene kleine Szene; erst laden, wenn jemand vergleicht
const CompareView = lazy(() =>
  import('../scene/CompareView').then((m) => ({ default: m.CompareView })),
);

const GROUPS: readonly CompareGroup[] = [
  'Sonne',
  'Planeten',
  'Zwergplaneten und Kleinkörper',
  'Monde',
];

/** Zwei Körper in echter Größe nebeneinander; nimmt den Platz des Infofelds ein. */
export function ComparePanel({ comparison }: { comparison: Comparison }) {
  const titleId = useId();
  const setComparison = useSim((s) => s.setComparison);
  const a = comparableById.get(comparison.a);
  const b = comparableById.get(comparison.b);
  if (!a || !b) return null;

  return (
    <aside
      aria-labelledby={titleId}
      className="animate-fade-in absolute inset-x-2 bottom-[calc(var(--controls-h,7rem)+1.25rem)] z-20 max-h-[45%] overflow-y-auto rounded-2xl border border-white/10 bg-black/75 p-3 backdrop-blur-xl sm:inset-x-4 sm:p-5 md:inset-x-auto md:top-4 md:right-4 md:bottom-auto md:max-h-[calc(100%-var(--controls-h,7rem)-3rem)] md:w-96"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 id={titleId} className="text-lg font-bold sm:text-xl">
          Größenvergleich
        </h2>
        <button
          type="button"
          onClick={() => setComparison(null)}
          aria-label="Vergleich schließen"
          title="Zurück zum Infofeld (Esc)"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <BodySelect
          label="Links"
          value={a.id}
          onChange={(id) => setComparison({ a: id, b: b.id })}
        />
        <BodySelect
          label="Rechts"
          value={b.id}
          onChange={(id) => setComparison({ a: a.id, b: id })}
        />
      </div>

      <Suspense fallback={<div className="mt-2 h-32 sm:h-48" />}>
        <CompareView a={a} b={b} className="mt-2 h-32 sm:h-48" />
      </Suspense>

      <div className="flex justify-between gap-2 text-xs text-gray-300">
        <span>{a.name}</span>
        <span className="text-right">{b.name}</span>
      </div>

      <p className="mt-2 text-sm leading-relaxed" aria-live="polite">
        {compareSentence(a, b)}
      </p>

      <table className="mt-3 w-full text-left text-xs sm:text-sm">
        <thead>
          <tr>
            <td />
            <th scope="col" className="pb-1 font-medium">
              {a.name}
            </th>
            <th scope="col" className="pb-1 font-medium">
              {b.name}
            </th>
          </tr>
        </thead>
        <tbody>
          <FactRow label="Durchmesser" a={a} b={b} value={(x) => formatKm(x.diameterKm)} />
          <FactRow label="Schwerkraft" a={a} b={b} value={gravityText} />
          <FactRow label="Eigendrehung" a={a} b={b} value={rotationText} />
          <FactRow label="Umlauf" a={a} b={b} value={orbitText} />
        </tbody>
      </table>

      <p className="mt-3 text-[11px] text-gray-500">
        Beide im selben Maßstab; der Abstand zwischen ihnen ist nicht maßstabsgetreu.
      </p>
    </aside>
  );
}

function gravityText(body: ComparableBody): string {
  return body.gravity === undefined ? '–' : `${number(body.gravity, 1, 1)} m/s²`;
}

function rotationText(body: ComparableBody): string {
  if (body.rotationHours === null) return 'gebunden';
  if (body.rotationHours === undefined) return 'unbekannt';
  return formatRotationPeriod(body.rotationHours);
}

function orbitText(body: ComparableBody): string {
  if (body.orbitDays === undefined || !body.orbits) return '–';
  return `${formatOrbitalPeriod(body.orbitDays)} um ${body.orbits}`;
}

function FactRow({
  label,
  a,
  b,
  value,
}: {
  label: string;
  a: ComparableBody;
  b: ComparableBody;
  value: (body: ComparableBody) => string;
}) {
  return (
    <tr className="align-top">
      <th scope="row" className="py-0.5 pr-3 font-normal text-gray-400">
        {label}
      </th>
      <td className="py-0.5 pr-2">{value(a)}</td>
      <td className="py-0.5">{value(b)}</td>
    </tr>
  );
}

function BodySelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (id: string) => void;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="text-[11px] text-gray-400 sm:text-xs">
      {label}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 block w-full rounded-md bg-white/10 px-2 py-1 text-sm text-white scheme-dark focus-visible:outline-2 focus-visible:outline-blue-400"
      >
        {GROUPS.map((group) => (
          <optgroup key={group} label={group}>
            {COMPARABLE.filter((body) => body.group === group).map((body) => (
              <option key={body.id} value={body.id}>
                {body.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
