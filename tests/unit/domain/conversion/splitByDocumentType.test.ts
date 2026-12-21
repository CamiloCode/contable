import { describe, expect, it } from 'vitest';
import { splitByDocumentType } from '../../../../src/domain/conversion/index.js';
import type { SaePlusBillingRecord } from '../../../../src/domain/sae-plus/index.js';
import { saePlusBillingRecordSchema } from '../../../../src/infrastructure/sae-plus/index.js';
import { aSaePlusRow, type RawSaePlusRow } from '../../../helpers/saePlusRowBuilder.js';

const record = (overrides: Partial<RawSaePlusRow>): SaePlusBillingRecord =>
  saePlusBillingRecordSchema.parse(aSaePlusRow(overrides));

const invoice = (consecutive: number, identification: number) =>
  record({ consecutive, identification });

const creditNote = (consecutive: number, identification: number) =>
  record({ consecutive, identification, prefix: 'NC', documentType: 'NOTA CREDITO' });

const consecutives = (records: readonly SaePlusBillingRecord[]) =>
  records.map((r) => r.document.consecutive);

describe('splitByDocumentType', () => {
  it('deja todas las facturas en el cargue masivo, ordenadas por consecutivo', () => {
    const result = splitByDocumentType([invoice(2, 111), invoice(1, 222)]);

    expect(consecutives(result.invoices)).toEqual([1, 2]);
    expect(result.creditNotes).toEqual([]);
  });

  it('saca solo la fila de la nota crédito: las facturas del mismo cliente se cargan', () => {
    const result = splitByDocumentType([
      invoice(10, 111),
      invoice(12, 222),
      creditNote(5, 222),
      invoice(11, 222),
    ]);

    expect(consecutives(result.invoices)).toEqual([10, 11, 12]);
    expect(consecutives(result.creditNotes)).toEqual([5]);
  });

  it('conserva el orden del reporte en las notas crédito', () => {
    const result = splitByDocumentType([creditNote(7, 222), creditNote(5, 333)]);

    expect(result.invoices).toEqual([]);
    expect(consecutives(result.creditNotes)).toEqual([7, 5]);
  });
});
