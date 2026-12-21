import type ExcelJS from 'exceljs';
import type { CellValue } from './models/index.js';

/** Convierte los valores compuestos de ExcelJS (fórmulas, rich text, links...) a primitivos. */
export const toCellValue = (value: ExcelJS.CellValue): CellValue => {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (typeof value !== 'object') return value;

  if ('richText' in value) return value.richText.map((r) => r.text).join('');
  if ('hyperlink' in value) return toCellValue(value.text);
  if ('result' in value) return toCellValue(value.result);
  return null; // errores (#N/A, #REF!...) y fórmulas sin resultado cacheado
};
