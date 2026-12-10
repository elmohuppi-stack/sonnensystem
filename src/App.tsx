import { useEffect } from 'react';
import { planets, TEXTURE_CREDIT } from './data/bodies';
import { SolarCanvas } from './scene/SolarCanvas';
import { useSim } from './store';
import { Controls } from './ui/Controls';
import { InfoPanel } from './ui/InfoPanel';
import { LoadingOverlay } from './ui/LoadingOverlay';
import { PlanetList } from './ui/PlanetList';

const SAMMLUNG = {
  uebersicht: '../../index.html',
  impressum: 'https://elmarhepp.de/impressum',
  datenschutz: '../../datenschutz.html',
} as const;

export default function App() {
  const playing = useSim((s) => s.playing);
  const speed = useSim((s) => s.speed);
  const selectedId = useSim((s) => s.selectedId);
  const { togglePlaying, setSpeed, select } = useSim.getState();
  const selected = planets.find((p) => p.id === selectedId) ?? null;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') useSim.getState().select(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0a0a1a] text-white">
      <header className="relative z-10 bg-linear-to-b from-[#0f0f2e] to-transparent px-4 py-3 text-center md:py-4">
        {/* Pflichtlinks der Spielesammlung (games.elmarhepp.de), Pfade relativ zu games/sonnensystem/ */}
        <nav
          aria-label="Spielesammlung"
          className="mb-1 flex justify-between text-[11px] text-gray-500 md:absolute md:inset-x-4 md:top-2 md:mb-0"
        >
          <a href={SAMMLUNG.uebersicht} className="hover:text-gray-300">
            ← Alle Spiele
          </a>
          <span>
            <a href={SAMMLUNG.impressum} className="hover:text-gray-300">
              Impressum
            </a>
            {' · '}
            <a href={SAMMLUNG.datenschutz} className="hover:text-gray-300">
              Datenschutz
            </a>
          </span>
        </nav>
        <h1 className="bg-linear-to-r from-yellow-300 via-orange-300 to-blue-400 bg-clip-text text-xl font-bold sm:text-2xl text-transparent md:text-3xl">
          Interaktives Sonnensystem
        </h1>
        <p className="mt-1 text-xs text-gray-400 md:text-sm">
          <span className="hidden sm:inline">
            Klicke auf einen Planeten · Ziehen dreht, Mausrad zoomt ·{' '}
          </span>
          Abstände und Größen nicht maßstabsgetreu
        </p>
      </header>

      <main className="relative flex-1">
        <div
          className="absolute inset-0"
          role="img"
          aria-label="3D-Ansicht des Sonnensystems. Planeten lassen sich auch über die Planetenliste auswählen."
        >
          <SolarCanvas />
        </div>
        <LoadingOverlay />

        <PlanetList planets={planets} selectedId={selectedId} onSelect={select} />

        {selected && <InfoPanel planet={selected} onClose={() => select(null)} />}

        <Controls
          playing={playing}
          onTogglePlaying={togglePlaying}
          speed={speed}
          onSpeedChange={setSpeed}
        />

        <p className="absolute right-3 bottom-2 z-10 hidden text-[10px] text-gray-500 lg:block">
          Texturen:{' '}
          <a href={TEXTURE_CREDIT.url} className="underline hover:text-gray-300">
            {TEXTURE_CREDIT.name}
          </a>
          ,{' '}
          <a href={TEXTURE_CREDIT.licenseUrl} className="underline hover:text-gray-300">
            {TEXTURE_CREDIT.license}
          </a>
        </p>
      </main>
    </div>
  );
}
