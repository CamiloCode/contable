import type { Workbook } from '../../src/infrastructure/excel/index.js';
import type { WorkbookReader } from '../../src/infrastructure/excel/ports/index.js';

/** Doble de prueba: devuelve un workbook fijo sin tocar el disco. */
export class InMemoryWorkbookReader implements WorkbookReader {
  readonly readPaths: string[] = [];

  constructor(private readonly workbook: Workbook) {}

  read(filePath: string): Promise<Workbook> {
    this.readPaths.push(filePath);
    return Promise.resolve(this.workbook);
  }
}
