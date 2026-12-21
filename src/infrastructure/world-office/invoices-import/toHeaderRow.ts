import type { InvoiceHeaderImport } from '../../../domain/world-office/index.js';
import type { CellValue, Row } from '../../excel/index.js';
import { INVOICE_HEADER_COLUMNS } from './layout.js';

/** Vendedor y cliente son campos numéricos en World Office: van como número si son dígitos. */
const NUMERIC_KEYS = new Set<string>(['seller', 'customer']);

const toCell = (key: string, value: string | number | Date | undefined): CellValue => {
  if (value === undefined) return null;
  return NUMERIC_KEYS.has(key) && typeof value === 'string' && /^\d{1,15}$/.test(value)
    ? Number(value)
    : value;
};

/** Fila de la hoja "Encabezados": un valor por columna, en el orden exacto de World Office. */
export const toHeaderRow = (header: InvoiceHeaderImport): Row =>
  INVOICE_HEADER_COLUMNS.map((c) => toCell(c.key, header[c.key]));
