import type { Ref } from 'react';
import type { MeshStandardMaterial } from 'three';
import type { RingShadow } from './ringShadow';
import { useColorTexture } from './textures';

interface SurfaceProps {
  ref?: Ref<MeshStandardMaterial>;
  /** Ohne Textur: einfarbig in `color`. */
  texture?: string;
  color: string;
  /** Für Körper, die ein- und ausblenden. */
  transparent?: boolean;
  /** Schatten des eigenen Rings auf der Oberfläche. */
  ringShadow?: RingShadow | null;
}

/** Nur setzen, wenn es einen Ring gibt: three ruft onBeforeCompile immer auf. */
function shadowProps(ringShadow?: RingShadow | null) {
  return ringShadow
    ? { onBeforeCompile: ringShadow.onBeforeCompile, onBeforeRender: ringShadow.onBeforeRender }
    : {};
}

/** Matte Oberfläche eines Körpers, mit Karte oder einfarbig. */
export function Surface({ ref, texture, color, transparent = false, ringShadow }: SurfaceProps) {
  return texture ? (
    <TexturedSurface
      ref={ref}
      texture={texture}
      transparent={transparent}
      ringShadow={ringShadow}
    />
  ) : (
    <meshStandardMaterial
      ref={ref}
      color={color}
      roughness={1}
      metalness={0}
      transparent={transparent}
      {...shadowProps(ringShadow)}
    />
  );
}

function TexturedSurface({
  ref,
  texture,
  transparent,
  ringShadow,
}: {
  ref?: Ref<MeshStandardMaterial>;
  texture: string;
  transparent: boolean;
  ringShadow?: RingShadow | null;
}) {
  const map = useColorTexture(texture);
  return (
    <meshStandardMaterial
      ref={ref}
      map={map}
      roughness={1}
      metalness={0}
      transparent={transparent}
      {...shadowProps(ringShadow)}
    />
  );
}
