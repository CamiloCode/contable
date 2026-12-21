import type { Workbook } from '../models/index.js';

/** Puerto de entrada de datos: cualquier fuente capaz de producir un Workbook. */
export interface WorkbookReader {
  read(filePath: string): Promise<Workbook>;
}
