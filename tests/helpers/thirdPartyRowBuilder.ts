import type { CellValue } from '../../src/infrastructure/excel/index.js';
import { THIRD_PARTY_COLUMNS } from '../../src/infrastructure/world-office/third-parties-import/index.js';

type ThirdPartyKey = (typeof THIRD_PARTY_COLUMNS)[number]['key'];
export type RawThirdPartyRow = Record<ThirdPartyKey, CellValue>;

const empty = Object.fromEntries(THIRD_PARTY_COLUMNS.map((c) => [c.key, null])) as RawThirdPartyRow;

/** Fila cruda válida (persona natural) con todas las columnas; `overrides` cambia campos puntuales. */
export const aThirdPartyRow = (overrides: Partial<RawThirdPartyRow> = {}): RawThirdPartyRow => ({
  ...empty,
  identificationType: 'Cédula de ciudadanía',
  identification: 1012345678,
  identificationCity: 'Acandí',
  firstNameOrBusinessName: 'Ana',
  firstLastName: 'Perez',
  thirdPartyType: 'Cliente',
  contributorType: 'Persona Natural No Responsable del IVA',
  taxAdminClassification: 'Normal',
  addressType: 'Casa',
  addressName: 'Principal',
  address: 'CR 10 20 30',
  phones: 3001234567,
  emails: 'ana.perez@example.com',
  addressCity: 'Barbosa',
  ...overrides,
});

/** Convierte una fila cruda a celdas en el orden de la plantilla. */
export const toCells = (row: RawThirdPartyRow): CellValue[] =>
  THIRD_PARTY_COLUMNS.map((c) => row[c.key]);
