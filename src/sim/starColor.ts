/**
 * Farbe eines Sterns aus seinem Farbindex B-V: erst die Temperatur (Ballesteros 2012),
 * dann die Farbe eines schwarzen Körpers dieser Temperatur (Näherung nach Tanner
 * Helland). Heiße Sterne sind bläulich weiß, die Sonne gelblich weiß, Rote Zwerge orange.
 */

/** Oberflächentemperatur in Kelvin. */
export function temperatureFromBv(bv: number): number {
  const b = Math.min(Math.max(bv, -0.4), 2.0);
  return 4600 * (1 / (0.92 * b + 1.7) + 1 / (0.92 * b + 0.62));
}

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);

/** RGB 0 … 1 für eine Temperatur von 1.000 bis 40.000 K. */
export function rgbFromTemperature(kelvin: number): [number, number, number] {
  const t = Math.min(Math.max(kelvin, 1000), 40_000) / 100;
  const r = t <= 66 ? 1 : clamp01((329.698727446 * (t - 60) ** -0.1332047592) / 255);
  const g =
    t <= 66
      ? clamp01((99.4708025861 * Math.log(t) - 161.1195681661) / 255)
      : clamp01((288.1221695283 * (t - 60) ** -0.0755148492) / 255);
  const b =
    t >= 66 ? 1 : t <= 19 ? 0 : clamp01((138.5177312231 * Math.log(t - 10) - 305.0447927307) / 255);
  return [r, g, b];
}

export function starRgb(bv: number): [number, number, number] {
  return rgbFromTemperature(temperatureFromBv(bv));
}

export function starHex(bv: number): string {
  return `#${starRgb(bv)
    .map((c) =>
      Math.round(c * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}
