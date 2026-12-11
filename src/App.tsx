import { useEffect } from 'react';
import { initSound } from './audio/sound';
import { PLUTO_TEXTURE_CREDIT, planets, TEXTURE_CREDIT } from './data/bodies';
import { MCCONNACHIE_CREDIT } from './data/localGroupInfo';
import { USGS_TEXTURE_CREDIT } from './data/moons';
import { featureById, features } from './data/outer';
import { DAWN_TEXTURE_CREDIT, smallBodies } from './data/smallBodies';
import { SOUND_CREDIT } from './data/sounds';
import { HYG_CREDIT } from './data/stars';
import { sunInfo } from './data/sunInfo';
import { findBody, type ScaleMode } from './scene/layout';
import { SolarCanvas } from './scene/SolarCanvas';
import { useSim } from './store';
import { ComparePanel } from './ui/ComparePanel';
import { Controls } from './ui/Controls';
import { EventsPanel } from './ui/EventsPanel';
import { GalaxyNote } from './ui/GalaxyNote';
import { InfoPanel } from './ui/InfoPanel';
import { LoadingOverlay } from './ui/LoadingOverlay';
import { PlanetList } from './ui/PlanetList';
import { ScaleBar } from './ui/ScaleBar';
import { ScaleSwitch } from './ui/ScaleSwitch';
import { Search } from './ui/Search';
import { StageSwitch } from './ui/StageSwitch';
import { TourPanel } from './ui/TourPanel';

const SAMMLUNG = {
  uebersicht: '../../index.html',
  impressum: 'https://elmarhepp.de/impressum',
  datenschutz: '../../datenschutz.html',
} as const;

/**
 * Planeten, Zwergplaneten und Asteroiden nach Sonnenabstand, für die Liste. Kometen
 * stehen am Ende: Ihre mittlere Entfernung sagt wenig, Halley pendelt zwischen der
 * Venus- und der Neptunbahn.
 */
const LISTED = [...planets, ...smallBodies].sort(
  (a, b) =>
    Number(a.kind === 'comet') - Number(b.kind === 'comet') ||
    a.distanceFromSunMioKm - b.distanceFromSunMioKm,
);

const SCALE_NOTE: Record<ScaleMode, string> = {
  schoen: 'Abstände gestaucht, Planeten vergrößert',
  abstand: 'Echte Abstände, Planeten vergrößert',
  echt: 'Abstände und Größen maßstabsgetreu',
};

