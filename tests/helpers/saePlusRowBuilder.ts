import type { CellValue } from '../../src/infrastructure/excel/index.js';
import { SAE_PLUS_BILLING_COLUMNS } from '../../src/infrastructure/sae-plus/index.js';

type SaePlusKey = (typeof SAE_PLUS_BILLING_COLUMNS)[number]['key'];
export type RawSaePlusRow = Record<SaePlusKey, CellValue>;

/** Fila cruda válida del reporte SAE Plus, tal como la entrega el lector de Excel. */
export const aSaePlusRow = (overrides: Partial<RawSaePlusRow> = {}): RawSaePlusRow => ({
  consecutive: 200001,
  subscriberNumber: 90001,
  identification: 70015838,
  identificationType: 'CC',
  fullName: 'CARLOS JOSE CASTRO',
  firstNames: 'CARLOS JOSE',
  lastNames: 'CASTRO',
  prefix: 'FVV',
  issueDate: '28/01/2026',
  dianStatus: 'ACEPTADO',
  documentType: 'FACTURA',
  period: '02/2026',
  baseAmount: 58403.36,
  vatAmount: 1596.64,
  totalAmount: 60000,
  generalServiceType: 'INTERNET, TV',
  phone: 3000002222,
  serviceType: 'COM-BO FTTH INT',
  address: 'CR 11 SUR # 21-11, VILLA LORENA',
  streamingAppVat: null,
  municipality: 'VILLAVICENCIO',
  streamingAppBase: null,
  neighborhood: 'VILLA LORENA',
  zone: 'MONTECARLO',
  subscriptionDetail: 'PLAN 100 GTV, TV ESPECIAL',
  billedItem: 'PLAN 100 GTV',
  email: 'CARLOS.CASTRO1@EXAMPLE.COM',
  personType: 'NATURAL',
  affinityGroup: 'ESPECIAL',
  socialStratum: 'ESTRATO 1',
  internetBase: 50000,
  internetVat: 0,
  tvBase: 8403.36,
  tvVat: 1596.64,
  ...overrides,
});

/** Convierte una fila cruda a celdas en el orden del reporte (con la columna A vacía). */
export const toSaePlusCells = (row: RawSaePlusRow): CellValue[] => [
  null,
  ...SAE_PLUS_BILLING_COLUMNS.map((c) => row[c.key]),
];

export const SAE_PLUS_HEADER_CELLS: CellValue[] = [
  null,
  ...SAE_PLUS_BILLING_COLUMNS.map((c) => c.header),
];

const cents = (value: CellValue): number =>
  typeof value === 'number' ? Math.round(value * 100) : 0;

/**
 * Como `aSaePlusRow`, pero Monto Base / IVA / Total se calculan como la suma de los servicios
 * (TV, streaming, internet) que queden en la fila, salvo que se indiquen explícitamente.
 */
export const aSaePlusRowWithTotals = (overrides: Partial<RawSaePlusRow> = {}): RawSaePlusRow => {
  const row = aSaePlusRow(overrides);
  const base = cents(row.tvBase) + cents(row.streamingAppBase) + cents(row.internetBase);
  const vat = cents(row.tvVat) + cents(row.streamingAppVat) + cents(row.internetVat);
  return {
    ...row,
    baseAmount: base / 100,
    vatAmount: vat / 100,
    totalAmount: (base + vat) / 100,
    ...overrides,
  };
};
