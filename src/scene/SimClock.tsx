import { useFrame } from '@react-three/fiber';
import { advanceDays } from '../sim/clock';
import { simTime, useSim } from '../store';

/** Rechnet die Simulationszeit weiter, vor allen anderen Frame-Callbacks. */
export function SimClock() {
  useFrame((_, delta) => {
    const { playing, speed } = useSim.getState();
    if (playing) simTime.days = advanceDays(simTime.days, delta * 1000, speed);
  }, -2);
  return null;
}
