import type { Ref } from 'react';
import type { MeshStandardMaterial } from 'three';
import { useColorTexture } from './textures';

interface SurfaceProps {
  ref?: Ref<MeshStandardMaterial>;
  /** Ohne Textur: einfarbig in `color`. */
  texture?: string;
  color: string;
  /** Für Körper, die ein- und ausblenden. */
  transparent?: boolean;
}

/** Matte Oberfläche eines Körpers, mit Karte oder einfarbig. */
export function Surface({ ref, texture, color, transparent = false }: SurfaceProps) {
  return texture ? (
    <TexturedSurface ref={ref} texture={texture} transparent={transparent} />
  ) : (
    <meshStandardMaterial
      ref={ref}
      color={color}
      roughness={1}
      metalness={0}
      transparent={transparent}
    />
  );
}

function TexturedSurface({
  ref,
  texture,
  transparent,
}: {
  ref?: Ref<MeshStandardMaterial>;
  texture: string;
  transparent: boolean;
}) {
  const map = useColorTexture(texture);
  return (
    <meshStandardMaterial
      ref={ref}
      map={map}
      roughness={1}
      metalness={0}
      transparent={transparent}
    />
  );
}
