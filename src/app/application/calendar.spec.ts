import { dayId, dayNumber, EPOCH, msUntilNext, weekId, weekNumber } from './calendar';

const local = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

describe('calendar', () => {
  it('counts EPOCH as day 0 and is stable through the day', () => {
    expect(dayNumber(local(EPOCH.year, EPOCH.month, EPOCH.day, 0, 0))).toBe(0);
    expect(dayNumber(local(EPOCH.year, EPOCH.month, EPOCH.day, 23, 59))).toBe(0);
    expect(dayNumber(local(EPOCH.year, EPOCH.month, EPOCH.day - 1))).toBe(-1);
  });

  it('rolls Sunday 23:59 → Monday 00:00 into a new week', () => {
    const sun = local(2026, 12, 13, 23, 59);
    const mon = local(2026, 12, 14, 0, 0);
    expect(weekNumber(dayNumber(mon))).toBe(weekNumber(dayNumber(sun)) + 1);
    expect(weekId(sun)).toBe('2026-W50');
    expect(weekId(mon)).toBe('2026-W51');
  });

  it('names ISO weeks 53 and 1 across the turn of the year', () => {
    expect(weekId(local(2026, 12, 31))).toBe('2026-W53');
    expect(weekId(local(2027, 1, 3))).toBe('2026-W53');
    expect(weekId(local(2027, 1, 4))).toBe('2027-W01');
    expect(weekId(local(2024, 12, 30))).toBe('2025-W01');
  });

  it.each([
    [2026, 3, 29], // EU spring forward
    [2026, 10, 25], // EU fall back
  ])('adds exactly one day across the DST change on %i-%i-%i', (y, m, d) => {
    expect(dayNumber(local(y, m, d, 0, 30))).toBe(dayNumber(local(y, m, d - 1, 23, 30)) + 1);
    expect(dayNumber(local(y, m, d + 1, 0, 30))).toBe(dayNumber(local(y, m, d, 23, 30)) + 1);
  });

  it('matches week numbers to ISO week boundaries for a whole year', () => {
    for (let i = 0; i < 400; i++) {
      const a = local(2026, 1, 5 + i);
      const b = local(2026, 1, 6 + i);
      const sameIso = weekId(a) === weekId(b);
      expect(weekNumber(dayNumber(a)) === weekNumber(dayNumber(b))).toBe(sameIso);
    }
  });

  it('formats local day ids', () => {
    expect(dayId(local(2026, 3, 7))).toBe('2026-03-07');
  });

  it('counts down to the next local midnight and the next Monday', () => {
    const sat = local(2026, 12, 12, 22, 0);
    expect(msUntilNext('daily', sat)).toBe(2 * 3600_000);
    expect(msUntilNext('weekly', sat)).toBe(26 * 3600_000);
    const mon = local(2026, 12, 14, 0, 0);
    expect(msUntilNext('weekly', mon)).toBe(7 * 24 * 3600_000);
  });
});
