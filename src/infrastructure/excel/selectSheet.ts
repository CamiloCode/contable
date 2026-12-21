import { SheetNotFoundError } from './errors.js';
import type { Sheet, Workbook } from './models/index.js';
import { normalizeText } from '../../shared/text.js';

/** Devuelve la hoja indicada (comparación insensible a mayúsculas/acentos) o la primera. */
export const selectSheet = (workbook: Workbook, sheetName?: string): Sheet => {
  const names = workbook.sheets.map((s) => s.name);
  const target = sheetName === undefined ? undefined : normalizeText(sheetName);
  const sheet =
    target === undefined
      ? workbook.sheets[0]
      : workbook.sheets.find((s) => normalizeText(s.name) === target);

  if (!sheet) throw new SheetNotFoundError(sheetName ?? '(primera)', names);
  return sheet;
};
