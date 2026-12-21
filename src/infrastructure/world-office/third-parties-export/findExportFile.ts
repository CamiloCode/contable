import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { AppError } from '../../../domain/errors/index.js';

/**
 * Nombre con que World Office descarga la exportación de terceros:
 * "Exportación Documento TD 2026-11-12 18_42_01.xlsx" (fecha y hora de la exportación).
 */
const EXPORT_FILE_PATTERN =
  /^Exportaci[oó]n Documento TD (\d{4}-\d{2}-\d{2}) (\d{2})_(\d{2})_(\d{2})\.xlsx$/i;

export class ExportFileNotFoundError extends AppError {
  readonly code = 'EXPORT_FILE_NOT_FOUND';

  constructor(directory: string, fallbackName: string) {
    super(
      `No hay exportación de terceros de World Office en ${directory}: se espera ` +
        `"Exportación Documento TD <aaaa-mm-dd hh_mm_ss>.xlsx" o "${fallbackName}"`,
    );
  }
}

/**
 * Elige la exportación más reciente según la fecha y hora del nombre; undefined si ningún
 * nombre tiene el formato de World Office. Los nombres se comparan en NFC porque macOS puede
 * guardar la "ó" descompuesta.
 */
export const pickLatestExportFile = (fileNames: readonly string[]): string | undefined => {
  let latest: { name: string; stamp: string } | undefined;
  for (const name of fileNames) {
    const match = EXPORT_FILE_PATTERN.exec(name.normalize('NFC'));
    if (!match) continue;
    const stamp = `${match[1]} ${match[2]}:${match[3]}:${match[4]}`;
    if (latest === undefined || stamp > latest.stamp) latest = { name, stamp };
  }
  return latest?.name;
};

/**
 * Ruta de la exportación de terceros en `directory`: la "Exportación Documento TD ..." más
 * reciente o, si no hay ninguna, `fallbackName` (nombre anterior del archivo).
 */
export const findExportFile = async (directory: string, fallbackName: string): Promise<string> => {
  const fileNames = await readdir(directory);
  const name =
    pickLatestExportFile(fileNames) ??
    (fileNames.includes(fallbackName) ? fallbackName : undefined);
  if (name === undefined) throw new ExportFileNotFoundError(directory, fallbackName);
  return join(directory, name);
};
