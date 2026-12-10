import { useFrame } from '@react-three/fiber';
import { advanceUt, atLimit } from '../sim/clock';
import { signedRate, simTime, useSim } from '../store';
import { updateWorld } from './world';

/**
 * Rechnet Datum, Maßstab und Positionen weiter, vor allen anderen Frame-Callbacks.
 * Am Rand des erlaubten Zeitraums hält die Uhr an.
 */
export function SimClock() {
  useFrame((_, delta) => {
    const state = useSim.getState();
    const rate = signedRate(state);
    if (rate !== 0) {
      simTime.ut = advanceUt(simTime.ut, delta * 1000, rate);
      if (atLimit(simTime.ut, rate)) state.pause();
    }
    updateWorld(simTime.ut, state.scaleMode, performance.now());
  }, -2);
  return null;
}
