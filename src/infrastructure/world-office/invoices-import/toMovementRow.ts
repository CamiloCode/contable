import type { InvoiceMovementImport } from '../../../domain/world-office/index.js';
import type { Row } from '../../excel/index.js';
import { INVOICE_MOVEMENT_COLUMNS } from './layout.js';

/**
 * Fila de la hoja "Movimientos de Inventarios": un valor por columna, en el orden exacto de
 * World Office. El producto va como texto para conservar los ceros a la izquierda ("01").
 */
export const toMovementRow = (movement: InvoiceMovementImport): Row =>
  INVOICE_MOVEMENT_COLUMNS.map((c) => movement[c.key] ?? null);
