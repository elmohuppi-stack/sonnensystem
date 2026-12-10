import { useEffect, useState } from 'react';
import { world } from '../scene/world';
import { beamFraction, lightSeconds } from '../sim/light';
import { beamClock, useSim } from '../store';
import { formatDuration } from './format';

/** Wahl der Geschwindigkeit; 1 ist echte Lichtgeschwindigkeit. */
const SPEEDS = [1, 10, 100] as const;

interface Progress {
  distanceAu: number;
  elapsed: number;
  arrived: boolean;
}

function distanceAu(id: string): number {
  const au = world.bodies.get(id)?.au;
  return au ? Math.hypot(au.x, au.y, au.z) : 0;
}

/** Liest Abstand und Fortschritt viermal pro Sekunde; die Szene schreibt sie jedes Frame. */
function useProgress(id: string, active: boolean): Progress {
  const read = (): Progress =>
    active
      ? {
          distanceAu: beamClock.distanceAu || distanceAu(id),
          elapsed: beamClock.elapsed,
          arrived: beamClock.arrivedAtMs !== null,
        }
      : { distanceAu: distanceAu(id), elapsed: 0, arrived: false };
  const [progress, setProgress] = useState(read);
  // biome-ignore lint/correctness/useExhaustiveDependencies: read hängt nur von id und active ab
  useEffect(() => {
    setProgress(read());
    const timer = setInterval(() => setProgress(read()), 250);
    return () => clearInterval(timer);
  }, [id, active]);
  return progress;
}

const BUTTON =
  'rounded-md px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-300';

/**
 * Lichtlaufzeit von der Sonne zum Körper. „Losschicken“ startet einen Lichtstrahl, der
 * in echter Zeit läuft; schneller geht es nur ausdrücklich, mit 10 oder 100.
 */
export function LightRow({ id }: { id: string }) {
  const beam = useSim((s) => s.beam);
  const { startBeam, setBeamSpeed, stopBeam } = useSim.getState();
  const active = beam?.targetId === id;
  const { distanceAu: au, elapsed, arrived } = useProgress(id, active);
  if (au <= 0) return null;
  const total = lightSeconds(au);
  const fraction = active ? beamFraction(elapsed, au) : 0;

  return (
    <div className="col-span-3 rounded-lg bg-white/5 px-2 py-1.5 sm:col-span-2 sm:px-3 sm:py-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <dt className="text-[11px] text-gray-400 sm:text-xs">
            {!active ? 'Licht von der Sonne' : arrived ? 'Licht angekommen' : 'Licht unterwegs'}
          </dt>
          <dd className="text-xs font-medium sm:text-sm">
            {!active
              ? formatDuration(total)
              : arrived
                ? `nach ${formatDuration(total)}`
                : `${formatDuration(elapsed)} von ${formatDuration(total)}`}
          </dd>
        </div>
        {active ? (
          <button
            type="button"
            onClick={stopBeam}
            className={`${BUTTON} shrink-0 bg-white/10 hover:bg-white/20`}
          >
            Stopp
          </button>
        ) : (
          <button
            type="button"
            onClick={() => startBeam(id)}
            title="Ein Lichtstrahl läuft mit Lichtgeschwindigkeit von der Sonne hierher, in echter Zeit"
            className={`${BUTTON} shrink-0 bg-blue-500/80 text-white hover:bg-blue-500`}
          >
            Losschicken
          </button>
        )}
      </div>
      {active && beam && (
        <div className="mt-1.5 flex items-center gap-2">
          <div
            role="progressbar"
            aria-label="Weg des Lichts"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(fraction * 100)}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"
          >
            <div className="h-full bg-amber-300" style={{ width: `${fraction * 100}%` }} />
          </div>
          <fieldset className="flex gap-1">
            <legend className="sr-only">Geschwindigkeit des Lichts</legend>
            {SPEEDS.map((speed) => (
              <button
                type="button"
                key={speed}
                onClick={() => setBeamSpeed(speed)}
                aria-pressed={beam.speed === speed}
                title={speed === 1 ? 'Echte Lichtgeschwindigkeit' : `${speed}-mal so schnell`}
                className={`${BUTTON} ${
                  beam.speed === speed
                    ? 'bg-amber-500/30 text-amber-200'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                {speed === 1 ? 'echt' : `${speed}×`}
              </button>
            ))}
          </fieldset>
        </div>
      )}
    </div>
  );
}
