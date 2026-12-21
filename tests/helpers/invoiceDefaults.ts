import type { InvoiceDefaults } from '../../src/domain/conversion/index.js';

/** Valores fijos ficticios: las pruebas no usan los datos reales de la empresa. */
export const TEST_INVOICE_DEFAULTS: InvoiceDefaults = {
  company: 'EMPRESA DE PRUEBA SAS',
  sellerId: '900000001',
  concept: 'Factura de Venta',
  paymentMethod: 'Contado',
  paymentDetailMethod: 'Efectivo',
  warehouse: 'Bodega Prueba',
  unitOfMeasure: 'und',
  products: {
    tv: { code: '01', vatRate: 19, note: 'TV con IVA' },
    streaming: { code: '02', vatRate: 19, note: 'Streaming con IVA' },
    internetTaxed: { code: '03', vatRate: 19, note: 'Internet con IVA' },
    internetExempt: { code: '04', vatRate: 0, note: 'Internet sin IVA' },
  },
};
