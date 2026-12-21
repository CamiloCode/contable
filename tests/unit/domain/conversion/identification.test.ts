import { describe, expect, it } from 'vitest';
import {
  InvalidNitError,
  toWorldOfficeIdentification,
} from '../../../../src/domain/conversion/index.js';
import { IDENTIFICATION_TYPES } from '../../../../src/domain/world-office/index.js';

describe('toWorldOfficeIdentification', () => {
  it.each([
    ['CC', '1000007919', 'Cédula de ciudadanía'],
    ['CE', '7031676', 'Cédula de Extranjería'],
    ['PPT', '774218', 'Cédula de Extranjería'],
  ] as const)('%s conserva el número y se mapea a "%s"', (type, number, expected) => {
    const result = toWorldOfficeIdentification(type, number);

    expect(result).toEqual({ type: expected, number });
    expect(IDENTIFICATION_TYPES).toContain(result.type);
  });

  it('quita el dígito de verificación del NIT', () => {
    expect(toWorldOfficeIdentification('NIT', '9001234568')).toEqual({
      type: 'NIT',
      number: '900123456',
    });
  });

  it('quita el DV también en NIT cortos de personas naturales', () => {
    expect(toWorldOfficeIdentification('NIT', '31405650').number).toBe('3140565');
  });

  it('rechaza un NIT cuyo último dígito no es un DV válido', () => {
    expect(() => toWorldOfficeIdentification('NIT', '9001234567')).toThrow(InvalidNitError);
  });

  it('no quita dígitos a cédulas de 10 dígitos', () => {
    expect(toWorldOfficeIdentification('CC', '1121873861').number).toBe('1121873861');
  });
});
