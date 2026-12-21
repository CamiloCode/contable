import { describe, expect, it } from 'vitest';
import {
  BillingPeriod,
  SaePlusAddress,
  SaePlusAmounts,
  SaePlusBillingRecord,
  SaePlusCustomer,
  SaePlusDocument,
  SaePlusSubscription,
} from '../../../../src/domain/sae-plus/index.js';
import { saePlusBillingRecordSchema } from '../../../../src/infrastructure/sae-plus/index.js';
import { aSaePlusRow, type RawSaePlusRow } from '../../../helpers/saePlusRowBuilder.js';

const parse = (overrides: Partial<RawSaePlusRow> = {}): SaePlusBillingRecord =>
  saePlusBillingRecordSchema.parse(aSaePlusRow(overrides));

const errorsFor = (overrides: Partial<RawSaePlusRow>): string[] => {
  const result = saePlusBillingRecordSchema.safeParse(aSaePlusRow(overrides));
  return result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
};

describe('saePlusBillingRecordSchema', () => {
  it('convierte la fila en la estructura de clases con todos los campos', () => {
    const record = parse();

    expect(record).toBeInstanceOf(SaePlusBillingRecord);
    expect(record.customer).toStrictEqual(
      new SaePlusCustomer({
        identificationType: 'CC',
        identification: '70015838',
        fullName: 'CARLOS JOSE CASTRO',
        firstNames: 'CARLOS JOSE',
        lastNames: 'CASTRO',
        personType: 'NATURAL',
        phone: '3000002222',
        email: 'CARLOS.CASTRO1@EXAMPLE.COM',
        affinityGroup: 'ESPECIAL',
      }),
    );
    expect(record.subscription).toStrictEqual(
      new SaePlusSubscription({
        subscriberNumber: 90001,
        generalServiceType: 'INTERNET, TV',
        serviceType: 'COM-BO FTTH INT',
        detail: 'PLAN 100 GTV, TV ESPECIAL',
        billedItem: 'PLAN 100 GTV',
        address: new SaePlusAddress({
          street: 'CR 11 SUR # 21-11, VILLA LORENA',
          neighborhood: 'VILLA LORENA',
          zone: 'MONTECARLO',
          municipality: 'VILLAVICENCIO',
          socialStratum: 'ESTRATO 1',
        }),
      }),
    );
    expect(record.document).toStrictEqual(
      new SaePlusDocument({
        consecutive: 200001,
        prefix: 'FVV',
        type: 'FACTURA',
        issueDate: new Date(Date.UTC(2026, 0, 28)),
        dianStatus: 'ACEPTADO',
        period: new BillingPeriod(2, 2026),
      }),
    );
    expect(record.amounts).toStrictEqual(
      new SaePlusAmounts({
        base: 58403.36,
        vat: 1596.64,
        total: 60000,
        internetBase: 50000,
        internetVat: 0,
        tvBase: 8403.36,
        tvVat: 1596.64,
        streamingAppBase: undefined,
        streamingAppVat: undefined,
      }),
    );
  });

  it('limpia espacios sobrantes en los textos', () => {
    const { customer } = parse({ fullName: ' LUISA  TORRES ', firstNames: 'LUISA ' });

    expect(customer.fullName).toBe('LUISA TORRES');
    expect(customer.firstNames).toBe('LUISA');
  });

  it('acepta campos opcionales vacíos (apellido, correo, desgloses)', () => {
    const record = parse({ lastNames: null, email: '  ', tvBase: null, tvVat: null });

    expect(record.customer.lastNames).toBeUndefined();
    expect(record.customer.email).toBeUndefined();
    expect(record.amounts.tvBase).toBeUndefined();
  });

  it('acepta la fecha como celda de tipo fecha', () => {
    const date = new Date(Date.UTC(2026, 0, 29));
    expect(parse({ issueDate: date }).document.issueDate).toEqual(date);
  });

  it('identifica personas jurídicas', () => {
    expect(parse({ personType: 'JURIDICO' }).customer.isLegalEntity()).toBe(true);
    expect(parse().customer.isLegalEntity()).toBe(false);
  });

  it.each<[string, Partial<RawSaePlusRow>]>([
    ['identificationType', { identificationType: 'TI' }],
    ['identification', { identification: '123 456' }],
    ['identification', { identification: null }],
    ['fullName', { fullName: '   ' }],
    ['issueDate', { issueDate: '2026-01-28' }],
    ['issueDate', { issueDate: '31/02/2026' }],
    ['period', { period: '13/2026' }],
    ['documentType', { documentType: 'RECIBO' }],
    ['baseAmount', { baseAmount: null }],
    ['totalAmount', { totalAmount: 'abc' }],
    ['consecutive', { consecutive: 1.5 }],
    ['phone', { phone: '300-123' }],
    ['personType', { personType: 'MIXTO' }],
  ])('rechaza %s inválido: %j', (field, overrides) => {
    expect(errorsFor(overrides)).toEqual([field]);
  });
});
