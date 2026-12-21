import { describe, expect, it } from 'vitest';
import { hasValidCheckDigit, nitCheckDigit } from '../../../../src/domain/conversion/nit.js';

describe('nit', () => {
  it.each([
    ['900123456', 8],
    ['800197268', 4], // DIAN
    ['860034313', 7],
    ['3140565', 0],
  ])('calcula el DV de %s = %i', (nit, expected) => {
    expect(nitCheckDigit(nit)).toBe(expected);
  });

  it('valida el DV pegado al final', () => {
    expect(hasValidCheckDigit('9001234568')).toBe(true);
    expect(hasValidCheckDigit('9001234567')).toBe(false);
    expect(hasValidCheckDigit('90012345A8')).toBe(false);
    expect(hasValidCheckDigit('8')).toBe(false);
  });
});
