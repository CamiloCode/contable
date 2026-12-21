import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  FindNewCustomersUseCase,
  type FindNewCustomersResult,
} from '../../../src/application/use-cases/index.js';
import { ExcelJsWorkbookReader } from '../../../src/infrastructure/excel/index.js';
import { createSaePlusBillingReportSource } from '../../../src/infrastructure/sae-plus/index.js';
import { createExistingThirdPartiesSource } from '../../../src/infrastructure/world-office/third-parties-export/index.js';

const fixture = (name: string): string =>
  fileURLToPath(new URL(`../../fixtures/${name}`, import.meta.url));

describe('Comparación SAE Plus vs exportación World Office (muestras ficticias)', () => {
  let result: FindNewCustomersResult;

  beforeAll(async () => {
    const reader = new ExcelJsWorkbookReader();
    result = await new FindNewCustomersUseCase(
      createSaePlusBillingReportSource(reader),
      createExistingThirdPartiesSource(reader),
    ).execute({
      saePlusFile: fixture('saeplus-sample.xlsx'),
      worldOfficeExportFile: fixture('worldoffice-terceros-existentes-sample.xlsx'),
    });
  });

  it('lee ambos archivos sin errores', () => {
    expect(result.saePlusRowErrors).toEqual([]);
    expect(result.worldOfficeRowErrors).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  it('encuentra 13 clientes existentes y 12 nuevos', () => {
    expect(result.existingCount).toBe(13);
    expect(result.newCustomers.map((c) => c.identification)).toEqual([
      { type: 'Cédula de ciudadanía', number: '70023757' },
      { type: 'Cédula de ciudadanía', number: '70047514' },
      { type: 'Cédula de ciudadanía', number: '70055433' },
      { type: 'Cédula de ciudadanía', number: '1000071271' },
      { type: 'Cédula de Extranjería', number: '70079190' },
      { type: 'NIT', number: '900102947' },
      { type: 'Cédula de ciudadanía', number: '1000110866' },
      { type: 'Cédula de ciudadanía', number: '70118785' },
      { type: 'Cédula de ciudadanía', number: '1000126704' },
      { type: 'Cédula de Extranjería', number: '70134623' },
      { type: 'Cédula de ciudadanía', number: '70166299' },
      { type: 'Cédula de ciudadanía', number: '70190056' },
    ]);
  });

  it('incluye todas las filas del reporte de cada cliente nuevo', () => {
    const multiAddress = result.newCustomers.find((c) => c.identification.number === '1000110866');
    const multiInvoice = result.newCustomers.find((c) => c.identification.number === '70134623');

    expect(multiAddress?.records).toHaveLength(2);
    expect(multiInvoice?.records).toHaveLength(3);
  });
});
