import { describe, expect, it } from 'vitest';
import { parseDayMonthYear } from '../../../src/shared/dates.js';

describe('parseDayMonthYear', () => {
  it('convierte dd/mm/aaaa a fecha UTC', () => {
    expect(parseDayMonthYear('28/01/2026')).toEqual(new Date(Date.UTC(2026, 0, 28)));
    expect(parseDayMonthYear(' 29/02/2024 ')).toEqual(new Date(Date.UTC(2024, 1, 29)));
  });

  it.each(['31/02/2026', '29/02/2026', '2026-01-28', '1/2/2026', '00/01/2026', ''])(
    'rechaza "%s"',
    (text) => {
      expect(parseDayMonthYear(text)).toBeUndefined();
    },
  );
});
