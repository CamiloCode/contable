import type { ThirdPartyImport } from '../../../domain/world-office/index.js';
import type { CellValue, Row } from '../../excel/index.js';
import { THIRD_PARTY_COLUMNS } from './layout.js';

/** Identificación y teléfono se escriben como número (igual que la plantilla) si son solo dígitos. */
const NUMERIC_KEYS = new Set<string>(['identification', 'phones']);

const toCell = (key: string, value: string | number | undefined): CellValue => {
  if (value === undefined) return null;
  return NUMERIC_KEYS.has(key) && typeof value === 'string' && /^\d{1,15}$/.test(value)
    ? Number(value)
    : value;
};

/** Fila de la plantilla: un valor por columna, en el orden exacto de World Office. */
export const toImportRow = (thirdParty: ThirdPartyImport): Row =>
  THIRD_PARTY_COLUMNS.map((c) => toCell(c.key, thirdParty[c.key]));
