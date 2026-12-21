import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import ExcelJS from 'exceljs';
import type { ThirdPartyImportWriter } from '../../../application/ports/index.js';
import type { ThirdPartyImport } from '../../../domain/world-office/index.js';
import { THIRD_PARTIES_LAYOUT, THIRD_PARTY_COLUMNS } from './layout.js';
import { toImportRow } from './toImportRow.js';

const COLUMN_WIDTH = 22;

/**
 * Archivo de importación simple: misma hoja, grupos y encabezados que la plantilla oficial,
 * sin protección, listas desplegables, comentarios ni hoja oculta.
 */
export class PlainThirdPartiesFileWriter implements ThirdPartyImportWriter {
  async write(outputPath: string, thirdParties: readonly ThirdPartyImport[]): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(THIRD_PARTIES_LAYOUT.sheetName);

    sheet.addRow(THIRD_PARTY_COLUMNS.map((c) => c.group));
    sheet.addRow(THIRD_PARTY_COLUMNS.map((c) => c.header));
    thirdParties.forEach((thirdParty) => sheet.addRow([...toImportRow(thirdParty)]));

    mergeGroups(sheet);
    sheet.columns.forEach((column) => (column.width = COLUMN_WIDTH));
    [1, 2].forEach((r) => (sheet.getRow(r).font = { bold: true }));

    await mkdir(dirname(outputPath), { recursive: true });
    await workbook.xlsx.writeFile(outputPath);
  }
}

/** Combina en la fila 1 las celdas consecutivas del mismo grupo (A1:V1, W1:AD1). */
const mergeGroups = (sheet: ExcelJS.Worksheet): void => {
  let start = 0;
  THIRD_PARTY_COLUMNS.forEach((column, i) => {
    const next = THIRD_PARTY_COLUMNS[i + 1];
    if (next?.group === column.group) return;
    if (i > start) sheet.mergeCells(1, start + 1, 1, i + 1);
    start = i + 1;
  });
};
