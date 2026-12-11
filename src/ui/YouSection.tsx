import { useId, useState } from 'react';
import { ageOn, earthAge, nextBirthday, parseBirthday, weightOn } from '../sim/you';
import { useSim } from '../store';
import { formatDate, number, toDateInputValue } from './format';

interface YouSectionProps {
  id: string;
  name: string;
  /** Umlaufzeit um die Sonne in Tagen; ohne sie kein Alter (Monde, Sonne, Kometen). */
  periodDays?: number;
  /** m/s²; ohne sie kein Gewicht. */
  gravity?: number;
}

const GAS_GIANTS = new Set(['jupiter', 'saturn', 'uranus', 'neptune']);

/** „auf dem Mars“, „auf der Venus“, „auf Pluto“. */
export function onBody(name: string): string {
  if (['Erde', 'Venus', 'Sonne'].includes(name)) return `auf der ${name}`;
  if (['Merkur', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptun', 'Mond'].includes(name)) {
    return `auf dem ${name}`;
  }
  return `auf ${name}`;
}

/** „Marsjahre“, „Erdjahr“. */
export function yearWord(name: string, count: number): string {
  const stem = name === 'Erde' ? 'Erd' : name;
  return `${stem}jahr${count === 1 ? '' : 'e'}`;
}

/** „Wie alt wäre ich auf …?“ und „Wie viel wiege ich auf …?“ im Infofeld. */
export function YouSection({ id, name, periodDays, gravity }: YouSectionProps) {
  const you = useSim((s) => s.you);
  const birthMs = you.birthday ? parseBirthday(you.birthday) : null;
  const showAge = periodDays !== undefined && birthMs !== null;
  const weightKg = you.weightKg;
  const showWeight = gravity !== undefined && weightKg !== null;
  const [editing, setEditing] = useState(false);
  const formId = useId();
  if (periodDays === undefined && gravity === undefined) return null;

  return (
    <section
      aria-labelledby={`${formId}-title`}
      className="mt-2 rounded-lg bg-white/5 px-2 py-1.5 sm:mt-3 sm:px-3 sm:py-2"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id={`${formId}-title`} className="text-[11px] text-gray-400 sm:text-xs">
          Du {onBody(name)}
        </h3>
        <button
          type="button"
          onClick={(e) => {
            setEditing(!editing);
            // Im schmalen Infofeld liegt das Formular sonst unter dem Rand
            const section = e.currentTarget.closest('section');
            if (!editing)
              requestAnimationFrame(() => section?.scrollIntoView({ block: 'nearest' }));
          }}
          aria-expanded={editing}
          aria-controls={`${formId}-form`}
          className="shrink-0 rounded-md bg-blue-500/80 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-blue-300"
        >
          {editing ? 'Fertig' : showAge || showWeight ? 'Ändern' : 'Ausprobieren'}
        </button>
      </div>

      {editing && <YouForm id={`${formId}-form`} />}

      {(showAge || showWeight) && (
        <div className="mt-1 space-y-1 text-xs leading-snug sm:text-sm" aria-live="polite">
          {showAge && <AgeLine id={id} name={name} birthMs={birthMs} periodDays={periodDays} />}
          {showWeight && <WeightLine id={id} kg={weightKg} gravity={gravity} />}
        </div>
      )}
      {!showAge && !showWeight && !editing && (
        <p className="mt-1 text-xs text-gray-300 sm:text-sm">
          {periodDays === undefined
            ? 'Wie viel würdest du hier wiegen?'
            : gravity === undefined
              ? 'Wie alt wärst du hier?'
              : 'Wie alt wärst du hier, und wie viel würdest du wiegen?'}
        </p>
      )}
    </section>
  );
}

function AgeLine({
  id,
  name,
  birthMs,
  periodDays,
}: {
  id: string;
  name: string;
  birthMs: number;
  periodDays: number;
}) {
  const now = Date.now();
  if (birthMs > now) return <p>Dein Geburtstag liegt in der Zukunft.</p>;
  const { years, next } =
    id === 'earth'
      ? earthAge(birthMs, now)
      : { years: ageOn(birthMs, now, periodDays), next: nextBirthday(birthMs, now, periodDays) };
  const shown = id === 'earth' ? number(years, 0) : number(years, years < 10 ? 2 : 1);
  const nextDate = formatDate(new Date(next.ms));
  return (
    <>
      <p>
        Du bist hier <strong>{`${shown} ${yearWord(name, shown === '1' ? 1 : 2)}`}</strong> alt.
      </p>
      <p className="text-gray-300">
        {next.count === 1
          ? `Dein erster ${name === 'Erde' ? 'Erd' : name}geburtstag: ${nextDate}`
          : `Dein ${next.count}. ${name === 'Erde' ? 'Erd' : name}geburtstag: ${nextDate}`}
      </p>
    </>
  );
}

function WeightLine({ id, kg, gravity }: { id: string; kg: number; gravity: number }) {
  const weight = weightOn(kg, gravity);
  const shown = `${number(weight, weight < 10 ? 1 : 0)} kg`;
  return (
    <>
      <p>
        Die Waage zeigt <strong>{shown}</strong>
        {id === 'earth' ? '.' : ` statt ${number(kg, 1)} kg.`}
      </p>
      {GAS_GIANTS.has(id) && (
        <p className="text-[11px] text-gray-400 sm:text-xs">
          Gemessen in der Höhe, in der der Luftdruck so groß ist wie auf der Erde. Festen Boden gibt
          es dort nicht.
        </p>
      )}
      {id === 'sun' && (
        <p className="text-[11px] text-gray-400 sm:text-xs">
          An der sichtbaren Oberfläche, bei rund 5.500 °C.
        </p>
      )}
    </>
  );
}

function YouForm({ id }: { id: string }) {
  const you = useSim((s) => s.you);
  const setYou = useSim((s) => s.setYou);
  const birthdayId = useId();
  const weightId = useId();
  const today = toDateInputValue(new Date());
  return (
    <div id={id} className="mt-2 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <label htmlFor={birthdayId} className="text-[11px] text-gray-400 sm:text-xs">
          Geburtstag
          <input
            id={birthdayId}
            type="date"
            min="1900-01-01"
            max={today}
            value={you.birthday ?? ''}
            onChange={(e) => setYou({ birthday: e.target.value || null })}
            className="mt-0.5 block w-full rounded-md bg-white/10 px-2 py-1 text-sm text-white scheme-dark focus-visible:outline-2 focus-visible:outline-blue-400"
          />
        </label>
        <label htmlFor={weightId} className="text-[11px] text-gray-400 sm:text-xs">
          Gewicht in kg
          <input
            id={weightId}
            type="number"
            inputMode="decimal"
            min={1}
            max={500}
            step={0.1}
            value={you.weightKg ?? ''}
            onChange={(e) => {
              const value = e.target.valueAsNumber;
              setYou({ weightKg: Number.isFinite(value) && value > 0 ? value : null });
            }}
            className="mt-0.5 block w-full rounded-md bg-white/10 px-2 py-1 text-sm text-white focus-visible:outline-2 focus-visible:outline-blue-400"
          />
        </label>
      </div>
      <p className="text-[11px] text-gray-500">Bleibt nur in diesem Browser.</p>
    </div>
  );
}
