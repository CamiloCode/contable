import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ExcelJsWorkbookReader } from '../../../src/infrastructure/excel/index.js';
import { createExistingThirdPartiesSource } from '../../../src/infrastructure/world-office/third-parties-export/index.js';

const FIXTURE = fileURLToPath(
  new URL('../../fixtures/worldoffice-terceros-existentes-sample.xlsx', import.meta.url),
);

describe('Exportación World Office "Empresas y personas" (muestra ficticia)', () => {
  it('lee todos los terceros con todas sus columnas', async () => {
    const { records, errors } = await createExistingThirdPartiesSource(
      new ExcelJsWorkbookReader(),
    ).read(FIXTURE);

    expect(errors).toEqual([]);
    expect(records).toHaveLength(16);
    expect(records[2]).toMatchObject({
      exportRowNumber: 3,
      identificationType: 'NIT',
      identification: '900095028',
      firstNameOrBusinessName: 'SOLUCIONES EJEMPLO SAS',
      thirdPartyTypes: ['Cliente', 'Proveedor'],
      economicActivity: '4711',
      contributorType: 'Persona Jurídica',
      paymentMethod: 'Contado',
      termDays: 0,
      active: true,
      address: { city: 'Villavicencio, Meta', email: 'soluciones.empresa11@example.com' },
    });
    expect(records.filter((r) => r.isCustomer())).toHaveLength(14);
  });
});
