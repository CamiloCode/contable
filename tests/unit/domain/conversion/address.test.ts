import { describe, expect, it } from 'vitest';
import { streetWithoutCommas } from '../../../../src/domain/conversion/index.js';

describe('streetWithoutCommas', () => {
  it('cambia la coma del barrio por un espacio', () => {
    expect(streetWithoutCommas('CR 11 # 21-11, VILLA LORENA')).toBe('CR 11 # 21-11 VILLA LORENA');
  });

  it('deja espacios sencillos y sin espacios en los extremos', () => {
    expect(streetWithoutCommas(' CL 5 ,, BRR  CENTRO , ')).toBe('CL 5 BRR CENTRO');
  });

  it('no cambia una dirección sin comas', () => {
    expect(streetWithoutCommas('CL 43 SUR # 36-52')).toBe('CL 43 SUR # 36-52');
  });
});
