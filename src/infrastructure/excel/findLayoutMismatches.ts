import type { CellValue, Sheet, SheetLayout } from './models/index.js';
import { columnLetter } from './columnLetter.js';

/**
 * Compara una hoja contra un layout exacto (nombre, encabezados y su posición).
 * Devuelve la lista de diferencias; vacía si la hoja cumple el formato.
 */
export const findLayoutMismatches = (sheet: Sheet, layout: SheetLayout): string[] => {
  const mismatches: string[] = [];

  if (sheet.name !== layout.sheetName) {
    mismatches.push(`Hoja: se esperaba "${layout.sheetName}" y se encontró "${sheet.name}"`);
  }

  const checkRow = (rowNumber: number, expected: (string | undefined)[]): void => {
    const row = sheet.rows[rowNumber - 1] ?? [];
    expected.forEach((value, index) => {
      const actual = cellText(row[index] ?? null);
      if (value !== undefined && actual !== value) {
        const cell = `${columnLetter(index)}${rowNumber}`;
        mismatches.push(`${cell}: se esperaba "${value}" y se encontró "${actual}"`);
      }
    });
  };

  if (layout.groupRow !== undefined) {
    checkRow(
      layout.groupRow,
      layout.columns.map((c) => c.group),
    );
  }
  checkRow(
    layout.headerRow,
    layout.columns.map((c) => c.header),
  );

  return mismatches;
};

const cellText = (value: CellValue): string => (value === null ? '' : String(value));
