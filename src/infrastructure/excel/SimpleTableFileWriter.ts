import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import ExcelJS from 'exceljs';
import type { Row } from './models/index.js';
import type { RowsFileWriter } from './ports/index.js';

const COLUMN_WIDTH = 24;

/** Escribe una tabla simple: una hoja con encabezados en negrita, filtro y las filas. */
export class SimpleTableFileWriter implements RowsFileWriter {
  constructor(
    private readonly sheetName: string,
    private readonly headers: readonly string[],
  ) {}

  async write(outputPath: string, rows: readonly Row[]): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(this.sheetName);

    sheet.addRow([...this.headers]).font = { bold: true };
    rows.forEach((row) => sheet.addRow([...row]));
    sheet.columns.forEach((column) => (column.width = COLUMN_WIDTH));
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: this.headers.length } };

    await mkdir(dirname(outputPath), { recursive: true });
    await workbook.xlsx.writeFile(outputPath);
  }
}
