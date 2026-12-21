import { describe, expect, it } from 'vitest';
import { REJECTED_HEADERS, toRejectedRow } from '../../../../src/infrastructure/rejected/index.js';

describe('toRejectedRow', () => {
  it('pone cada dato en su columna, deja vacío lo que no se conoce y une los problemas', () => {
    expect(REJECTED_HEADERS).toEqual([
      'Origen',
      'Fila',
      'Tipo Identificación',
      'Identificación',
      'Cliente',
      'Teléfono',
      'Correo',
      'Dirección',
      'Municipio',
      'Problemas',
    ]);
    expect(
      toRejectedRow({
        source: 'SAE Plus',
        identificationType: 'CC',
        identification: '70015838',
        customerName: 'CARLOS JOSE CASTRO',
        phone: '3000002222',
        address: 'CR 11 SUR # 21-11',
        municipality: 'VILLAVICENCIO',
        problems: ['A', 'B'],
      }),
    ).toEqual([
      'SAE Plus',
      null,
      'CC',
      '70015838',
      'CARLOS JOSE CASTRO',
      '3000002222',
      null,
      'CR 11 SUR # 21-11',
      'VILLAVICENCIO',
      'A; B',
    ]);
    expect(
      toRejectedRow({ source: 'World Office (exportación)', row: 9, problems: ['Z'] }),
    ).toEqual(['World Office (exportación)', 9, null, null, null, null, null, null, null, 'Z']);
  });
});
