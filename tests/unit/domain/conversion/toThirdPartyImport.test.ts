import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../../../src/config/defaults.js';
import {
  type NewCustomer,
  toThirdPartyImport,
  toWorldOfficeIdentification,
  UnknownCityError,
} from '../../../../src/domain/conversion/index.js';
import type { ThirdPartyImport } from '../../../../src/domain/world-office/index.js';
import { saePlusBillingRecordSchema } from '../../../../src/infrastructure/sae-plus/index.js';
import { ZodThirdPartyImportValidator } from '../../../../src/infrastructure/world-office/third-parties-import/index.js';
import { aSaePlusRow, type RawSaePlusRow } from '../../../helpers/saePlusRowBuilder.js';

const newCustomer = (
  first: Partial<RawSaePlusRow>,
  ...others: Partial<RawSaePlusRow>[]
): NewCustomer => {
  const records = [first, ...others].map((r) => saePlusBillingRecordSchema.parse(aSaePlusRow(r)));
  const { identificationType, identification } = saePlusBillingRecordSchema.parse(
    aSaePlusRow(first),
  ).customer;
  return {
    identification: toWorldOfficeIdentification(identificationType, identification),
    records,
  };
};

const convert = (customer: NewCustomer): ThirdPartyImport => toThirdPartyImport(customer, DEFAULTS);
const problemsOf = (thirdParty: ThirdPartyImport) =>
  new ZodThirdPartyImportValidator().validate(thirdParty);

describe('toThirdPartyImport', () => {
  it('convierte una persona natural en una fila válida de World Office', () => {
    const row = convert(
      newCustomer({
        identification: 1022095664,
        firstNames: 'LUIS ALFREDO',
        lastNames: 'VARGAS MURIEL',
        email: 'ALFRED@GMAIL.COM',
        municipality: 'VILLAVICENCIO',
      }),
    );

    expect(row).toMatchObject({
      identificationType: 'Cédula de ciudadanía',
      identification: '1022095664',
      identificationCity: 'Villavicencio',
      firstNameOrBusinessName: 'LUIS',
      middleName: 'ALFREDO',
      firstLastName: 'VARGAS',
      secondLastName: 'MURIEL',
      thirdPartyType: 'Cliente',
      active: 'Si',
      contributorType: 'Persona Natural No Responsable del IVA',
      taxAdminClassification: 'Normal',
      addressType: 'Casa',
      addressName: 'Principal',
      paymentMethod: 'Contado',
      address: 'CR 11 SUR # 21-11 VILLA LORENA',
      phones: '3000002222',
      emails: 'alfred@gmail.com',
      addressCity: 'Villavicencio',
    });
    expect(row.code).toBeUndefined();
    expect(row.zone).toBeUndefined();
    expect(problemsOf(row)).toEqual([]);
  });

  it('pone todo lo que sigue a la primera palabra en segundo nombre / segundo apellido', () => {
    const row = convert(
      newCustomer({ firstNames: 'MARIA DE LOS ANGELES', lastNames: 'DE LA TORRE' }),
    );
    expect(row).toMatchObject({
      firstNameOrBusinessName: 'MARIA',
      middleName: 'DE LOS ANGELES',
      firstLastName: 'DE',
      secondLastName: 'LA TORRE',
    });
  });

  it('deja vacíos segundo nombre y segundo apellido si no hay', () => {
    const row = convert(newCustomer({ firstNames: 'LUISA', lastNames: 'TORRES' }));
    expect(row).toMatchObject({ middleName: undefined, secondLastName: undefined });
  });

  it('usa la razón social completa para personas jurídicas, sin apellidos', () => {
    const row = convert(
      newCustomer({
        identificationType: 'NIT',
        identification: '9001234568',
        personType: 'JURIDICO',
        fullName: 'CONSTRUCCIONES DEMO SAS',
        firstNames: 'CONSTRUCCIONES DEMO SAS',
        lastNames: null,
      }),
    );

    expect(row).toMatchObject({
      identificationType: 'NIT',
      identification: '900123456',
      firstNameOrBusinessName: 'CONSTRUCCIONES DEMO SAS',
      contributorType: 'Persona Jurídica',
      addressType: 'Empresa/Oficina',
      addressName: 'Principal',
      paymentMethod: 'Contado',
    });
    expect(row.middleName).toBeUndefined();
    expect(row.firstLastName).toBeUndefined();
    expect(problemsOf(row)).toEqual([]);
  });

  it.each([null, 'USUARIO 123@EXAMPLE.COM', 'sin-arroba'])(
    'usa el correo por defecto si el correo es %j',
    (email) => {
      expect(convert(newCustomer({ email })).emails).toBe(DEFAULTS.missingEmail);
    },
  );

  it.each([
    ['CL 43 SUR # 36-52, SAMAN', 'CL 43 SUR # 36-52 SAMAN'],
    ['MZ 4 CASA 2 , LA ESPERANZA,ETAPA 2', 'MZ 4 CASA 2 LA ESPERANZA ETAPA 2'],
    ['CL 10 #5-20,BARRIO CENTRO', 'CL 10 #5-20 BARRIO CENTRO'],
    ['KM 5 VIA PUERTO LOPEZ', 'KM 5 VIA PUERTO LOPEZ'],
  ])(
    'la dirección cambia las comas por un espacio y conserva el barrio: %j',
    (address, expected) => {
      expect(convert(newCustomer({ address })).address).toBe(expected);
    },
  );

  it('pone Contado como forma de pago para personas naturales y jurídicas', () => {
    const nit: Partial<RawSaePlusRow> = {
      identificationType: 'NIT',
      identification: '9001234568',
      personType: 'JURIDICO',
    };
    expect(convert(newCustomer({})).paymentMethod).toBe('Contado');
    expect(convert(newCustomer(nit)).paymentMethod).toBe('Contado');
  });

  it('toma dirección y contacto de la factura del periodo más reciente', () => {
    const row = convert(
      newCustomer(
        { period: '02/2026', address: 'NUEVA', phone: 3000000002 },
        { period: '12/2025', address: 'VIEJA', phone: 3000000001 },
      ),
    );
    expect(row).toMatchObject({ address: 'NUEVA', phones: '3000000002' });
  });

  it('falla si la ciudad no existe en World Office', () => {
    expect(() => convert(newCustomer({ municipality: 'GOTHAM' }))).toThrow(UnknownCityError);
  });
});