export default function App() {
  const selectedId = useSim((s) => s.selectedId);
  const scaleMode = useSim((s) => s.scaleMode);
  const eventsOpen = useSim((s) => s.eventsOpen);
  const tourStop = useSim((s) => s.tourStop);
  const comparison = useSim((s) => s.comparison);
  const { select, setScaleMode } = useSim.getState();
  const selected = selectedId ? (findBody(selectedId) ?? featureById.get(selectedId)) : undefined;

  useEffect(initSound, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Erst Tour, Ereignisliste oder Vergleich schließen, dann die Auswahl
      const s = useSim.getState();
      if (s.tourStop !== null) s.endTour();
      else if (s.eventsOpen) s.setEventsOpen(false);
      else if (s.comparison) s.setComparison(null);
      else s.select(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#0a0a1a] text-white">
      <header className="relative z-10 bg-linear-to-b from-[#0f0f2e] to-transparent px-4 py-3 text-center md:py-4">
        {/* Pflichtlinks von Science & Fun (science.elmarhepp.de), Pfade relativ zu apps/sonnensystem/ */}
        <nav
          aria-label="Science & Fun"
          className="mb-1 flex justify-between text-[11px] text-gray-500 md:absolute md:inset-x-4 md:top-2 md:mb-0"
        >
          <a href={SAMMLUNG.uebersicht} className="hover:text-gray-300">
            ← Science & Fun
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
            Klicke auf einen Planeten oder suche mit / · Ziehen dreht, Mausrad zoomt ·{' '}
          </span>
          {SCALE_NOTE[scaleMode]}
        </p>
      </header>

      <main className="relative flex-1">
        <div
          className="absolute inset-0"
          role="img"
          aria-label="3D-Ansicht des Sonnensystems. Planeten, Monde und Kometen lassen sich auch über die Liste oder die Suche auswählen."
        >
          <SolarCanvas />
        </div>
        <LoadingOverlay />

        {/* Handy: Liste oben, darunter Maßstab und Suche nebeneinander. Breit: Suche,
            Liste und Maßstab untereinander. */}
        <div className="absolute inset-x-2 top-2 z-10 flex flex-wrap items-start gap-1.5 md:inset-x-auto md:top-4 md:left-4 md:w-56 md:flex-col md:flex-nowrap md:gap-2">
          <Search
            onSelect={select}
            className="order-3 min-w-0 flex-1 md:order-1 md:w-full md:flex-none"
          />
          <div className="order-1 w-full md:order-2">
            <PlanetList
              planets={LISTED}
              beyond={features}
              star={sunInfo}
              selectedId={selectedId}
              onSelect={select}
            />
          </div>
          <div className="order-2 md:order-3">
            <ScaleSwitch mode={scaleMode} onChange={setScaleMode} />
          </div>
          <div className="order-4 w-full md:w-auto">
            <StageSwitch />
          </div>
          {/* Handy: unter der Stufenwahl, damit er die Sonne nicht verdeckt */}
          <GalaxyNote className="order-5 md:hidden" />
        </div>

        {/* Tour, Ereignisliste und Vergleich nehmen den Platz des Infofelds ein */}
        {tourStop !== null ? (
          <TourPanel index={tourStop} />
        ) : eventsOpen ? (
          <EventsPanel />
        ) : comparison ? (
          <ComparePanel comparison={comparison} />
        ) : (
          selected && <InfoPanel body={selected} onClose={() => select(null)} />
        )}

        <ScaleBar />
        <GalaxyNote className="absolute top-2 left-1/2 z-10 hidden -translate-x-1/2 md:block" />
        <Controls />
      </main>

      {/* Eigene Zeile unter der Szene, damit die Quellen nie unter der Zeitleiste liegen */}
      <footer className="hidden shrink-0 px-3 pt-0.5 pb-1 text-right text-[10px] text-gray-500 lg:block">
        Texturen:{' '}
        <a href={TEXTURE_CREDIT.url} className="underline hover:text-gray-300">
          {TEXTURE_CREDIT.name}
        </a>
        ,{' '}
        <a href={TEXTURE_CREDIT.licenseUrl} className="underline hover:text-gray-300">
          {TEXTURE_CREDIT.license}
        </a>
        {' · Pluto, Charon: '}
        <a href={PLUTO_TEXTURE_CREDIT.url} className="underline hover:text-gray-300">
          {PLUTO_TEXTURE_CREDIT.name}
        </a>
        {' · Monde: '}
        <a href={USGS_TEXTURE_CREDIT.url} className="underline hover:text-gray-300">
          {USGS_TEXTURE_CREDIT.name}
        </a>
        {' · Ceres, Vesta: '}
        <a href={DAWN_TEXTURE_CREDIT.url} className="underline hover:text-gray-300">
          NASA/Dawn
        </a>
        {' · Klänge: '}
        <a href={SOUND_CREDIT.url} className="underline hover:text-gray-300">
          {SOUND_CREDIT.name}
        </a>
        {' · Sterne: '}
        <a href={HYG_CREDIT.url} className="underline hover:text-gray-300">
          HYG
        </a>
        ,{' '}
        <a href={HYG_CREDIT.licenseUrl} className="underline hover:text-gray-300">
          {HYG_CREDIT.license}
        </a>
        {' · Galaxien: '}
        <a href={MCCONNACHIE_CREDIT.url} className="underline hover:text-gray-300">
          {MCCONNACHIE_CREDIT.name}
        </a>
      </footer>
    </div>
  );
}
