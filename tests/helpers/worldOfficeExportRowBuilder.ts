import type { CellValue } from '../../src/infrastructure/excel/index.js';
import type { WorldOfficeThirdParty } from '../../src/domain/world-office/index.js';
import {
  THIRD_PARTIES_EXPORT_COLUMNS,
  worldOfficeThirdPartySchema,
} from '../../src/infrastructure/world-office/third-parties-export/index.js';

type ExportKey = (typeof THIRD_PARTIES_EXPORT_COLUMNS)[number]['key'];
export type RawExportRow = Record<ExportKey, CellValue>;

const empty = Object.fromEntries(
  THIRD_PARTIES_EXPORT_COLUMNS.map((c) => [c.key, null]),
) as RawExportRow;

/** Fila cruda válida de la exportación "Empresas y personas". */
export const anExportRow = (overrides: Partial<RawExportRow> = {}): RawExportRow => ({
  ...empty,
  exportRowNumber: 1,
  data1: 1,
  data2: '1000000000000000000',
  identificationType: 'CC',
  identification: '70015838',
  identificationCity: 'Villavicencio, Meta',
  firstNameOrBusinessName: 'CARLOS',
  middleName: 'JOSE',
  firstLastName: 'CASTRO',
  thirdPartyTypes: 'Proveedor;Cliente',
  active: 'Si',
  contributorType: 'Persona Natural No Responsable del IVA',
  taxAdminClassification: 'Normal',
  reteicaPurchaseRate: 0,
  appliesReteicaSales: 'No',
  handlesCreditLimit: 'No',
  addressType: 'Empresa/Oficina',
  addressName: 'Villavicencio',
  address: 'CR 11 SUR 21 11 VILLA LORENA',
  phones: '3000002222',
  email: 'correo@hotmail.com',
  addressCity: 'Villavicencio, Meta',
  createdAt: new Date(Date.UTC(2026, 6, 28)),
  ...overrides,
});

/** Encabezados tal como vienen en la exportación real (con espacios al final). */
export const EXPORT_HEADER_CELLS: CellValue[] = THIRD_PARTIES_EXPORT_COLUMNS.map(
  (c) => `${c.header}  `,
);

export const toExportCells = (row: RawExportRow): CellValue[] =>
  THIRD_PARTIES_EXPORT_COLUMNS.map((c) => row[c.key]);

/** Tercero existente en World Office (ya convertido a la clase del dominio). */
export const anExistingThirdParty = (
  overrides: Partial<RawExportRow> = {},
): WorldOfficeThirdParty => worldOfficeThirdPartySchema.parse(anExportRow(overrides));
