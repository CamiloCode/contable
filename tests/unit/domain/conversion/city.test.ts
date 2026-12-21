import { describe, expect, it } from 'vitest';
import { toWorldOfficeCity, UnknownCityError } from '../../../../src/domain/conversion/index.js';

describe('toWorldOfficeCity', () => {
  it.each([
    ['VILLAVICENCIO', 'Villavicencio'],
    [' villavicencio ', 'Villavicencio'],
    ['ACANDI', 'Acandí'],
  ])('"%s" -> "%s"', (input, expected) => {
    expect(toWorldOfficeCity(input)).toBe(expected);
  });

  it('falla si la ciudad no existe en World Office', () => {
    expect(() => toWorldOfficeCity('GOTHAM')).toThrow(UnknownCityError);
  });
});
