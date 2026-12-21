import type ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';
import { toCellValue } from '../../../../src/infrastructure/excel/index.js';

const date = new Date('2026-03-01');

describe('toCellValue', () => {
  it.each<[string, ExcelJS.CellValue | undefined, unknown]>([
    ['null', null, null],
    ['undefined', undefined, null],
    ['número', 42, 42],
    ['texto', 'abc', 'abc'],
    ['booleano', true, true],
    ['fecha', date, date],
    ['rich text', { richText: [{ text: 'Ho' }, { text: 'la' }] }, 'Hola'],
    ['hipervínculo', { text: 'sitio', hyperlink: 'https://x.y' }, 'sitio'],
    ['fórmula', { formula: 'A1+B1', result: 10 }, 10],
    ['fórmula con fecha', { formula: 'TODAY()', result: date }, date],
    ['error', { error: '#N/A' }, null],
  ])('convierte %s', (_, input, expected) => {
    expect(toCellValue(input)).toEqual(expected);
  });
});
