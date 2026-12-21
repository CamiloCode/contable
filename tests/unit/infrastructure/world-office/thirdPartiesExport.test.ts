import { describe, expect, it } from 'vitest';
import {
  WorldOfficeAddress,
  WorldOfficeThirdParty,
} from '../../../../src/domain/world-office/index.js';
import { createThirdPartiesExportParser } from '../../../../src/infrastructure/world-office/third-parties-export/index.js';
import {
  anExportRow,
  EXPORT_HEADER_CELLS,
  type RawExportRow,
  toExportCells,
} from '../../../helpers/worldOfficeExportRowBuilder.js';

const parse = (...rows: Partial<RawExportRow>[]) =>
  createThirdPartiesExportParser().parse({
    name: 'Empresas y personas',
    rows: [EXPORT_HEADER_CELLS, ...rows.map((r) => toExportCells(anExportRow(r)))],
  });

describe('exportación de terceros de World Office', () => {
  it('lee los encabezados con espacios al final y arma la estructura de clases', () => {
    const { records, errors } = parse({});

    expect(errors).toEqual([]);
    expect(records[0]).toBeInstanceOf(WorldOfficeThirdParty);
    expect(records[0]).toMatchObject({
      identificationType: 'CC',
      identification: '70015838',
      firstNameOrBusinessName: 'CARLOS',
      middleName: 'JOSE',
      firstLastName: 'CASTRO',
      secondLastName: undefined,
      thirdPartyTypes: ['Proveedor', 'Cliente'],
      active: true,
      appliesReteicaSales: false,
      reteicaPurchaseRate: 0,
      createdAt: new Date(Date.UTC(2026, 6, 28)),
    });
    expect(records[0]?.address).toStrictEqual(
      new WorldOfficeAddress({
        type: 'Empresa/Oficina',
        name: 'Villavicencio',
        street: 'CR 11 SUR 21 11 VILLA LORENA',
        phones: '3000002222',
        email: 'correo@hotmail.com',
        city: 'Villavicencio, Meta',
        zone: undefined,
        neighborhood: undefined,
      }),
    );
  });

  it('identifica si el tercero es cliente', () => {
    const { records } = parse({}, { thirdPartyTypes: 'Banco' }, { thirdPartyTypes: null });
    expect(records.map((r) => r.isCustomer())).toEqual([true, false, false]);
  });

  it('acepta identificaciones numéricas y quita espacios sobrantes', () => {
    const { records } = parse({
      identification: 900123456,
      firstNameOrBusinessName: ' EMPRESA  SAS ',
    });
    expect(records[0]).toMatchObject({
      identification: '900123456',
      firstNameOrBusinessName: 'EMPRESA SAS',
    });
  });

  it.each<[string, Partial<RawExportRow>]>([
    ['Identificación', { identification: null }],
    ['Identificación', { identification: '123 456' }],
    ['Primer Nombre ó Razon Social', { firstNameOrBusinessName: null }],
    ['Activo', { active: 'Tal vez' }],
  ])('reporta %s inválido', (field, overrides) => {
    const { errors } = parse(overrides);
    expect(errors).toEqual([{ row: 2, message: expect.stringContaining(`${field}: `) as string }]);
  });
});
