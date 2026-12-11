/**
 * Rechnungen für „Wie alt wäre ich auf …?“ und „Wie viel wiege ich auf …?“.
 *
 * Das Alter zählt Umläufe um die Sonne seit dem Geburtstag. Das Gewicht ist das, was eine
 * Waage dort anzeigen würde: Sie misst die Kraft und rechnet mit der Schwere der Erde um.
 */

const MS_PER_DAY = 86_400_000;

/**
 * Schwerebeschleunigung der Erde laut NASA Planetary Fact Sheet. Mit demselben gerundeten
 * Wert wie bei den anderen Körpern zeigt die Waage auf der Erde genau das eigene Gewicht.
 */
export const EARTH_GRAVITY = 9.8;

/** „2001-03-15“ → Mittag dieses Tages (UTC) in ms, sonst `null`. */
export function parseBirthday(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const ms = Date.UTC(y, m - 1, d, 12);
  const date = new Date(ms);
  // 31.02. und Ähnliches verwerfen
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return ms;
}

/** Umläufe seit der Geburt. */
export function ageOn(birthMs: number, nowMs: number, periodDays: number): number {
  return (nowMs - birthMs) / MS_PER_DAY / periodDays;
}

export interface Birthday {
  /** Der wievielte Geburtstag dort. */
  count: number;
  ms: number;
}

/** Nächster vollendeter Umlauf nach `nowMs`. */
export function nextBirthday(birthMs: number, nowMs: number, periodDays: number): Birthday {
  const count = Math.max(1, Math.floor(ageOn(birthMs, nowMs, periodDays)) + 1);
  return { count, ms: birthMs + count * periodDays * MS_PER_DAY };
}

/**
 * Auf der Erde zählt das Kalenderjahr, nicht der siderische Umlauf: Sonst läge der
 * Geburtstag nach einigen Jahren neben dem echten.
 */
export function earthAge(birthMs: number, nowMs: number): { years: number; next: Birthday } {
  const birth = new Date(birthMs);
  const now = new Date(nowMs);
  const anniversary = (year: number) => Date.UTC(year, birth.getUTCMonth(), birth.getUTCDate(), 12);
  let years = now.getUTCFullYear() - birth.getUTCFullYear();
  if (anniversary(now.getUTCFullYear()) > nowMs) years -= 1;
  const count = Math.max(1, years + 1);
  return { years, next: { count, ms: anniversary(birth.getUTCFullYear() + count) } };
}

/** Anzeige der Waage in kg bei der Schwerebeschleunigung `gravity` (m/s²). */
export function weightOn(kg: number, gravity: number): number {
  return (kg * gravity) / EARTH_GRAVITY;
}
