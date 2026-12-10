import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { planets } from '../data/bodies';
import { useSim } from '../store';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { Orbit } from './Orbit';
import { Planet } from './Planet';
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
      // Bei echten Größen geht die Kamera bis auf Tausendstel Einheiten an einen Planeten
      // heran, die Übersicht reicht aber über 1000 Einheiten. Ein logarithmischer
      // Tiefenpuffer hält Vorder- und Hintergrund trotzdem auseinander.
      gl={{ logarithmicDepthBuffer: true }}
      camera={{ fov: 45, near: 1e-5, far: 1e5, position: [0, 70, 50] }}
      onPointerMissed={() => select(null)}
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
      </Suspense>
      {planets.map((planet) => (
        <Orbit key={planet.id} planet={planet} />
      ))}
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
