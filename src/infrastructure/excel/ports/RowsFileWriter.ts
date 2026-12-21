import type { Row } from '../models/index.js';

/** Escribe un archivo con filas de datos en un formato concreto (el adaptador define el formato). */
export interface RowsFileWriter {
  write(outputPath: string, rows: readonly Row[]): Promise<void>;
}
