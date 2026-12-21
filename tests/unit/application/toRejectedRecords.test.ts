import { describe, expect, it } from 'vitest';
import { toRejectedRecords } from '../../../src/application/rejected/index.js';
import { saePlusBillingRecordSchema } from '../../../src/infrastructure/sae-plus/index.js';
import { aSaePlusRow } from '../../helpers/saePlusRowBuilder.js';

describe('toRejectedRecords', () => {
  it('genera un registro por cliente y uno por fila ilegible, con los problemas juntos', () => {
    const record = saePlusBillingRecordSchema.parse(aSaePlusRow({ email: null }));

    const rejected = toRejectedRecords({
      customerErrors: [{ identification: '70015838', record, messages: ['A', 'B'] }],
      saePlusRowErrors: [
        { row: 5, message: 'X' },
        { row: 5, message: 'Y' },
      ],
      worldOfficeRowErrors: [{ row: 9, message: 'Z' }],
    });

    expect(rejected).toEqual([
      {
        source: 'SAE Plus',
        identificationType: 'CC',
        identification: '70015838',
        customerName: 'CARLOS JOSE CASTRO',
        phone: '3000002222',
        email: undefined,
        address: 'CR 11 SUR # 21-11, VILLA LORENA',
        municipality: 'VILLAVICENCIO',
        problems: ['A', 'B'],
      },
      { source: 'SAE Plus', row: 5, problems: ['X', 'Y'] },
      { source: 'World Office (exportación)', row: 9, problems: ['Z'] },
    ]);
  });
});
