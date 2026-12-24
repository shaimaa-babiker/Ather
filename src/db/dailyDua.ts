export const DAILY_DUA_MAX_LENGTH = 200;
const DAY_MS = 86_400_000;

export function pickDailyDua<T extends { text: string }>(
  rows: T[],
  date: Date,
  maxLength = DAILY_DUA_MAX_LENGTH,
): T {
  const shortRows = rows.filter((row) => row.text.length <= maxLength);
  const year = date.getFullYear();
  const localDay = Date.UTC(year, date.getMonth(), date.getDate());
  const yearStart = Date.UTC(year, 0, 0);
  const dayOfYear = Math.floor((localDay - yearStart) / DAY_MS);
  return shortRows[dayOfYear % shortRows.length];
}
