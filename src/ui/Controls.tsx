import { type ReactNode, useEffect, useId, useRef } from 'react';
import {
  MAX_UT,
  MIN_UT,
  msFromUt,
  RATE_PRESETS,
  rateFromSlider,
  sliderFromRate,
  utFromMs,
} from '../sim/clock';
import { jumpTo, simTime, useSim } from '../store';
import { formatRate, formatRelative, formatTime, toDateInputValue } from './format';

const MIN_DATE = toDateInputValue(new Date(msFromUt(MIN_UT)));
const MAX_DATE = toDateInputValue(new Date(msFromUt(MAX_UT)));

const BUTTON =
  'flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-blue-400';

/** Datum und Wiedergabe. Die Leiste meldet ihre Höhe, damit das Infofeld darüber passt. */
export function Controls() {
  const playing = useSim((s) => s.playing);
  const rate = useSim((s) => s.rate);
  const reverse = useSim((s) => s.reverse);
  const trueSpin = useSim((s) => s.trueSpin);
  const eventsOpen = useSim((s) => s.eventsOpen);
  const touring = useSim((s) => s.tourStop !== null);
  const soundOn = useSim((s) => s.soundOn);
  const {
    togglePlaying,
    setRate,
    toggleReverse,
    toggleTrueSpin,
    setEventsOpen,
    startTour,
    endTour,
    toggleSound,
  } = useSim.getState();
  const sliderId = useId();
  const dateId = useId();
  const panel = useRef<HTMLFieldSetElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const relative = useRef<HTMLSpanElement>(null);

  // Datum, Uhrzeit und Abstand zu heute ändern sich jedes Frame. Sie werden direkt ins
  // DOM geschrieben, nur wenn sich der Text ändert, statt React neu rendern zu lassen.
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const date = new Date(msFromUt(simTime.ut));
      const input = dateInput.current;
      // Nicht überschreiben, während jemand ein Datum eintippt
      if (input && document.activeElement !== input) {
        const value = toDateInputValue(date);
        if (input.value !== value) input.value = value;
      }
      setText(time.current, formatTime(date));
      setText(relative.current, formatRelative(simTime.ut - utFromMs(Date.now())));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--controls-h', `${el.offsetHeight}px`);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onDateChange = (value: string) => {
    const [y, m, d] = value.split('-').map(Number);
    if (!y || !m || !d) return;
    // Uhrzeit beibehalten, nur den Tag wechseln
    const next = new Date(msFromUt(simTime.ut));
    next.setFullYear(y, m - 1, d);
    jumpTo(utFromMs(next.getTime()));
  };

  return (
    <fieldset
      ref={panel}
      className="absolute bottom-3 left-1/2 z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-col md:left-[calc(50%+8.5rem)] md:max-w-[calc(100%-19rem)] xl:left-1/2 xl:max-w-[calc(100%-1rem)] items-center gap-2 rounded-3xl border border-white/10 bg-black/60 px-3 py-2.5 backdrop-blur-md md:bottom-4 md:px-5 md:py-3"
    >
      <legend className="sr-only">Zeit</legend>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <label htmlFor={dateId} className="sr-only">
          Datum
        </label>
        <input
          ref={dateInput}
          id={dateId}
          type="date"
          min={MIN_DATE}
          max={MAX_DATE}
          onChange={(e) => onDateChange(e.target.value)}
          className="rounded-md bg-white/10 px-2 py-1 font-mono text-sm text-white scheme-dark focus-visible:outline-2 focus-visible:outline-blue-400"
        />
        <span ref={time} className="font-mono text-xs text-gray-400" />
        <span ref={relative} className="text-xs text-blue-300" />
        <button
          type="button"
          onClick={() => jumpTo(utFromMs(Date.now()))}
          title="Zum heutigen Datum springen"
          className="rounded-md bg-white/10 px-2 py-1 text-xs transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          Jetzt
        </button>
        <button
          type="button"
          onClick={() => setEventsOpen(!eventsOpen)}
          aria-pressed={eventsOpen}
          title="Kommende Finsternisse, Konjunktionen und Planetenparaden"
          className={`rounded-md px-2 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
            eventsOpen ? 'bg-blue-500/40 text-blue-100' : 'bg-white/10 hover:bg-white/20'
          }`}
        >
          Ereignisse
        </button>
        <button
          type="button"
          onClick={touring ? endTour : startTour}
          aria-pressed={touring}
          title="Geführte Tour von der Sonne bis Pluto"
          className={`rounded-md px-2 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
            touring ? 'bg-amber-500/40 text-amber-100' : 'bg-white/10 hover:bg-white/20'
          }`}
        >
          Tour
        </button>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label="Ton"
          title={
            soundOn
              ? 'Ton aus'
              : 'Ton an: leiser Hintergrundklang, dazu echte Aufnahmen von Raumsonden'
          }
          className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
            soundOn ? 'bg-blue-500/40 text-blue-100' : 'bg-white/10 hover:bg-white/20'
          }`}
        >
          <Icon>
            <path d="M4 9v6h4l5 4V5L8 9z" />
            {soundOn ? (
              <path
                d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M16 9l6 6M22 9l-6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </Icon>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={toggleReverse}
            aria-pressed={reverse}
            aria-label="Rückwärts"
            title={reverse ? 'Zeit läuft rückwärts' : 'Zeit rückwärts laufen lassen'}
            className={`${BUTTON} ${reverse ? 'bg-blue-500/40 text-blue-100' : 'bg-white/10 hover:bg-white/20'}`}
          >
            <Icon>
              <path d="M11 6v12L3 12zM21 6v12l-8-6z" />
            </Icon>
          </button>
          <button
            type="button"
            onClick={togglePlaying}
            aria-label={playing ? 'Anhalten' : 'Abspielen'}
            title={playing ? 'Anhalten' : 'Abspielen'}
            className={`${BUTTON} bg-white/10 hover:bg-white/20`}
          >
            {playing ? (
              <Icon>
                <rect x="6" y="4" width="4" height="16" rx="1" />
                <rect x="14" y="4" width="4" height="16" rx="1" />
              </Icon>
            ) : (
              <Icon>
                <path d={reverse ? 'M16 5v14L5 12z' : 'M8 5v14l11-7z'} />
              </Icon>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor={sliderId} className="sr-only text-xs text-gray-400 sm:not-sr-only">
            Tempo
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={1}
            step={0.001}
            value={sliderFromRate(rate)}
            onChange={(e) => setRate(rateFromSlider(Number(e.target.value)))}
            aria-valuetext={formatRate(rate)}
            className="speed-slider w-24 sm:w-28"
          />
          <output htmlFor={sliderId} className="w-20 font-mono text-xs text-blue-300">
            {formatRate(rate)}
          </output>
        </div>

        <div className="flex flex-wrap justify-center gap-1">
          {RATE_PRESETS.map((preset) => {
            const active = Math.abs(rate - preset) / preset < 0.02;
            return (
              <button
                type="button"
                key={preset}
                onClick={() => setRate(preset)}
                aria-pressed={active}
                className={`rounded-md px-2 py-1 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
                  active
                    ? 'bg-blue-500/40 text-blue-200'
                    : 'bg-white/5 text-gray-400 hover:bg-white/10'
                }`}
              >
                {formatRate(preset)}
              </button>
            );
          })}
          <button
            type="button"
            onClick={toggleTrueSpin}
            aria-pressed={trueSpin}
            title={
              trueSpin
                ? 'Jeder Körper dreht sich mit dem echten Winkel. Bei schnellem Zeitraffer flimmert das.'
                : 'Bei schnellem Zeitraffer drehen sich die Körper höchstens einmal in vier Sekunden. Einschalten für die echte Drehung.'
            }
            className={`ml-1 rounded-md px-2 py-1 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
              trueSpin
                ? 'bg-amber-500/30 text-amber-200'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            Echte Drehung
          </button>
        </div>
      </div>
    </fieldset>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

function setText(el: HTMLElement | null, text: string) {
  if (el && el.textContent !== text) el.textContent = text;
}
