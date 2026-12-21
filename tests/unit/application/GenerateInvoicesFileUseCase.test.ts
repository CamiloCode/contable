import { describe, expect, it } from 'vitest';
import type {
  BillingReportRowsRequest,
  BillingReportRowsWriter,
  BillingReportSource,
  ExistingThirdPartiesSource,
  InvoiceImportWriter,
  RejectedRecordsWriter,
  RowError,
  ThirdPartyImportSource,
} from '../../../src/application/ports/index.js';
import type { RejectedRecord } from '../../../src/application/rejected/index.js';
import {
  GenerateInvoicesFileUseCase,
  partFileName,
} from '../../../src/application/use-cases/index.js';
import type { SaePlusBillingRecord } from '../../../src/domain/sae-plus/index.js';
import type { InvoiceImport } from '../../../src/domain/world-office/index.js';
import { saePlusBillingRecordSchema } from '../../../src/infrastructure/sae-plus/index.js';
import { TEST_INVOICE_DEFAULTS } from '../../helpers/invoiceDefaults.js';
import { aThirdPartyImport } from '../../helpers/thirdPartyImportBuilder.js';
import { anExistingThirdParty } from '../../helpers/worldOfficeExportRowBuilder.js';
import { aSaePlusRowWithTotals, type RawSaePlusRow } from '../../helpers/saePlusRowBuilder.js';

const record = (overrides: Partial<RawSaePlusRow>): SaePlusBillingRecord =>
  saePlusBillingRecordSchema.parse(aSaePlusRowWithTotals(overrides));

class SpyWriter<T> {
  calls: { filePath: string; items: readonly T[] }[] = [];

  write(filePath: string, items: readonly T[]): Promise<void> {
    this.calls.push({ filePath, items });
    return Promise.resolve();
  }
}

const FILES = {
  saePlusFile: 'sae.xlsx',
  worldOfficeExportFile: 'wo.xlsx',
  thirdPartiesFile: 'terceros.xlsx',
  outputFile: 'facturas.xlsx',
  creditNotesFile: 'saeplus-notas-credito.xlsx',
  rejectedFile: 'rechazados.xlsx',
};

class SpyRowsWriter implements BillingReportRowsWriter {
  calls: BillingReportRowsRequest[] = [];

  write(request: BillingReportRowsRequest): Promise<void> {
    this.calls.push(request);
    return Promise.resolve();
  }
}

/** Clientes ficticios que existen como tercero: 111..333 en World Office, 444 nuevo del mes. */
const EXISTING_IDS = ['111', '222', '333', '900123456'];
const NEW_IDS = ['444'];

const existingThirdParties = (
  ids: readonly string[] = EXISTING_IDS,
  errors: readonly RowError[] = [],
): ExistingThirdPartiesSource => ({
  read: () =>
    Promise.resolve({
      records: ids.map((identification) => anExistingThirdParty({ identification })),
      errors,
    }),
});

const newThirdParties = (
  ids: readonly string[] = NEW_IDS,
  errors: readonly RowError[] = [],
): ThirdPartyImportSource => ({
  read: () =>
    Promise.resolve({
      records: ids.map((identification) => aThirdPartyImport({ identification })),
      errors,
    }),
});

const run = async (
  records: readonly SaePlusBillingRecord[],
  saePlusRowErrors: readonly RowError[] = [],
  thirdParties: {
    existing?: ExistingThirdPartiesSource;
    new?: ThirdPartyImportSource;
  } = {},
  maxRowsPerSheet?: number,
) => {
  const writer = new SpyWriter<InvoiceImport>();
  const rejectedWriter = new SpyWriter<RejectedRecord>();
  const creditNotesWriter = new SpyRowsWriter();
  const billingReport: BillingReportSource = {
    read: () => Promise.resolve({ records, errors: saePlusRowErrors }),
  };
  const result = await new GenerateInvoicesFileUseCase({
    billingReport,
    existingThirdParties: thirdParties.existing ?? existingThirdParties(),
    newThirdParties: thirdParties.new ?? newThirdParties(),
    writer: writer satisfies InvoiceImportWriter,
    creditNotesWriter,
    rejectedWriter: rejectedWriter satisfies RejectedRecordsWriter,
    defaults: TEST_INVOICE_DEFAULTS,
    ...(maxRowsPerSheet === undefined ? {} : { maxRowsPerSheet }),
  }).execute(FILES);

  const numbers = (file: string) =>
    writer.calls.find((c) => c.filePath === file)?.items.map((i) => i.header.documentNumber);
  return { result, writer, creditNotesWriter, rejected: rejectedWriter.calls[0], numbers };
};

