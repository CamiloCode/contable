import { describe, expect, it } from 'vitest';
import { isEmptyCell, isEmptyRow } from '../../../../src/infrastructure/excel/cells.js';

describe('cells', () => {
  it.each([null, '', '   '])('considera vacía la celda %j', (value) => {
    expect(isEmptyCell(value)).toBe(true);
  });

  it.each([0, false, 'x', new Date(0)])('no considera vacía la celda %j', (value) => {
    expect(isEmptyCell(value)).toBe(false);
  });

  it('detecta filas vacías', () => {
    expect(isEmptyRow([null, ' '])).toBe(true);
    expect(isEmptyRow([null, 1])).toBe(false);
  });
});
