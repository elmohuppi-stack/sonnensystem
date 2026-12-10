import { useEffect, useMemo } from 'react';
import { DoubleSide, RingGeometry, Vector3 } from 'three';
import type { RingDisplay } from '../data/bodies';
import { useColorTexture } from './textures';

interface RingProps {
  ring: RingDisplay;
  planetRadius: number;
}

/** Ring in der Äquatorebene. Die Textur ist ein Streifen von innen nach außen. */
export function Ring({ ring, planetRadius }: RingProps) {
  const geometry = useMemo(() => {
    const inner = planetRadius * ring.innerRadius;
    const outer = planetRadius * ring.outerRadius;
    const g = new RingGeometry(inner, outer, 128, 1);
    // Standard-UVs der RingGeometry sind kartesisch; der Streifen braucht den Abstand zur Mitte.
    const position = g.attributes.position;
    const uv = g.attributes.uv;
    const v = new Vector3();
    if (position && uv) {
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i);
        uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
      }
    }
    return g;
  }, [planetRadius, ring.innerRadius, ring.outerRadius]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      {/* Unbeleuchtet: Die Sonne steht in der Bahnebene und würde den Ring nur streifen. */}
      {ring.texture ? (
        <TexturedRingMaterial texture={ring.texture} />
      ) : (
        <meshBasicMaterial
          color={ring.color ?? 'white'}
          opacity={ring.opacity ?? 0.5}
          transparent
          side={DoubleSide}
          depthWrite={false}
        />
      )}
    </mesh>
  );
}

function TexturedRingMaterial({ texture }: { texture: string }) {
  const map = useColorTexture(texture);
  return <meshBasicMaterial map={map} transparent side={DoubleSide} depthWrite={false} />;
}
