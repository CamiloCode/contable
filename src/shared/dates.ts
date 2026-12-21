const DAY_MONTH_YEAR = /^(\d{2})\/(\d{2})\/(\d{4})$/;

/** "28/01/2026" -> Date (UTC, 00:00). Devuelve undefined si el formato o la fecha no son válidos. */
export const parseDayMonthYear = (text: string): Date | undefined => {
  const match = DAY_MONTH_YEAR.exec(text.trim());
  if (!match) return undefined;

  const [day, month, year] = match.slice(1).map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealDate = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isRealDate ? date : undefined;
};
