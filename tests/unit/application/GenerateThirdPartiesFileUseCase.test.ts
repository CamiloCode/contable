import { describe, expect, it } from 'vitest';
import type {
  BillingReportSource,
  ExistingThirdPartiesSource,
  ReadResult,
  RejectedRecordsWriter,
  RowError,
  ThirdPartyImportValidator,
  ThirdPartyImportWriter,
} from '../../../src/application/ports/index.js';
import type { RejectedRecord } from '../../../src/application/rejected/index.js';
import { GenerateThirdPartiesFileUseCase } from '../../../src/application/use-cases/index.js';
import { DEFAULTS } from '../../../src/config/defaults.js';
import type { SaePlusBillingRecord } from '../../../src/domain/sae-plus/index.js';
import type {
  ThirdPartyImport,
  WorldOfficeThirdParty,
} from '../../../src/domain/world-office/index.js';
import { saePlusBillingRecordSchema } from '../../../src/infrastructure/sae-plus/index.js';
import { anExistingThirdParty } from '../../helpers/worldOfficeExportRowBuilder.js';
import { aSaePlusRow, type RawSaePlusRow } from '../../helpers/saePlusRowBuilder.js';

const billingRecord = (overrides: Partial<RawSaePlusRow>): SaePlusBillingRecord =>
  saePlusBillingRecordSchema.parse(aSaePlusRow(overrides));

const source = <T>(result: ReadResult<T>) => ({ read: () => Promise.resolve(result) });

class SpyWriter<T> {
  calls: { filePath: string; items: readonly T[] }[] = [];

  write(filePath: string, items: readonly T[]): Promise<void> {
    this.calls.push({ filePath, items });
    return Promise.resolve();
  }
}

/** Validador de prueba: rechaza los terceros sin primer apellido (salvo NIT). */
const validator: ThirdPartyImportValidator = {
  validate: (t) =>
    t.identificationType !== 'NIT' && t.firstLastName === undefined
      ? ['Primer Apellido *: Campo obligatorio']
      : [],
};

const run = async (
  records: readonly SaePlusBillingRecord[],
  saePlusRowErrors: readonly RowError[] = [],
) => {
  const writer = new SpyWriter<ThirdPartyImport>();
  const rejectedWriter = new SpyWriter<RejectedRecord>();
  const existing: readonly WorldOfficeThirdParty[] = [
    anExistingThirdParty({ identification: '111' }),
  ];
  const result = await new GenerateThirdPartiesFileUseCase({
    billingReport: source({ records, errors: saePlusRowErrors }) satisfies BillingReportSource,
    existingThirdParties: source({
      records: existing,
      errors: [],
    }) satisfies ExistingThirdPartiesSource,
    validator,
    writer: writer satisfies ThirdPartyImportWriter,
    rejectedWriter: rejectedWriter satisfies RejectedRecordsWriter,
    defaults: DEFAULTS,
  }).execute({
    saePlusFile: 'sae.xlsx',
    worldOfficeExportFile: 'wo.xlsx',
    outputFile: 'out.xlsx',
    rejectedFile: 'rechazados.xlsx',
  });
  return { result, written: writer.calls[0], rejected: rejectedWriter.calls[0] };
};

describe('GenerateThirdPartiesFileUseCase', () => {
  it('escribe solo los clientes nuevos válidos y no crea archivo de rechazados si no hay', async () => {
    const { result, written, rejected } = await run([
      billingRecord({ identification: 111 }),
      billingRecord({ identification: 222, phone: 3001112222 }),
    ]);

    expect(result).toMatchObject({ existingCount: 1, writtenCount: 1, rejectedCount: 0 });
    expect(written?.filePath).toBe('out.xlsx');
    expect(written?.items).toEqual([
      expect.objectContaining({
        identificationType: 'Cédula de ciudadanía',
        identification: '222',
        phones: '3001112222',
        thirdPartyType: DEFAULTS.thirdPartyType,
      }),
    ]);
    expect(rejected).toBeUndefined();
  });

  it('envía a rechazados los clientes que no cumplen las reglas, con sus datos', async () => {
    const { result, written, rejected } = await run([
      billingRecord({ identification: 222 }),
      billingRecord({ identification: 333, municipality: 'GOTHAM', fullName: 'ANA GOTHAM' }),
      billingRecord({ identification: 444, lastNames: null, phone: 3004440000 }),
      billingRecord({ identification: '9001234567', identificationType: 'NIT' }),
    ]);

    expect(result).toMatchObject({ writtenCount: 1, rejectedCount: 3 });
    expect(written?.items).toHaveLength(1);
    expect(rejected?.filePath).toBe('rechazados.xlsx');

    const [nit, city, lastName] = rejected?.items ?? [];
    expect(nit).toMatchObject({ source: 'SAE Plus', identification: '9001234567' });
    expect(nit?.problems[0]).toContain('dígito de verificación');
    expect(city).toMatchObject({ customerName: 'ANA GOTHAM', municipality: 'GOTHAM' });
    expect(city?.problems[0]).toContain('GOTHAM');
    expect(lastName).toMatchObject({
      phone: '3004440000',
      problems: ['Primer Apellido *: Campo obligatorio'],
    });
  });

  it('incluye las filas que no se pudieron leer, agrupadas por número de fila', async () => {
    const { result, rejected } = await run(
      [billingRecord({ identification: 222 })],
      [
        { row: 3, message: 'Inicial: inválido' },
        { row: 3, message: 'Periodo: inválido' },
      ],
    );

    expect(result.rejectedCount).toBe(1);
    expect(rejected?.items).toEqual([
      { source: 'SAE Plus', row: 3, problems: ['Inicial: inválido', 'Periodo: inválido'] },
    ]);
  });
});
