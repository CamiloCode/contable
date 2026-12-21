import type { InvoicePaymentImport } from '../../../domain/world-office/index.js';
import type { Row } from '../../excel/index.js';
import { INVOICE_PAYMENT_COLUMNS } from './layout.js';

/** Fila de la hoja "Detalles del Pago": un valor por columna, en el orden exacto de World Office. */
export const toPaymentRow = (payment: InvoicePaymentImport): Row =>
  INVOICE_PAYMENT_COLUMNS.map((c) => payment[c.key] ?? null);
