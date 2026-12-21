import type { InvoiceImport } from '../../domain/world-office/index.js';

/** Escribe el archivo de importación de facturas de World Office. */
export interface InvoiceImportWriter {
  write(filePath: string, invoices: readonly InvoiceImport[]): Promise<void>;
}
