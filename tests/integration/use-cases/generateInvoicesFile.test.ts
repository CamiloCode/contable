import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  GenerateInvoicesFileUseCase,
  type GenerateInvoicesFileResult,
  GenerateThirdPartiesFileUseCase,
} from '../../../src/application/use-cases/index.js';
import { DEFAULTS } from '../../../src/config/defaults.js';
import {
  ExcelJsWorkbookReader,
  FileReadError,
  type Row,
  selectSheet,
  XlsxTemplateWriter,
} from '../../../src/infrastructure/excel/index.js';
import { ExcelRejectedRecordsWriter } from '../../../src/infrastructure/rejected/index.js';
import {
  createSaePlusBillingReportSource,
  ExcelBillingReportRowsWriter,
} from '../../../src/infrastructure/sae-plus/index.js';
import { TemplateInvoicesFileWriter } from '../../../src/infrastructure/world-office/invoices-import/index.js';
import { createExistingThirdPartiesSource } from '../../../src/infrastructure/world-office/third-parties-export/index.js';
import {
  createThirdPartyImportSource,
  TemplateThirdPartiesFileWriter,
  ZodThirdPartyImportValidator,
} from '../../../src/infrastructure/world-office/third-parties-import/index.js';
import { streetWithoutCommas } from '../../../src/domain/conversion/index.js';
import { TEST_INVOICE_DEFAULTS } from '../../helpers/invoiceDefaults.js';

/** Reporte SAE Plus con datos ficticios: 37 facturas y 1 nota crédito (cliente 1000007919). */
const fixture = (name: string) => fileURLToPath(new URL(`../../fixtures/${name}`, import.meta.url));
const SAE_PLUS = fixture('saeplus-sample.xlsx');
/** Exportación de World Office ficticia: tiene solo parte de los clientes del reporte. */
const WORLD_OFFICE_EXPORT = fixture('worldoffice-terceros-existentes-sample.xlsx');

