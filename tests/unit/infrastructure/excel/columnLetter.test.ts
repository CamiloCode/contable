import { describe, expect, it } from 'vitest';
import { columnLetter } from '../../../../src/infrastructure/excel/columnLetter.js';

describe('columnLetter', () => {
  it.each([
    [0, 'A'],
    [25, 'Z'],
    [26, 'AA'],
    [29, 'AD'],
    [701, 'ZZ'],
    [702, 'AAA'],
  ])('%i -> %s', (index, expected) => {
    expect(columnLetter(index)).toBe(expected);
  });
});
