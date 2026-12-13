/**
 * Periods on the device's local calendar. Day numbers count civil dates since EPOCH (via
 * Date.UTC of the local y/m/d), so DST changes never shift them. EPOCH is a Monday, so
 * week = floor(day / 7) lines up with ISO weeks.
 */
import type { Mode } from '../domain/rules';

/** Launch Monday (placeholder until release; see design Open Questions). */
export const EPOCH = { year: 2026, month: 1, day: 5 } as const;

const DAY_MS = 86_400_000;
const civil = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
const EPOCH_UTC = Date.UTC(EPOCH.year, EPOCH.month - 1, EPOCH.day);
const pad = (n: number) => String(n).padStart(2, '0');

/** Local days since EPOCH (negative before launch). */
export const dayNumber = (now: Date): number => Math.round((civil(now) - EPOCH_UTC) / DAY_MS);

export const weekNumber = (day: number): number => Math.floor(day / 7);

/** Local date id, e.g. "2026-12-13". */
export const dayId = (now: Date): string =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

/** ISO week id of the local date, e.g. "2026-W50". */
export function weekId(now: Date): string {
  const date = new Date(civil(now));
  const weekday = (date.getUTCDay() + 6) % 7; // Monday = 0
  date.setUTCDate(date.getUTCDate() + 3 - weekday); // Thursday of this ISO week
  const year = date.getUTCFullYear();
  const week = 1 + Math.floor((date.getTime() - Date.UTC(year, 0, 1)) / (7 * DAY_MS));
  return `${year}-W${pad(week)}`;
}

/** Milliseconds until the next Daily (local midnight) or Weekly (local Monday 00:00) puzzle. */
export function msUntilNext(mode: Exclude<Mode, 'free'>, now: Date): number {
  const days = mode === 'daily' ? 1 : (8 - now.getDay()) % 7 || 7;
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return next.getTime() - now.getTime();
}
