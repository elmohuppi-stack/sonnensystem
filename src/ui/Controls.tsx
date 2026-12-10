import { useId } from 'react';
import { DAYS_PER_SECOND_AT_1X, sliderFromSpeed, speedFromSlider } from '../sim/clock';
import { formatSpeed } from './format';

const PRESETS = [0.5, 1, 10, 100];

interface ControlsProps {
  playing: boolean;
  onTogglePlaying: () => void;
  speed: number;
  onSpeedChange: (speed: number) => void;
}

export function Controls({ playing, onTogglePlaying, speed, onSpeedChange }: ControlsProps) {
  const sliderId = useId();
  const secondsPerYear = Math.round(365.25 / DAYS_PER_SECOND_AT_1X);

  return (
    <fieldset className="absolute bottom-4 left-1/2 z-10 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-3xl border border-white/10 bg-black/60 px-4 py-3 backdrop-blur-md md:rounded-full md:px-5">
      <legend className="sr-only">Wiedergabe</legend>
      <button
        type="button"
        onClick={onTogglePlaying}
        aria-label={playing ? 'Anhalten' : 'Abspielen'}
        title={playing ? 'Anhalten' : 'Abspielen'}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-400"
      >
        {playing ? (
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      <div className="flex items-center gap-2">
        <label htmlFor={sliderId} className="sr-only text-xs text-gray-400 sm:not-sr-only">
          Geschwindigkeit
        </label>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={1}
          step={0.001}
          value={sliderFromSpeed(speed)}
          onChange={(e) => onSpeedChange(speedFromSlider(Number(e.target.value)))}
          aria-valuetext={formatSpeed(speed)}
          title={`Bei 1× dauert ein Erdjahr etwa ${secondsPerYear} Sekunden`}
          className="speed-slider w-24"
        />
        <output htmlFor={sliderId} className="w-12 font-mono text-xs text-blue-300">
          {formatSpeed(speed)}
        </output>
      </div>

      <div className="flex gap-1">
        {PRESETS.map((preset) => {
          const active = Math.abs(speed - preset) / preset < 0.02;
          return (
            <button
              type="button"
              key={preset}
              onClick={() => onSpeedChange(preset)}
              aria-pressed={active}
              className={`rounded-md px-2 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
                active
                  ? 'bg-blue-500/40 text-blue-200'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              {formatSpeed(preset)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
