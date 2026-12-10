import { Bloom, EffectComposer, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useSim } from '../store';

/** Leuchten der Sonne. Auf schwachen Geräten (Qualität `low`) abgeschaltet. */
export function Effects() {
  const quality = useSim((s) => s.quality);
  if (quality !== 'high') return null;
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={1.2} luminanceThreshold={1} luminanceSmoothing={0.2} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
