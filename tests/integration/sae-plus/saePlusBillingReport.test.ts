import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ReadResult } from '../../../src/application/ports/index.js';
import type { SaePlusBillingRecord } from '../../../src/domain/sae-plus/index.js';
import { ExcelJsWorkbookReader } from '../../../src/infrastructure/excel/index.js';
import { createSaePlusBillingReportSource } from '../../../src/infrastructure/sae-plus/index.js';

const FIXTURE = fileURLToPath(new URL('../../fixtures/saeplus-sample.xlsx', import.meta.url));

describe('Reporte SAE Plus (archivo de muestra con datos ficticios)', () => {
  let result: ReadResult<SaePlusBillingRecord>;
  let records: readonly SaePlusBillingRecord[];

  beforeAll(async () => {
    result = await createSaePlusBillingReportSource(new ExcelJsWorkbookReader()).read(FIXTURE);
    records = result.records;
  });

  const byIdentification = (id: string): SaePlusBillingRecord[] =>
    records.filter((r) => r.customer.identification === id);

  it('lee todas las filas sin errores', () => {
    expect(result.errors).toEqual([]);
    expect(records).toHaveLength(38);
    expect(new Set(records.map((r) => r.customer.identification)).size).toBe(25);
  });

  it('lee la nota crédito con todas sus columnas', () => {
    const [creditNote] = records;

    expect(creditNote?.document).toMatchObject({
      consecutive: 10,
      prefix: 'NC',
      type: 'NOTA CREDITO',
      issueDate: new Date(Date.UTC(2026, 0, 29)),
      dianStatus: 'ACEPTADO',
    });
    expect(creditNote?.document.period.toString()).toBe('01/2026');
    expect(creditNote?.customer).toMatchObject({
      identificationType: 'CC',
      identification: '1000007919',
      fullName: 'ANA MARIA PEREZ ROJAS',
      firstNames: 'ANA MARIA',
      lastNames: 'PEREZ ROJAS',
      phone: '3000001111',
      email: 'ANA.PEREZ0@EXAMPLE.COM',
    });
    expect(creditNote?.subscription.address).toMatchObject({
      street: 'CL 10 SUR # 20-10, SAMAN',
      neighborhood: 'SAMAN',
      municipality: 'VILLAVICENCIO',
    });
    expect(creditNote?.amounts).toMatchObject({ base: 60000, vat: 0, total: 60000 });
  });

  it('cubre los tipos de identificación y de persona del reporte', () => {
    const types = new Set(records.map((r) => r.customer.identificationType));
    expect([...types].sort()).toEqual(['CC', 'CE', 'NIT', 'PPT']);

    const legalEntities = records.filter((r) => r.customer.isLegalEntity());
    expect(legalEntities.map((r) => r.customer.fullName)).toEqual([
      'SOLUCIONES EJEMPLO SAS',
      'CONSTRUCCIONES DEMO SAS',
    ]);
    expect(legalEntities.every((r) => r.customer.lastNames === undefined)).toBe(true);
  });

  it('incluye un NIT registrado como persona natural', () => {
    const [office] = byIdentification('9001425424');
    expect(office?.customer).toMatchObject({
      identificationType: 'NIT',
      personType: 'NATURAL',
      lastNames: 'EJEMPLO',
    });
  });

  it('normaliza dobles espacios en nombres', () => {
    const [customer] = byIdentification('70023757');
    expect(customer?.customer.fullName).toBe('LUISA TORRES MORALES');
  });

  it('conserva clientes sin correo y correos con formato inválido (se validan al generar)', () => {
    expect(records.filter((r) => r.customer.email === undefined).length).toBeGreaterThan(0);
    expect(records.map((r) => r.customer.email)).toContain('USUARIO 10020@EXAMPLE.COM');
  });

  it('incluye un cliente con varios abonados (direcciones distintas)', () => {
    const rows = byIdentification('1000063352');
    expect(new Set(rows.map((r) => r.subscription.subscriberNumber)).size).toBe(2);
    expect(new Set(rows.map((r) => r.subscription.address.street)).size).toBe(2);
  });

  it('incluye un cliente con varias facturas del mismo abonado', () => {
    const rows = byIdentification('70134623');
    expect(rows.map((r) => r.document.period.toString())).toEqual([
      '02/2026',
      '12/2025',
      '01/2026',
    ]);
    expect(new Set(rows.map((r) => r.subscription.subscriberNumber)).size).toBe(1);
  });

  it('lee desgloses opcionales por servicio', () => {
    const tvOnly = records.find((r) => r.subscription.generalServiceType === 'TV');
    expect(tvOnly?.amounts.internetBase).toBeUndefined();
    expect(tvOnly?.amounts.tvBase).toBeGreaterThan(0);
  });
});
