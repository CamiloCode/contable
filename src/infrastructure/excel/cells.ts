import type { CellValue, Row } from './models/index.js';

export const isEmptyCell = (value: CellValue): boolean =>
  value === null || (typeof value === 'string' && value.trim() === '');

export const isEmptyRow = (row: Row): boolean => row.every(isEmptyCell);
