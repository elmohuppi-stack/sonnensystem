const DAYS_PER_YEAR = 365.25;

function number(value: number, maxFractionDigits: number, minFractionDigits = 0): string {
  return new Intl.NumberFormat('de-DE', {
    maximumFractionDigits: maxFractionDigits,
    minimumFractionDigits: minFractionDigits,
    // `true` gruppiert immer, also auch vierstellige Zahlen: „4.879“ statt „4879“.
    useGrouping: true,
  }).format(value);
}

/** 4879 → „4.879 km“ */
export function formatKm(km: number): string {
  return `${number(km, 0)} km`;
}

/** 57.9 → „57,9 Mio. km“ */
export function formatMioKm(mioKm: number): string {
  return `${number(mioKm, 1)} Mio. km`;
}

/** Unter 1000 Tagen in Tagen, darüber in Jahren: 224.7 → „224,7 Tage“, 4331 → „11,86 Jahre“ */
export function formatOrbitalPeriod(days: number): string {
  if (days < 1000) return `${number(days, 1)} Tage`;
  return `${number(days / DAYS_PER_YEAR, 2, 2)} Jahre`;
}

/** Unter zwei Tagen in Stunden, sonst in Tagen; negative Werte sind rückläufig. */
export function formatRotationPeriod(hours: number): string {
  const abs = Math.abs(hours);
  const value = abs < 48 ? `${number(abs, 1)} Std.` : `${number(abs / 24, 1)} Tage`;
  return hours < 0 ? `${value}, rückläufig` : value;
}

/** −65 → „−65 °C“ (mit echtem Minuszeichen) */
export function formatTemperature(celsius: number): string {
  return `${number(celsius, 0).replace('-', '−')} °C`;
}

/** 0.1 → „0,1×“, 10 → „10×“ */
export function formatSpeed(speed: number): string {
  return `${number(speed, speed < 10 ? 1 : 0)}×`;
}