describe('partFileName', () => {
  it('no cambia el nombre si es un solo archivo', () => {
    expect(partFileName('data/output/facturas.xlsx', 1, 1)).toBe('data/output/facturas.xlsx');
  });

  it('agrega el número de parte antes de la extensión', () => {
    expect(partFileName('data/output/facturas-enero-2026.xlsx', 2, 3)).toBe(
      'data/output/facturas-enero-2026-parte-2-de-3.xlsx',
    );
  });

  it('agrega el número de parte al final si no hay extensión', () => {
    expect(partFileName('data.v1/facturas', 1, 2)).toBe('data.v1/facturas-parte-1-de-2');
  });
});

describe('GenerateInvoicesFileUseCase', () => {
  it('escribe todas las facturas en el cargue masivo si no hay notas crédito', async () => {
    const { result, numbers, writer, creditNotesWriter, rejected } = await run([
      record({ consecutive: 2, identification: 111 }),
      record({ consecutive: 1, identification: 222 }),
    ]);

    expect(numbers(FILES.outputFile)).toEqual([1, 2]);
    expect(writer.calls).toHaveLength(1);
    expect(creditNotesWriter.calls).toEqual([]);
    expect(rejected).toBeUndefined();
    expect(result).toEqual({
      writtenCount: 2,
      outputFiles: [{ file: FILES.outputFile, count: 2 }],
      unknownCustomersCount: 0,
      creditNotesCount: 0,
      rejectedCount: 0,
    });
  });

  it('parte el cargue en varios archivos si una pestaña supera el máximo de filas', async () => {
    const { result, numbers, writer } = await run(
      // Solo internet: una fila por factura en cada pestaña.
      [1, 2, 3, 4, 5].map((consecutive) =>
        record({ consecutive, identification: 111, tvBase: null, tvVat: null }),
      ),
      [],
      {},
      2,
    );

    expect(writer.calls.map((c) => c.filePath)).toEqual([
      'facturas-parte-1-de-3.xlsx',
      'facturas-parte-2-de-3.xlsx',
      'facturas-parte-3-de-3.xlsx',
    ]);
    expect(numbers('facturas-parte-1-de-3.xlsx')).toEqual([1, 2]);
    expect(numbers('facturas-parte-2-de-3.xlsx')).toEqual([3, 4]);
    expect(numbers('facturas-parte-3-de-3.xlsx')).toEqual([5]);
    expect(result.writtenCount).toBe(5);
    expect(result.outputFiles).toEqual([
      { file: 'facturas-parte-1-de-3.xlsx', count: 2 },
      { file: 'facturas-parte-2-de-3.xlsx', count: 2 },
      { file: 'facturas-parte-3-de-3.xlsx', count: 1 },
    ]);
  });

  it('usa el máximo de World Office (7000) si no se indica otro', async () => {
    const records = Array.from({ length: 7001 }, (_, i) =>
      record({ consecutive: i + 1, identification: 111, tvBase: null, tvVat: null }),
    );

    const { result } = await run(records);

    expect(result.outputFiles.map((f) => f.count)).toEqual([7000, 1]);
  });

  it('excluye solo la fila de la nota crédito y la copia aparte tal cual viene de SAE Plus', async () => {
    const { result, numbers, creditNotesWriter } = await run([
      record({ consecutive: 1, identification: 111 }),
      record({ consecutive: 2, identification: 222 }),
      record({ consecutive: 3, identification: 222 }),
      record({
        consecutive: 9,
        identification: 222,
        prefix: 'NC',
        documentType: 'NOTA CREDITO',
      }),
    ]);

    expect(numbers(FILES.outputFile)).toEqual([1, 2, 3]);
    expect(creditNotesWriter.calls).toHaveLength(1);
    expect(creditNotesWriter.calls[0]).toMatchObject({
      saePlusFile: FILES.saePlusFile,
      outputFile: FILES.creditNotesFile,
    });
    expect(creditNotesWriter.calls[0]?.records.map((r) => r.document.consecutive)).toEqual([9]);
    expect(result).toEqual({
      writtenCount: 3,
      outputFiles: [{ file: FILES.outputFile, count: 3 }],
      unknownCustomersCount: 0,
      creditNotesCount: 1,
      rejectedCount: 0,
    });
  });

  it('rechaza la factura cuyo IVA TV no es el 19 % de la base TV', async () => {
    const { result, numbers, rejected } = await run([
      record({ consecutive: 1, identification: 111, tvBase: 8403.36, tvVat: 1596.64 }),
      record({ consecutive: 2, identification: 222, tvBase: 8403.36, tvVat: 1000 }),
    ]);

    expect(numbers(FILES.outputFile)).toEqual([1]);
    expect(rejected?.items).toEqual([
      expect.objectContaining({
        source: 'SAE Plus',
        identification: '222',
        problems: [
          'Factura FVV-2: TV (Base TV / IVA TV): el IVA 1000.00 no corresponde al 19% de la ' +
            'base 8403.36 (debería ser 1596.64)',
        ],
      }),
    ]);
    expect(result).toMatchObject({ writtenCount: 1, rejectedCount: 1 });
  });

  it('Movimientos puede llenarse antes que Encabezados: la factura pasa entera al siguiente archivo', async () => {
    const tvAndInternet = { tvBase: 8403.36, tvVat: 1596.64, internetBase: 50000, internetVat: 0 };
    const internetOnly = { tvBase: null, tvVat: null, internetBase: 50000, internetVat: 0 };
    const { result, writer } = await run(
      [
        record({ consecutive: 1, identification: 111, ...tvAndInternet }),
        record({ consecutive: 2, identification: 111, ...internetOnly }),
        record({ consecutive: 3, identification: 111, ...tvAndInternet }),
        record({ consecutive: 4, identification: 111, ...internetOnly }),
      ],
      [],
      {},
      3,
    );

    // Encabezados nunca pasa de 3, pero la factura 3 dejaría Movimientos en 5.
    expect(result.outputFiles.map((f) => f.count)).toEqual([2, 2]);
    expect(writer.calls.map((c) => c.items.flatMap((i) => i.movements).length)).toEqual([3, 3]);
    expect(writer.calls.map((c) => c.items.flatMap((i) => i.payments).length)).toEqual([2, 2]);
    for (const call of writer.calls) {
      const numbers = call.items.map((i) => i.header.documentNumber);
      for (const movement of call.items.flatMap((i) => i.movements)) {
        expect(numbers).toContain(movement.documentNumber);
      }
    }
  });

  it('rechaza la factura cuyo Monto Total no es la suma de sus servicios', async () => {
    const { result, numbers, rejected } = await run([
      record({ consecutive: 1, identification: 111 }),
      record({ consecutive: 2, identification: 222, totalAmount: 99999 }),
    ]);

    expect(numbers(FILES.outputFile)).toEqual([1]);
    expect(rejected?.items).toEqual([
      expect.objectContaining({
        identification: '222',
        problems: [expect.stringMatching(/^Factura FVV-2: Monto Total 99999.00 no es/)],
      }),
    ]);
    expect(result.rejectedCount).toBe(1);
  });

  it('rechaza las facturas con NIT inválido y las filas ilegibles de SAE Plus', async () => {
    const { result, numbers, rejected } = await run(
      [
        record({ consecutive: 1, identification: 111 }),
        record({
          consecutive: 2,
          identificationType: 'NIT',
          personType: 'JURIDICO',
          identification: 9001234560,
        }),
      ],
      [{ row: 7, message: 'Fecha Emisión: fecha inválida' }],
    );

    expect(numbers(FILES.outputFile)).toEqual([1]);
    expect(rejected?.filePath).toBe(FILES.rejectedFile);
    expect(rejected?.items).toEqual([
      expect.objectContaining({
        source: 'SAE Plus',
        identification: '9001234560',
        problems: [expect.stringMatching(/^Factura FVV-2: NIT "9001234560"/)],
      }),
      { source: 'SAE Plus', row: 7, problems: ['Fecha Emisión: fecha inválida'] },
    ]);
    expect(result.rejectedCount).toBe(2);
  });

  it('acepta clientes que existen en World Office o en los terceros nuevos del mes', async () => {
    const { numbers, rejected } = await run([
      record({ consecutive: 1, identification: 111 }),
      record({ consecutive: 2, identification: 444 }),
    ]);

    expect(numbers(FILES.outputFile)).toEqual([1, 2]);
    expect(rejected).toBeUndefined();
  });

  it('compara el NIT sin dígito de verificación contra los terceros', async () => {
    const { numbers } = await run([
      record({
        consecutive: 1,
        identificationType: 'NIT',
        personType: 'JURIDICO',
        identification: 9001234568,
      }),
    ]);

    expect(numbers(FILES.outputFile)).toEqual([1]);
  });

  it('rechaza la factura cuyo cliente no existe como tercero', async () => {
    const { result, numbers, rejected } = await run([
      record({ consecutive: 1, identification: 111 }),
      record({ consecutive: 2, identification: 555 }),
      record({ consecutive: 3, identification: 555 }),
    ]);

    expect(numbers(FILES.outputFile)).toEqual([1]);
    expect(rejected?.items).toEqual([
      expect.objectContaining({
        identification: '555',
        problems: [
          expect.stringMatching(/^Factura FVV-2: Cliente "555" no existe en World Office/),
        ],
      }),
      expect.objectContaining({
        identification: '555',
        problems: [expect.stringMatching(/^Factura FVV-3: Cliente "555" no existe/)],
      }),
    ]);
    expect(result).toMatchObject({ writtenCount: 1, unknownCustomersCount: 2, rejectedCount: 2 });
  });

  it('reporta las filas ilegibles de los archivos de terceros', async () => {
    const { rejected } = await run([record({ consecutive: 1, identification: 111 })], [], {
      existing: existingThirdParties(EXISTING_IDS, [{ row: 4, message: 'malo' }]),
      new: newThirdParties(NEW_IDS, [{ row: 5, message: 'feo' }]),
    });

    expect(rejected?.items).toEqual([
      { source: 'World Office (exportación)', row: 4, problems: ['malo'] },
      { source: 'World Office (terceros nuevos)', row: 5, problems: ['feo'] },
    ]);
  });

  it('propaga los errores inesperados', async () => {
    const billingReport: BillingReportSource = {
      read: () => Promise.resolve({ records: [record({})], errors: [] }),
    };
    const failing: InvoiceImportWriter = { write: () => Promise.reject(new Error('disco lleno')) };

    await expect(
      new GenerateInvoicesFileUseCase({
        billingReport,
        existingThirdParties: existingThirdParties(),
        newThirdParties: newThirdParties(),
        writer: failing,
        creditNotesWriter: new SpyRowsWriter(),
        rejectedWriter: new SpyWriter<RejectedRecord>(),
        defaults: TEST_INVOICE_DEFAULTS,
      }).execute(FILES),
    ).rejects.toThrow('disco lleno');
  });
});
