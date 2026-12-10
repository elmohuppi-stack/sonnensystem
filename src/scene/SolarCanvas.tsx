import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { planets } from '../data/bodies';
import { moons } from '../data/moons';
import { probes } from '../data/outer';
import { smallBodies } from '../data/smallBodies';
import { useSim } from '../store';
import { Belts } from './Belts';
import { CameraRig } from './CameraRig';
import { CometTail } from './CometTail';
import { Effects } from './Effects';
import { Heliosphere } from './Heliosphere';
import { LightBeam } from './LightBeam';
import { LocalGroup } from './LocalGroup';
import { MilkyWay } from './MilkyWay';
import { Moon } from './Moon';
import { MoonOrbit } from './MoonOrbit';
import { NearStars } from './NearStars';
import { OortCloud } from './OortCloud';
import { Orbit } from './Orbit';
import { Planet } from './Planet';
import { PlanetNine } from './PlanetNine';
import { Probe } from './Probe';
import { SightLines } from './SightLines';
import { SimClock } from './SimClock';
import { Starfield } from './Starfield';
import { Sun } from './Sun';

export function SolarCanvas() {
  const quality = useSim((s) => s.quality);
  const setQuality = useSim((s) => s.setQuality);
  const select = useSim((s) => s.select);

  return (
    <Canvas
      dpr={quality === 'high' ? [1, 2] : 1}
      // Bei echten Größen geht die Kamera bis auf Millionstel Einheiten an Phobos heran,
      // die Nachbarsterne reichen aber 30 Millionen Einheiten weit. Ein logarithmischer
      // Tiefenpuffer hält Vorder- und Hintergrund trotzdem auseinander.
      gl={{ logarithmicDepthBuffer: true }}
      camera={{ fov: 45, near: 1e-7, far: 1e15, position: [0, 70, 50] }}
      // Nur Klicks ins Leere der Leinwand; ein Klick auf einen Sternnamen (Html) läuft im
      // DOM bis hierher weiter und würde die Auswahl sonst gleich wieder löschen
      onPointerMissed={(event) => {
        if (event.target instanceof HTMLCanvasElement) select(null);
      }}
      fallback={<WebGLFallback />}
    >
      <PerformanceMonitor
        onDecline={() => setQuality('low')}
        onFallback={() => setQuality('low')}
        flipflops={3}
      />
      <SimClock />
      <ambientLight intensity={0.12} />
      <Suspense fallback={null}>
        <Starfield />
        <Sun />
        {planets.map((planet) => (
          <Planet key={planet.id} planet={planet} />
        ))}
        {smallBodies.map((body) => (
          <Planet key={body.id} planet={body} />
        ))}
        {moons.map((moon) => (
          <Moon key={moon.id} moon={moon} />
        ))}
      </Suspense>
      <Belts />
      {smallBodies
        .filter((body) => body.kind === 'comet')
        .map((body) => (
          <CometTail key={body.id} id={body.id} />
        ))}
      {planets.map((planet) => (
        <Orbit key={planet.id} planet={planet} />
      ))}
      {smallBodies.map((body) => (
        <Orbit key={body.id} planet={body} />
      ))}
      {moons.map((moon) => (
        <MoonOrbit key={moon.id} moon={moon} />
      ))}
      {probes.map((probe) => (
        <Probe key={probe.id} probe={probe} />
      ))}
      <Heliosphere />
      <PlanetNine />
      <OortCloud />
      <NearStars />
      <MilkyWay />
      <LocalGroup />
      <LightBeam />
      <SightLines />
      <CameraRig />
      <Effects />
    </Canvas>
  );
}

function WebGLFallback() {
  return (
    <div className="flex h-full items-center justify-center p-8 text-center text-gray-300">
      Dein Browser kann keine 3D-Grafik (WebGL) darstellen. Bitte versuche es mit einem aktuellen
      Browser.
    </div>
  );
}
