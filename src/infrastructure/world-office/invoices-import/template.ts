import { fileURLToPath } from 'node:url';

/**
 * Plantilla oficial de importación de documentos (vacía), versionada en `templates/`.
 * Pestañas: Encabezados, Movimientos de Inventarios, Detalles del Pago y la oculta Listas.
 */
export const INVOICES_TEMPLATE_PATH = fileURLToPath(
  new URL('../../../../templates/world-office-invoices-import.xlsx', import.meta.url),
);

/** Primera fila de datos de cada pestaña (después de los encabezados). */
export const INVOICES_FIRST_DATA_ROW = 2;
