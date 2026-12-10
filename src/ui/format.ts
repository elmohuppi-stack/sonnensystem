import { DAYS_PER_MONTH, DAYS_PER_YEAR, REAL_TIME } from '../sim/clock';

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

/**
 * Unter zwei Tagen in Stunden, unter 1000 Tagen in Tagen, darüber in Jahren:
 * 0.31891 → „7,7 Std.“, 224.7 → „224,7 Tage“, 4331 → „11,86 Jahre“
 */
export function formatOrbitalPeriod(days: number): string {
  if (days < 2) return `${number(days * 24, 1)} Std.`;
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

const RATE_UNITS = [
  { days: DAYS_PER_YEAR, one: 'Jahr', many: 'Jahre' },
  { days: DAYS_PER_MONTH, one: 'Monat', many: 'Monate' },
  { days: 7, one: 'Woche', many: 'Wochen' },
  { days: 1, one: 'Tag', many: 'Tage' },
  { days: 1 / 24, one: 'Std.', many: 'Std.' },
  { days: 1 / 1440, one: 'Min.', many: 'Min.' },
  { days: REAL_TIME, one: 'Sek.', many: 'Sek.' },
] as const;

/** Zeitfaktor in Tagen pro Sekunde: 1 → „1 Tag/s“, 3652.5 → „10 Jahre/s“, 1/86400 → „Echtzeit“ */
export function formatRate(daysPerSecond: number): string {
  if (Math.abs(daysPerSecond / REAL_TIME - 1) < 0.02) return 'Echtzeit';
  // Kleine Toleranz, damit 30,4 Tage als „1 Monat“ zählen und nicht als „4,3 Wochen“
  const unit =
    RATE_UNITS.find((u) => daysPerSecond >= u.days * 0.995) ?? RATE_UNITS[RATE_UNITS.length - 1];
  if (!unit) return '';
  const value = daysPerSecond / unit.days;
  const text = number(value, value < 10 ? 1 : 0);
  return `${text} ${text === '1' ? unit.one : unit.many}/s`;
}

const relativeAuto = new Intl.RelativeTimeFormat('de-DE', { numeric: 'auto' });
const relativeNumeric = new Intl.RelativeTimeFormat('de-DE', { numeric: 'always' });

/** Abstand zu heute: „jetzt“, „morgen“, „vor 3 Tagen“, „in 2 Monaten“, „vor 1,5 Jahren“ */
export function formatRelative(deltaDays: number): string {
  const abs = Math.abs(deltaDays);
  if (abs < 1 / 24) return 'jetzt';
  if (abs < 1) return relativeNumeric.format(Math.round(deltaDays * 24), 'hour');
  if (abs < 45) return relativeAuto.format(Math.round(deltaDays), 'day');
  if (abs < DAYS_PER_YEAR) {
    return relativeNumeric.format(Math.round(deltaDays / DAYS_PER_MONTH), 'month');
  }
  const years = deltaDays / DAYS_PER_YEAR;
  const rounded = Math.abs(years) < 10 ? Math.round(years * 10) / 10 : Math.round(years);
  return relativeNumeric.format(rounded, 'year');
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Wert für `<input type="date">` in Ortszeit: „2026-12-10“ */
export function toDateInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Uhrzeit in Ortszeit: „14:05 Uhr“ */
export function formatTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())} Uhr`;
}

const dateFormat = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/** Datum in Ortszeit: „28.07.2061“ */
export function formatDate(date: Date): string {
  return dateFormat.format(date);
}

/** 172.64 → „172,6 AE“ */
export function formatAu(au: number): string {
  return `${number(au, 1, 1)} AE`;
}

/** Sekunden, die das Licht für eine AE braucht. */
const LIGHT_SECONDS_PER_AU = 499.004784;

/** Lichtlaufzeit für einen Abstand in AE: 1 → „8 Min.“, 172.6 → „23 Std. 56 Min.“ */
export function formatLightTime(au: number): string {
  const minutes = Math.round((au * LIGHT_SECONDS_PER_AU) / 60);
  if (minutes < 60) return `${minutes} Min.`;
  return `${Math.floor(minutes / 60)} Std. ${minutes % 60} Min.`;
}

/** 16.93 → „16,9 km/s“ */
export function formatSpeed(kmPerSecond: number): string {
  return `${number(kmPerSecond, 1, 1)} km/s`;
}
