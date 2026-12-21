import { describe, expect, it } from 'vitest';
import type { InvoiceHeaderImport } from '../../../../src/domain/world-office/index.js';
import {
  INVOICE_HEADER_COLUMNS,
  toHeaderRow,
} from '../../../../src/infrastructure/world-office/invoices-import/index.js';

const header: InvoiceHeaderImport = {
  company: 'EMPRESA DE PRUEBA SAS',
  prefix: 'FVV',
  documentNumber: 200123,
  date: new Date(Date.UTC(2026, 0, 28)),
  seller: '900000001',
  customer: '70015838',
  concept: 'Factura de Venta',
  paymentMethod: 'Contado',
  dueDate: new Date(Date.UTC(2026, 0, 28)),
};

describe('toHeaderRow', () => {
  it('pone un valor por columna, en el orden de la plantilla, y deja vacíos los opcionales', () => {
    expect(toHeaderRow(header)).toEqual([
      'EMPRESA DE PRUEBA SAS',
      'FVV',
      200123,
      new Date(Date.UTC(2026, 0, 28)),
      900000001,
      70015838,
      'Factura de Venta',
      'Contado',
      new Date(Date.UTC(2026, 0, 28)),
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(toHeaderRow(header)).toHaveLength(INVOICE_HEADER_COLUMNS.length);
  });

  it('deja como texto un cliente que no es solo dígitos', () => {
    expect(toHeaderRow({ ...header, customer: 'AB123' })[5]).toBe('AB123');
  });
});
