import type { InvoiceImportWriter } from '../../../application/ports/index.js';
import type { InvoiceImport } from '../../../domain/world-office/index.js';
import type { TemplateSheetsWriter } from '../../excel/index.js';
import {
  INVOICE_HEADERS_LAYOUT,
  INVOICE_MOVEMENTS_LAYOUT,
  INVOICE_PAYMENTS_LAYOUT,
} from './layout.js';
import { INVOICES_FIRST_DATA_ROW, INVOICES_TEMPLATE_PATH } from './template.js';
import { toHeaderRow } from './toHeaderRow.js';
import { toMovementRow } from './toMovementRow.js';
import { toPaymentRow } from './toPaymentRow.js';

/**
 * Cargue de facturas sobre la plantilla oficial: conserva protección, comentarios y la hoja
 * oculta Listas. Llena "Encabezados" (una fila por factura) y "Movimientos de Inventarios"
 * (una fila por producto) y "Detalles del Pago" (una fila por pago), en el orden de las facturas.
 */
export class TemplateInvoicesFileWriter implements InvoiceImportWriter {
  constructor(private readonly writer: TemplateSheetsWriter) {}

  write(outputPath: string, invoices: readonly InvoiceImport[]): Promise<void> {
    return this.writer.writeSheets({
      templatePath: INVOICES_TEMPLATE_PATH,
      outputPath,
      sheets: [
        {
          sheetName: INVOICE_HEADERS_LAYOUT.sheetName,
          firstRow: INVOICES_FIRST_DATA_ROW,
          rows: invoices.map((invoice) => toHeaderRow(invoice.header)),
        },
        {
          sheetName: INVOICE_MOVEMENTS_LAYOUT.sheetName,
          firstRow: INVOICES_FIRST_DATA_ROW,
          rows: invoices.flatMap((invoice) => invoice.movements.map(toMovementRow)),
        },
        {
          sheetName: INVOICE_PAYMENTS_LAYOUT.sheetName,
          firstRow: INVOICES_FIRST_DATA_ROW,
          rows: invoices.flatMap((invoice) => invoice.payments.map(toPaymentRow)),
        },
      ],
    });
  }
}
