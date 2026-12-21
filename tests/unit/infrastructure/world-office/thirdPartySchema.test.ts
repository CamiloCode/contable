import { describe, expect, it } from 'vitest';
import { thirdPartySchema } from '../../../../src/infrastructure/world-office/third-parties-import/index.js';
import { aThirdPartyRow, type RawThirdPartyRow } from '../../../helpers/thirdPartyRowBuilder.js';

const errorsFor = (overrides: Partial<RawThirdPartyRow>): string[] => {
  const result = thirdPartySchema.safeParse(aThirdPartyRow(overrides));
  return result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
};

describe('thirdPartySchema (reglas de World Office)', () => {
  it('acepta una persona natural válida y normaliza números a texto', () => {
    const result = thirdPartySchema.parse(aThirdPartyRow());

    expect(result).toMatchObject({ identification: '1012345678', phones: '3001234567' });
    expect(result.middleName).toBeUndefined();
  });

  it('acepta una persona jurídica (NIT) sin apellidos', () => {
    expect(
      errorsFor({
        identificationType: 'NIT',
        firstLastName: null,
        contributorType: 'Persona Jurídica',
      }),
    ).toEqual([]);
  });

  it('exige primer apellido a personas naturales', () => {
    expect(errorsFor({ firstLastName: null })).toEqual(['firstLastName']);
  });

  it.each<[string, Partial<RawThirdPartyRow>]>([
    ['identificationType', { identificationType: 'Cedula' }],
    ['identification', { identification: '123 456' }],
    ['identification', { identification: '1'.repeat(21) }],
    ['identification', { identification: null }],
    ['identificationCity', { identificationCity: 'acandí' }],
    ['firstNameOrBusinessName', { firstNameOrBusinessName: 'x'.repeat(51) }],
    ['firstNameOrBusinessName', { firstNameOrBusinessName: '   ' }],
    ['thirdPartyType', { thirdPartyType: 'Cliente, Proveedor' }],
    ['thirdPartyType', { thirdPartyType: 'Comprador' }],
    ['code', { code: '12A' }],
    ['active', { active: 'Sí' }],
    ['economicActivity', { economicActivity: 9999 }],
    ['contributorType', { contributorType: 'Persona' }],
    ['taxAdminClassification', { taxAdminClassification: 'normal' }],
    ['taxException', { taxException: 'Exento' }],
    ['reteicaPurchaseRate', { reteicaPurchaseRate: 1.5 }],
    ['reteicaPurchaseRate', { reteicaPurchaseRate: 'abc' }],
    ['termDays', { termDays: 10000 }],
    ['discountPercentage', { discountPercentage: 10.555 }],
    ['discountPercentage', { discountPercentage: 101 }],
    ['addressType', { addressType: 'Oficina' }],
    ['phones', { phones: '30012345678' }],
    ['phones', { phones: '3001234567, 6012345' }],
    ['emails', { emails: 'no-es-correo' }],
    ['emails', { emails: `${'a'.repeat(50)}@example.com` }],
    ['addressCity', { addressCity: 'Ciudad Inventada' }],
  ])('rechaza %s inválido: %j', (field, overrides) => {
    expect(errorsFor(overrides)).toEqual([field]);
  });

  it.each<Partial<RawThirdPartyRow>>([
    { thirdPartyType: 'Cliente,Proveedor' },
    { phones: '3001234567,6012345' },
    { emails: 'a@example.com,b@example.co' },
    { economicActivity: 10 },
    { economicActivity: '4711' },
    { reteicaPurchaseRate: '0,00966' },
    { discountPercentage: 12.5 },
    { termDays: 30, active: 'No', code: '123' },
    { identification: 'AB12345' },
  ])('acepta valores válidos: %j', (overrides) => {
    expect(errorsFor(overrides)).toEqual([]);
  });
});
