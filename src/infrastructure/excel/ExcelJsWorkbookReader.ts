import ExcelJS from 'exceljs';
import { FileReadError } from './errors.js';
import type { Row, Sheet, Workbook } from './models/index.js';
import type { WorkbookReader } from './ports/index.js';
import { isEmptyRow } from './cells.js';
import { toCellValue } from './toCellValue.js';

export class ExcelJsWorkbookReader implements WorkbookReader {
  async read(filePath: string): Promise<Workbook> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.readFile(filePath);
    } catch (error) {
      throw new FileReadError(filePath, error);
    }
    return { sheets: workbook.worksheets.map(toSheet) };
  }
}

/**
 * Usa getSheetValues() en vez de getCell() (que crea celdas) y lee rowCount/columnCount
 * una sola vez: son getters que recorren toda la hoja en cada llamada. Las plantillas
 * traen miles de filas con formato, así que además se descartan las filas vacías del final.
 */
const toSheet = (worksheet: ExcelJS.Worksheet): Sheet => {
  const values = worksheet.getSheetValues();
  const { rowCount, columnCount } = worksheet;
  const rows: Row[] = Array.from({ length: rowCount }, (_, r) => {
    const raw = values[r + 1];
    return Array.from({ length: columnCount }, (_, c) =>
      toCellValue(Array.isArray(raw) ? raw[c + 1] : null),
    );
  });
  return { name: worksheet.name, rows: trimTrailingEmptyRows(rows) };
};

const trimTrailingEmptyRows = (rows: Row[]): Row[] => {
  let end = rows.length;
  while (end > 0 && isEmptyRow(rows[end - 1] ?? [])) end--;
  return rows.slice(0, end);
};