describe('Generación del cargue de facturas (SAE Plus ficticio -> World Office)', () => {
  const reader = new ExcelJsWorkbookReader();
  let dir: string;
  let files: {
    saePlusFile: string;
    worldOfficeExportFile: string;
    thirdPartiesFile: string;
    outputFile: string;
    creditNotesFile: string;
    rejectedFile: string;
  };
  let result: GenerateInvoicesFileResult;

  const sheetRows = async (file: string, sheet: string): Promise<Row[]> =>
    selectSheet(await reader.read(file), sheet).rows.slice(1);
  const headerRows = (file: string): Promise<Row[]> => sheetRows(file, 'Encabezados');

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'contable-facturas-'));
    files = {
      saePlusFile: SAE_PLUS,
      worldOfficeExportFile: WORLD_OFFICE_EXPORT,
      thirdPartiesFile: join(dir, 'terceros.xlsx'),
      outputFile: join(dir, 'facturas.xlsx'),
      creditNotesFile: join(dir, 'saeplus-notas-credito.xlsx'),
      rejectedFile: join(dir, 'facturas-rechazados.xlsx'),
    };
    // Mismo orden que el proceso real: primero los terceros nuevos, después las facturas.
    await new GenerateThirdPartiesFileUseCase({
      billingReport: createSaePlusBillingReportSource(reader),
      existingThirdParties: createExistingThirdPartiesSource(reader),
      validator: new ZodThirdPartyImportValidator(),
      writer: new TemplateThirdPartiesFileWriter(new XlsxTemplateWriter()),
      rejectedWriter: new ExcelRejectedRecordsWriter(),
      defaults: DEFAULTS,
    }).execute({
      saePlusFile: SAE_PLUS,
      worldOfficeExportFile: WORLD_OFFICE_EXPORT,
      outputFile: files.thirdPartiesFile,
      rejectedFile: join(dir, 'terceros-rechazados.xlsx'),
    });

    result = await new GenerateInvoicesFileUseCase({
      billingReport: createSaePlusBillingReportSource(reader),
      existingThirdParties: createExistingThirdPartiesSource(reader),
      newThirdParties: createThirdPartyImportSource(reader),
      writer: new TemplateInvoicesFileWriter(new XlsxTemplateWriter()),
      creditNotesWriter: new ExcelBillingReportRowsWriter(reader, {
        Dirección: streetWithoutCommas,
      }),
      rejectedWriter: new ExcelRejectedRecordsWriter(),
      defaults: TEST_INVOICE_DEFAULTS,
    }).execute(files);
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('carga todas las facturas y deja fuera solo la nota crédito', () => {
    expect(result).toEqual({
      writtenCount: 37,
      outputFiles: [{ file: files.outputFile, count: 37 }],
      unknownCustomersCount: 0,
      creditNotesCount: 1,
      rejectedCount: 0,
    });
  });

  it('escribe el cargue masivo ordenado por consecutivo, incluido el cliente con nota crédito', async () => {
    const rows = await headerRows(files.outputFile);

    expect(rows).toHaveLength(37);
    expect(rows[0]?.slice(0, 9)).toEqual([
      'EMPRESA DE PRUEBA SAS',
      'FVV',
      200001,
      new Date(Date.UTC(2026, 0, 28)),
      900000001,
      70015838,
      'Factura de Venta',
      'Contado',
      new Date(Date.UTC(2026, 0, 28)),
    ]);
    const numbers = rows.map((r) => r[2] as number);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    expect(rows.filter((r) => r[5] === 1000007919).map((r) => r[2])).toEqual([200036, 200037]);
    expect(rows.map((r) => r[1])).not.toContain('NC');
  });

  it('Encabezados y Detalles del Pago tienen el mismo número de filas: un pago por factura', async () => {
    const headers = await headerRows(files.outputFile);
    const payments = await sheetRows(files.outputFile, 'Detalles del Pago');

    expect(payments).toHaveLength(headers.length);
    expect(payments.map((r) => r[2])).toEqual(headers.map((r) => r[2]));
  });

  it('cada movimiento pertenece a una factura del encabezado', async () => {
    const numbers = new Set((await headerRows(files.outputFile)).map((r) => r[2]));
    const movements = await sheetRows(files.outputFile, 'Movimientos de Inventarios');

    expect(movements.length).toBeGreaterThanOrEqual(numbers.size);
    for (const row of movements) expect(numbers).toContain(row[2]);
  });

  it('los clientes con NIT van sin dígito de verificación', async () => {
    const customers = (await headerRows(files.outputFile)).map((r) => r[5]);

    expect(customers).toEqual(expect.arrayContaining([900095028, 900102947, 900142542]));
  });

  it('copia la nota crédito con la fila de SAE Plus, solo con la dirección sin comas', async () => {
    const source = (await reader.read(SAE_PLUS)).sheets[0]?.rows ?? [];
    const creditNotes = (await reader.read(files.creditNotesFile)).sheets[0]?.rows ?? [];
    const sourceCreditNote = source.filter((r) => r[11] === 'NOTA CREDITO');

    const address = (source[0] ?? []).indexOf('Dirección');
    const withoutCommas = sourceCreditNote.map((row) =>
      row.map((cell, i) => (i === address ? streetWithoutCommas(String(cell)) : cell)),
    );

    expect(sourceCreditNote).toHaveLength(1);
    expect(creditNotes.slice(1)).toEqual(withoutCommas);
    expect(String(creditNotes[1]?.[address])).not.toContain(',');
    expect(creditNotes[0]?.slice(1)).toEqual(source[0]?.slice(1));
  });

  it('todos los clientes existen como tercero (World Office o terceros nuevos)', async () => {
    const reader2 = new ExcelJsWorkbookReader();
    const existing = await createExistingThirdPartiesSource(reader2).read(WORLD_OFFICE_EXPORT);
    const created = await createThirdPartyImportSource(reader2).read(files.thirdPartiesFile);
    const known = new Set(
      [...existing.records, ...created.records].map((t) => Number(t.identification)),
    );

    expect(created.records.length).toBeGreaterThan(0);
    for (const row of await headerRows(files.outputFile)) expect(known).toContain(row[5]);
  });

  it('no crea el archivo de rechazados si no hay', async () => {
    await expect(stat(files.rejectedFile)).rejects.toThrow();
  });

  it('falla si todavía no se generó el archivo de terceros nuevos del mes', async () => {
    await expect(
      new GenerateInvoicesFileUseCase({
        billingReport: createSaePlusBillingReportSource(reader),
        existingThirdParties: createExistingThirdPartiesSource(reader),
        newThirdParties: createThirdPartyImportSource(reader),
        writer: new TemplateInvoicesFileWriter(new XlsxTemplateWriter()),
        creditNotesWriter: new ExcelBillingReportRowsWriter(reader),
        rejectedWriter: new ExcelRejectedRecordsWriter(),
        defaults: TEST_INVOICE_DEFAULTS,
      }).execute({ ...files, thirdPartiesFile: join(dir, 'no-existe.xlsx') }),
    ).rejects.toThrow(FileReadError);
  });
});
