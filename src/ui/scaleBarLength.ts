/**
 * Länge der Maßstabsleiste: ein runder Wert (1, 2 oder 5 mal eine Zehnerpotenz) in
 * Kilometern, AE oder Lichtjahren, je nachdem, was gerade zu sehen ist.
 */
import { AU_KM } from '../data/bodies';
import { AU_PER_LY } from '../scene/layout';
import { number } from './format';

export interface ScaleBarLength {
  /** Länge der Leiste in Pixeln. */
  px: number;
  label: string;
}

/** Größter runder Wert (1, 2, 5 · 10^k), der nicht größer als `max` ist. */
export function niceBelow(max: number): number {
  const power = 10 ** Math.floor(Math.log10(max));
  for (const step of [5, 2, 1]) {
    if (step * power <= max) return step * power;
  }
  return power;
}

function kmLabel(km: number): string {
  if (km >= 1e6) return `${number(km / 1e6, 0)} Mio. km`;
  return `${number(km, 0)} km`;
}

function lyLabel(ly: number): string {
  if (ly >= 1e6) return `${number(ly / 1e6, 2)} Mio. Lichtjahre`;
  return `${number(ly, 2)} ${ly === 1 ? 'Lichtjahr' : 'Lichtjahre'}`;
}

/**
 * Leiste für `auPerPx` AE pro Pixel, höchstens `maxPx` lang. Bis 0,1 AE in Kilometern,
 * bis 2.000 AE in AE, darüber in Lichtjahren.
 */
export function scaleBarLength(auPerPx: number, maxPx = 120): ScaleBarLength {
  const maxAu = auPerPx * maxPx;
  if (maxAu < 0.1) {
    const km = niceBelow(maxAu * AU_KM);
    return { px: km / AU_KM / auPerPx, label: kmLabel(km) };
  }
  if (maxAu < 2000) {
    const au = niceBelow(maxAu);
    return { px: au / auPerPx, label: `${number(au, 2)} AE` };
  }
  const ly = niceBelow(maxAu / AU_PER_LY);
  return { px: (ly * AU_PER_LY) / auPerPx, label: lyLabel(ly) };
}
