import { describe, expect, it } from 'vitest';
import {
  type InvoiceImport,
  invoiceRowsPerSheet,
  ImportItemTooLargeError,
  splitIntoImportBatches,
  WORLD_OFFICE_MAX_ROWS_PER_SHEET,
} from '../../../../src/domain/world-office/index.js';

const oneRow = (): readonly number[] => [1];

describe('splitIntoImportBatches', () => {
  it('el límite de World Office Cloud es 7000 filas por pestaña', () => {
    expect(WORLD_OFFICE_MAX_ROWS_PER_SHEET).toBe(7000);
  });

  it('deja todo en un solo lote si cabe, incluso justo en el límite', () => {
    const items = Array.from({ length: 7000 }, (_, i) => i);

    const batches = splitIntoImportBatches(items, oneRow);

    expect(batches).toHaveLength(1);
    expect(batches[0]).toHaveLength(7000);
  });

  it('parte en varios lotes al pasar el límite, conservando el orden', () => {
    const items = Array.from({ length: 14001 }, (_, i) => i);

    const batches = splitIntoImportBatches(items, oneRow);

    expect(batches.map((b) => b.length)).toEqual([7000, 7000, 1]);
    expect(batches.flat()).toEqual(items);
  });

  it('devuelve un lote vacío si no hay documentos', () => {
    expect(splitIntoImportBatches([], oneRow)).toEqual([[]]);
  });

  it('no parte un documento entre archivos: corta cuando cualquier pestaña se llenaría', () => {
    // [encabezado, movimientos]: la segunda pestaña se llena antes que la primera.
    const items = [
      { id: 'a', rows: [1, 3] },
      { id: 'b', rows: [1, 2] },
      { id: 'c', rows: [1, 4] },
      { id: 'd', rows: [1, 1] },
    ];

    const batches = splitIntoImportBatches(items, (i) => i.rows, 5);

    expect(batches.map((b) => b.map((i) => i.id))).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });

  it('falla si un solo documento no cabe en un archivo', () => {
    expect(() => splitIntoImportBatches([{ rows: [1, 6] }], (i) => i.rows, 5)).toThrow(
      ImportItemTooLargeError,
    );
  });
});

describe('invoiceRowsPerSheet', () => {
  it('una fila en Encabezados, una por producto en Movimientos y una por pago', () => {
    const invoice = (movements: number, payments: number) =>
      ({
        header: {},
        movements: Array.from({ length: movements }, () => ({})),
        payments: Array.from({ length: payments }, () => ({})),
      }) as unknown as InvoiceImport;

    expect(invoiceRowsPerSheet(invoice(0, 1))).toEqual([1, 0, 1]);
    expect(invoiceRowsPerSheet(invoice(3, 1))).toEqual([1, 3, 1]);
  });
});
