import type { ScaleMode } from '../scene/layout';

const MODES: { mode: ScaleMode; label: string; hint: string }[] = [
  {
    mode: 'schoen',
    label: 'Schön',
    hint: 'Abstände gestaucht, Planeten stark vergrößert: alles auf einen Blick',
  },
  {
    mode: 'abstand',
    label: 'Echte Abstände',
    hint: 'Abstände maßstabsgetreu, Planeten noch vergrößert',
  },
  {
    mode: 'echt',
    label: 'Echte Größen',
    hint: 'Abstände und Größen maßstabsgetreu: Die Planeten sind winzige Punkte',
  },
];

interface ScaleSwitchProps {
  mode: ScaleMode;
  onChange: (mode: ScaleMode) => void;
}

export function ScaleSwitch({ mode, onChange }: ScaleSwitchProps) {
  return (
    <fieldset className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/50 p-1 backdrop-blur-md">
      <legend className="sr-only">Maßstab</legend>
      {MODES.map((m) => {
        const active = m.mode === mode;
        return (
          <button
            type="button"
            key={m.mode}
            onClick={() => onChange(m.mode)}
            aria-pressed={active}
            title={m.hint}
            className={`rounded-lg px-2 py-1 text-xs whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
              active ? 'bg-white/15 text-white' : 'text-gray-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            {m.label}
          </button>
        );
      })}
    </fieldset>
  );
}
