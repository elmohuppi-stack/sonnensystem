import { Canvas, useFrame } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { DoubleSide, type Mesh } from 'three';
import type { RingDisplay } from '../data/bodies';
import { type ComparableBody, compareLayout, type Placed } from '../ui/compare';
import { stripRingGeometry } from './Ring';
import { useColorTexture } from './textures';

const PAD = 12;
const GAP = 20;
/** Unter diesem Radius in Pixeln markiert ein Kreis, wo der Körper steht. */
const TINY_PX = 3;
/** Leicht von oben, damit Ringe als Ellipse zu sehen sind. */
const TILT = 0.42;

interface CompareViewProps {
  a: ComparableBody;
  b: ComparableBody;
  className?: string;
}

/**
 * Zwei Körper im selben Maßstab nebeneinander, in einer eigenen kleinen Szene. Die
 * Kamera ist orthografisch mit einer Einheit pro Pixel.
 */
export function CompareView({ a, b, className = '' }: CompareViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: el.clientWidth, height: el.clientHeight }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const placed = compareLayout(a, b, size.width, size.height, PAD, GAP);

  return (
    <div ref={box} className={`relative ${className}`}>
      <Canvas
        orthographic
        camera={{ position: [0, 0, 1000], zoom: 1, near: 1, far: 3000 }}
        dpr={[1, 2]}
        aria-hidden="true"
      >
        <ambientLight intensity={0.2} />
        <directionalLight position={[-2, 1.2, 3]} intensity={2.4} />
        {size.width > 0 && (
          <>
            <CompareBody key={`a-${a.id}`} body={a} placed={placed[0]} />
            <CompareBody key={`b-${b.id}`} body={b} placed={placed[1]} />
          </>
        )}
      </Canvas>
      {size.width > 0 &&
        placed.map(
          (p, k) =>
            p.r < TINY_PX && (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: genau zwei feste Plätze
                key={k}
                aria-hidden="true"
                className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-amber-200/80"
                style={{ left: size.width / 2 + p.x, top: size.height / 2 - p.y }}
              />
            ),
        )}
    </div>
  );
}

function CompareBody({ body, placed }: { body: ComparableBody; placed: Placed }) {
  const sphere = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (sphere.current) sphere.current.rotation.y += delta * 0.25;
  });
  const [ex, ey, polar] = body.shape ?? [1, 1, 1];
  // Kleinste Körper bleiben als Punkt sichtbar; der Kreis daneben zeigt, wo sie sind
  const r = Math.max(placed.r, 0.5);
  return (
    <group position={[placed.x, placed.y, 0]} scale={r} rotation={[TILT, 0, 0]}>
      <mesh ref={sphere} scale={[ex, polar, ey]}>
        <sphereGeometry args={[1, 64, 32]} />
        <Suspense fallback={<PlainMaterial body={body} />}>
          {body.texture ? (
            <TexturedMaterial file={body.texture} glows={body.glows} />
          ) : (
            <PlainMaterial body={body} />
          )}
        </Suspense>
      </mesh>
      {body.ring && <CompareRing ring={body.ring} />}
    </group>
  );
}

function PlainMaterial({ body }: { body: ComparableBody }) {
  return body.glows ? (
    <meshBasicMaterial color={body.color} />
  ) : (
    <meshStandardMaterial color={body.color} roughness={1} metalness={0} />
  );
}

function TexturedMaterial({ file, glows }: { file: string; glows?: boolean }) {
  const map = useColorTexture(file);
  return glows ? (
    <meshBasicMaterial map={map} />
  ) : (
    <meshStandardMaterial map={map} roughness={1} metalness={0} />
  );
}

function CompareRing({ ring }: { ring: RingDisplay }) {
  const geometry = useMemo(
    () => stripRingGeometry(ring.innerRadius, ring.outerRadius),
    [ring.innerRadius, ring.outerRadius],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      {ring.texture ? (
        <Suspense fallback={null}>
          <RingTexture file={ring.texture} />
        </Suspense>
      ) : (
        <meshBasicMaterial
          color={ring.color}
          transparent
          opacity={ring.opacity ?? 0.5}
          side={DoubleSide}
          depthWrite={false}
        />
      )}
    </mesh>
  );
}

function RingTexture({ file }: { file: string }) {
  const map = useColorTexture(file);
  return <meshBasicMaterial map={map} transparent side={DoubleSide} depthWrite={false} />;
}
