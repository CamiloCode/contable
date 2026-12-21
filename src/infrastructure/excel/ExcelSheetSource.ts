import type { ReadResult } from '../../application/ports/index.js';
import type { SheetParser, WorkbookReader } from './ports/index.js';
import { selectSheet } from './selectSheet.js';

/**
 * Fuente genérica de registros desde una hoja de Excel: lee el libro, elige la hoja y la
 * convierte con el parser. Implementa los puertos de lectura de la aplicación.
 */
export class ExcelSheetSource<T> {
  constructor(
    private readonly reader: WorkbookReader,
    private readonly parser: SheetParser<T>,
    /** Si se omite, se usa la primera hoja. */
    private readonly sheetName?: string,
  ) {}

  async read(filePath: string): Promise<ReadResult<T>> {
    const workbook = await this.reader.read(filePath);
    return this.parser.parse(selectSheet(workbook, this.sheetName));
  }
}
