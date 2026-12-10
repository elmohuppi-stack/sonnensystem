import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { EquirectangularReflectionMapping } from 'three';
import { MILKY_WAY_TEXTURE } from '../data/bodies';
import { useColorTexture } from './textures';

/** Milchstraße als Hintergrund, unendlich weit weg. */
export function Starfield() {
  const texture = useColorTexture(MILKY_WAY_TEXTURE);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    texture.mapping = EquirectangularReflectionMapping;
    scene.background = texture;
    scene.backgroundIntensity = 0.5;
    return () => {
      scene.background = null;
    };
  }, [texture, scene]);

  return null;
}
