import { fileURLToPath } from 'node:url';

/** Plantilla oficial de importación de terceros (vacía), versionada en `templates/`. */
export const THIRD_PARTIES_TEMPLATE_PATH = fileURLToPath(
  new URL('../../../../templates/world-office-third-parties-import.xlsx', import.meta.url),
);

/** Primera fila de datos de la plantilla (después de grupos y encabezados). */
export const THIRD_PARTIES_FIRST_DATA_ROW = 3;
