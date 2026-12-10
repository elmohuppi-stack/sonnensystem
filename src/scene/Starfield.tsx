import { useFrame, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { EquirectangularReflectionMapping } from 'three';
import { MILKY_WAY_TEXTURE } from '../data/bodies';
import { smoothstep } from './smoothstep';
import { useColorTexture } from './textures';
import { world } from './world';

const INTENSITY = 0.5;
/**
 * Zwischen diesen Abständen der Kamera von der Sonne (Lichtjahre) blendet das Panorama
 * aus: Es zeigt den Himmel von der Erde aus, draußen stehen die Sterne im Raum.
 */
const FADE_OUT_LY: readonly [number, number] = [1.5, 8];

/** Milchstraße als Hintergrund, unendlich weit weg; draußen zwischen den Sternen nicht mehr. */
export function Starfield() {
  const texture = useColorTexture(MILKY_WAY_TEXTURE);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    texture.mapping = EquirectangularReflectionMapping;
    scene.background = texture;
    scene.backgroundIntensity = INTENSITY;
    return () => {
      scene.background = null;
    };
  }, [texture, scene]);

  // Nach den Sternen (−0,4), die den Abstand zur Sonne für diesen Frame rechnen
  useFrame(() => {
    const fade = 1 - smoothstep(world.view.sunDistanceLy, FADE_OUT_LY[0], FADE_OUT_LY[1]);
    scene.backgroundIntensity = INTENSITY * fade;
  }, -0.3);

  return null;
}
