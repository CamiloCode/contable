import { describe, expect, it } from 'vitest';
import { saePlusBillingRecordSchema } from '../../../../src/infrastructure/sae-plus/index.js';
import { findNewCustomers } from '../../../../src/domain/conversion/index.js';
import { aSaePlusRow, type RawSaePlusRow } from '../../../helpers/saePlusRowBuilder.js';

const record = (overrides: Partial<RawSaePlusRow>) =>
  saePlusBillingRecordSchema.parse(aSaePlusRow(overrides));

describe('findNewCustomers', () => {
  it('devuelve solo los clientes cuya identificación no existe en World Office', () => {
    const records = [record({ identification: 111 }), record({ identification: 222 })];

    const result = findNewCustomers(records, new Set(['111']));

    expect(result.existingCount).toBe(1);
    expect(result.newCustomers.map((c) => c.identification.number)).toEqual(['222']);
    expect(result.errors).toEqual([]);
  });

  it('compara el NIT sin dígito de verificación', () => {
    const nit = record({ identificationType: 'NIT', identification: '9001234568' });

    expect(findNewCustomers([nit], new Set(['900123456'])).existingCount).toBe(1);
    expect(findNewCustomers([nit], new Set(['9001234568'])).newCustomers).toHaveLength(1);
  });

  it('compara solo por número: un CE de SAE Plus existe si World Office lo tiene como CC', () => {
    const ce = record({ identificationType: 'CE', identification: 7031676 });
    expect(findNewCustomers([ce], new Set(['7031676'])).existingCount).toBe(1);
  });

  it('agrupa todas las filas de un mismo cliente nuevo, en orden', () => {
    const rows = [
      record({ identification: 333, consecutive: 1 }),
      record({ identification: 444, consecutive: 2 }),
      record({ identification: 333, consecutive: 3 }),
    ];

    const { newCustomers } = findNewCustomers(rows, new Set());

    expect(newCustomers).toHaveLength(2);
    expect(newCustomers[0]?.records.map((r) => r.document.consecutive)).toEqual([1, 3]);
  });

  it('reporta como error un NIT con dígito de verificación inválido', () => {
    const invalid = record({ identificationType: 'NIT', identification: '9001234567' });

    const result = findNewCustomers([invalid], new Set());

    expect(result.newCustomers).toEqual([]);
    expect(result.errors).toEqual([
      {
        identification: '9001234567',
        record: invalid,
        messages: [expect.stringContaining('dígito de verificación') as string],
      },
    ]);
  });
});
