import { AppError } from '../errors/index.js';
import type { InvoiceImport } from './InvoiceImport.js';

/** Máximo de registros por pestaña que acepta un cargue masivo de World Office Cloud. */
export const WORLD_OFFICE_MAX_ROWS_PER_SHEET = 7000;

export class ImportItemTooLargeError extends AppError {
  readonly code = 'IMPORT_ITEM_TOO_LARGE';

  constructor(rows: number, maxRowsPerSheet: number) {
    super(
      `Un documento ocupa ${rows} filas en una pestaña y World Office acepta máximo ` +
        `${maxRowsPerSheet}: no cabe en ningún archivo`,
    );
  }
}

/**
 * Filas que ocupa una factura en cada pestaña de la plantilla, en orden: un encabezado, un
 * movimiento por producto y una fila por pago.
 */
export const invoiceRowsPerSheet = (invoice: InvoiceImport): readonly number[] => [
  1,
  invoice.movements.length,
  invoice.payments.length,
];

/**
 * Reparte los documentos en lotes (un archivo cada uno) sin pasar de `maxRowsPerSheet` filas
 * en ninguna pestaña. Conserva el orden y nunca parte un documento entre dos archivos: todas
 * sus filas (encabezado, movimientos, pagos) quedan juntas. Siempre devuelve al menos un lote.
 */
export const splitIntoImportBatches = <T>(
  items: readonly T[],
  rowsPerSheet: (item: T) => readonly number[],
  maxRowsPerSheet: number = WORLD_OFFICE_MAX_ROWS_PER_SHEET,
): T[][] => {
  const batches: T[][] = [[]];
  let used: number[] = [];
  for (const item of items) {
    const rows = rowsPerSheet(item);
    const largest = Math.max(0, ...rows);
    if (largest > maxRowsPerSheet) throw new ImportItemTooLargeError(largest, maxRowsPerSheet);
    const fits = rows.every((count, sheet) => (used[sheet] ?? 0) + count <= maxRowsPerSheet);
    if (!fits) {
      batches.push([]);
      used = [];
    }
    batches.at(-1)?.push(item);
    const sheets = Math.max(used.length, rows.length);
    used = Array.from({ length: sheets }, (_, sheet) => (used[sheet] ?? 0) + (rows[sheet] ?? 0));
  }
  return batches;
};
