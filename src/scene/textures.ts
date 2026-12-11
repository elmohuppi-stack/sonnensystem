import { useTexture } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { SRGBColorSpace, type Texture } from 'three';

/** Texturen liegen in public/textures/; relativ, damit es auch in Science & Fun unter apps/sonnensystem/ klappt. */
export function textureUrl(file: string): string {
  return `${import.meta.env.BASE_URL}textures/${file}`;
}

/** Lädt eine Farbtextur (sRGB) mit bestmöglicher anisotroper Filterung. */
export function useColorTexture(file: string): Texture {
  const gl = useThree((s) => s.gl);
  return useTexture(textureUrl(file), (texture) => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  });
}
