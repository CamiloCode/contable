import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  ADDRESS_TYPES,
  CITIES,
  CONTRIBUTOR_TYPES,
  ECONOMIC_ACTIVITY_CODES,
  IDENTIFICATION_TYPES,
  TAX_ADMIN_CLASSIFICATIONS,
  TAX_EXCEPTIONS,
  YES_NO,
} from '../../../src/domain/world-office/index.js';
import {
  ExcelJsWorkbookReader,
  findLayoutMismatches,
  type Sheet,
  selectSheet,
  type Workbook,
} from '../../../src/infrastructure/excel/index.js';
import {
  createThirdPartiesParser,
  THIRD_PARTIES_LAYOUT,
} from '../../../src/infrastructure/world-office/third-parties-import/index.js';

const FIXTURE = fileURLToPath(
  new URL('../../fixtures/worldoffice-terceros-sample.xlsx', import.meta.url),
);

/** Valores no vacíos de una columna de la hoja LISTAS (desde la fila 2). */
const listColumn = (sheet: Sheet, index: number): string[] =>
  sheet.rows
    .slice(1)
    .map((row) => row[index])
    .filter((v) => v !== null && v !== undefined)
    .map((v) => String(v));

describe('Plantilla World Office - Importación Terceros', () => {
  let workbook: Workbook;
  let sheet: Sheet;

  beforeAll(async () => {
    workbook = await new ExcelJsWorkbookReader().read(FIXTURE);
    sheet = selectSheet(workbook, THIRD_PARTIES_LAYOUT.sheetName);
  });

  it('tiene exactamente el layout esperado (hoja, grupos en la fila 1 y encabezados en la fila 2)', () => {
    expect(findLayoutMismatches(sheet, THIRD_PARTIES_LAYOUT)).toEqual([]);
    expect(sheet.rows[1]).toHaveLength(THIRD_PARTIES_LAYOUT.columns.length);
  });

  it('los registros de ejemplo cumplen todas las reglas de World Office', () => {
    const result = createThirdPartiesParser().parse(sheet);

    expect(result.errors).toEqual([]);
    expect(result.records).toEqual([
      expect.objectContaining({
        identificationType: 'Cédula de ciudadanía',
        identification: '1012345678',
        firstNameOrBusinessName: 'Ana',
        middleName: 'Lucia',
        firstLastName: 'Perez',
        secondLastName: 'Gomez',
        thirdPartyType: 'Cliente',
        addressType: 'Casa',
        phones: '3001234567',
        emails: 'ana.perez@example.com',
      }),
      expect.objectContaining({
        identificationType: 'NIT',
        identification: '900123456',
        firstNameOrBusinessName: 'Comercializadora Ejemplo SAS',
        firstLastName: undefined,
        contributorType: 'Persona Jurídica',
        addressType: 'Empresa/Oficina',
        emails: 'contacto@example.com',
      }),
    ]);
  });

  describe('los catálogos del código coinciden con la hoja oculta LISTAS', () => {
    const toCatalog = (values: readonly string[]): string[] => [...values].sort();

    it.each<[string, number, readonly string[]]>([
      ['Tipo de Identificación', 0, IDENTIFICATION_TYPES],
      ['Tipo Contribuyente', 1, CONTRIBUTOR_TYPES],
      ['Clasi. Administrador Impuesto', 2, TAX_ADMIN_CLASSIFICATIONS],
      ['Ciudad', 3, CITIES],
      ['Tipo Dirección', 4, ADDRESS_TYPES],
      ['Maneja cupo crédito', 6, YES_NO],
      ['Excepción Impuesto', 7, TAX_EXCEPTIONS],
    ])('%s', (_, column, catalog) => {
      const lists = selectSheet(workbook, 'LISTAS');
      expect(toCatalog(listColumn(lists, column))).toEqual(toCatalog(catalog));
    });

    it('Actividad Económica (códigos de 4 dígitos)', () => {
      const lists = selectSheet(workbook, 'LISTAS');
      const codes = listColumn(lists, 5).map((c) => c.padStart(4, '0'));
      expect(toCatalog(codes)).toEqual(toCatalog(ECONOMIC_ACTIVITY_CODES));
    });
  });
});
