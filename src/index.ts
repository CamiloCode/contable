/**
 * Punto de entrada CLI (composition root).
 *
 *   npm run terceros -- enero-2026            Genera data/output/worldoffice-terceros-enero-2026.xlsx
 *                                             sobre la plantilla oficial y, si hay,
 *                                             worldoffice-terceros-rechazados-enero-2026.xlsx
 *   npm run terceros -- enero-2026 --simple   Igual, pero en un Excel simple (sin protección,
 *                                             listas desplegables, comentarios ni hoja LISTAS)
 *   npm run facturas -- enero-2026            Genera data/output/worldoffice-facturas-enero-2026.xlsx
 *                                             (cargue masivo) y, si hay, las notas crédito
 *                                             (saeplus-notas-credito-enero-2026.xlsx) y los rechazados
 *   npm run inspect -- <archivo.xlsx>           Muestra un resumen de las hojas de un Excel
 */
import { access, readdir, rm } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import {
  GenerateInvoicesFileUseCase,
  GenerateThirdPartiesFileUseCase,
} from './application/use-cases/index.js';
import { DEFAULTS, INVOICE_DEFAULTS } from './config/defaults.js';
import { streetWithoutCommas } from './domain/conversion/index.js';
import { AppError } from './domain/errors/index.js';
import { WORLD_OFFICE_MAX_ROWS_PER_SHEET } from './domain/world-office/index.js';
import { ExcelJsWorkbookReader, XlsxTemplateWriter } from './infrastructure/excel/index.js';
import { ExcelRejectedRecordsWriter } from './infrastructure/rejected/index.js';
import {
  createSaePlusBillingReportSource,
  ExcelBillingReportRowsWriter,
} from './infrastructure/sae-plus/index.js';
import { TemplateInvoicesFileWriter } from './infrastructure/world-office/invoices-import/index.js';
import {
  createExistingThirdPartiesSource,
  findExportFile,
} from './infrastructure/world-office/third-parties-export/index.js';
import {
  createThirdPartyImportSource,
  PlainThirdPartiesFileWriter,
  TemplateThirdPartiesFileWriter,
  ZodThirdPartyImportValidator,
} from './infrastructure/world-office/third-parties-import/index.js';

/**
 * Exportación "Empresas y personas" de World Office: la "Exportación Documento TD <fecha>.xlsx"
 * más reciente de data/input o, si no hay, el nombre anterior.
 */
const findWorldOfficeExportFile = (): Promise<string> =>
  findExportFile('data/input', 'worldoffice-terceros-existentes.xlsx');

const USAGE =
  'Uso: npm run terceros -- <mes-año> [--simple]  |  npm run facturas -- <mes-año>  |  npm run inspect -- <archivo.xlsx>';

const generateThirdParties = async (period: string, simple: boolean): Promise<void> => {
  const files = {
    saePlusFile: `data/input/saeplus-${period}.xlsx`,
    worldOfficeExportFile: await findWorldOfficeExportFile(),
    outputFile: `data/output/worldoffice-terceros-${period}.xlsx`,
    rejectedFile: `data/output/worldoffice-terceros-rechazados-${period}.xlsx`,
  };
  // World Office valida la plantilla: por defecto se escribe sobre la oficial.
  const writer = simple
    ? new PlainThirdPartiesFileWriter()
    : new TemplateThirdPartiesFileWriter(new XlsxTemplateWriter());
  const reader = new ExcelJsWorkbookReader();

  // Un archivo de rechazados de una ejecución anterior confundiría si ahora no hay errores.
  await rm(files.rejectedFile, { force: true });
  const result = await new GenerateThirdPartiesFileUseCase({
    billingReport: createSaePlusBillingReportSource(reader),
    existingThirdParties: createExistingThirdPartiesSource(reader),
    validator: new ZodThirdPartyImportValidator(),
    writer,
    rejectedWriter: new ExcelRejectedRecordsWriter(),
    defaults: DEFAULTS,
  }).execute(files);

  console.log(`SAE Plus:            ${files.saePlusFile}`);
  console.log(`World Office:        ${files.worldOfficeExportFile}`);
  console.log(`Ya existen:          ${result.existingCount}`);
  console.log(`Nuevos:              ${result.newCustomers.length}`);
  console.log(`Escritos:            ${result.writtenCount} -> ${files.outputFile}`);
  console.log(`Formato:             ${simple ? 'simple' : 'plantilla oficial'}`);

  if (result.rejectedCount > 0) {
    console.warn(`Rechazados:          ${result.rejectedCount} -> ${files.rejectedFile}`);
    process.exitCode = 2;
  } else {
    console.log('Rechazados:          0');
  }
};

/**
 * Borra el cargue de una ejecución anterior, también sus partes (`-parte-N-de-M`): si este mes
 * cabe en menos archivos, las partes viejas sobrantes confundirían al subirlas.
 */
const removeOutputParts = async (outputFile: string): Promise<void> => {
  const dir = dirname(outputFile);
  const stem = basename(outputFile, '.xlsx').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${stem}(-parte-\\d+-de-\\d+)?\\.xlsx$`);
  const names = await readdir(dir).catch(() => [] as string[]);
  await Promise.all(
    names.filter((n) => pattern.test(n)).map((n) => rm(join(dir, n), { force: true })),
  );
};

const generateInvoices = async (period: string): Promise<void> => {
  const files = {
    saePlusFile: `data/input/saeplus-${period}.xlsx`,
    worldOfficeExportFile: await findWorldOfficeExportFile(),
    // Generado antes con `npm run terceros -- <mes-año>`.
    thirdPartiesFile: `data/output/worldoffice-terceros-${period}.xlsx`,
    outputFile: `data/output/worldoffice-facturas-${period}.xlsx`,
    creditNotesFile: `data/output/saeplus-notas-credito-${period}.xlsx`,
    rejectedFile: `data/output/worldoffice-facturas-rechazados-${period}.xlsx`,
  };
  // Las facturas se validan contra los terceros nuevos del mes: deben generarse antes.
  if (
    !(await access(files.thirdPartiesFile).then(
      () => true,
      () => false,
    ))
  ) {
    console.error(`No existe ${files.thirdPartiesFile}.`);
    console.error(`Genera primero los terceros: npm run terceros -- ${period}`);
    process.exitCode = 1;
    return;
  }
  // Archivos opcionales de una ejecución anterior confundirían si ahora no aplican.
  await rm(files.creditNotesFile, { force: true });
  await rm(files.rejectedFile, { force: true });
  await removeOutputParts(files.outputFile);
  const reader = new ExcelJsWorkbookReader();
  const result = await new GenerateInvoicesFileUseCase({
    billingReport: createSaePlusBillingReportSource(reader),
    existingThirdParties: createExistingThirdPartiesSource(reader),
    newThirdParties: createThirdPartyImportSource(reader),
    writer: new TemplateInvoicesFileWriter(new XlsxTemplateWriter()),
    // Para el ingreso manual: la dirección con la misma regla de terceros (sin comas).
    creditNotesWriter: new ExcelBillingReportRowsWriter(reader, {
      Dirección: streetWithoutCommas,
    }),
    rejectedWriter: new ExcelRejectedRecordsWriter(),
    defaults: INVOICE_DEFAULTS,
  }).execute(files);

  console.log(`SAE Plus:            ${files.saePlusFile}`);
  console.log(`World Office:        ${files.worldOfficeExportFile}`);
  console.log(`Terceros nuevos:     ${files.thirdPartiesFile} (súbelo antes que las facturas)`);
  if (result.outputFiles.length === 1) {
    console.log(`Cargue masivo:       ${result.writtenCount} -> ${files.outputFile}`);
  } else {
    console.log(
      `Cargue masivo:       ${result.writtenCount} en ${result.outputFiles.length} archivos ` +
        `(máx. ${WORLD_OFFICE_MAX_ROWS_PER_SHEET} filas por pestaña):`,
    );
    for (const { file, count } of result.outputFiles) console.log(`  ${count} -> ${file}`);
  }
  if (result.unknownCustomersCount > 0) {
    console.warn(`Cliente no existe:   ${result.unknownCustomersCount} (ver rechazados)`);
  }
  console.log(
    result.creditNotesCount > 0
      ? `Notas crédito:       ${result.creditNotesCount} -> ${files.creditNotesFile}`
      : 'Notas crédito:       0',
  );
  if (result.rejectedCount > 0) {
    console.warn(`Rechazados:          ${result.rejectedCount} -> ${files.rejectedFile}`);
    process.exitCode = 2;
  } else {
    console.log('Rechazados:          0');
  }
};

const inspect = async (filePath: string): Promise<void> => {
  const workbook = await new ExcelJsWorkbookReader().read(filePath);
  for (const sheet of workbook.sheets) {
    console.log(`\n== ${sheet.name} (${sheet.rows.length} filas) ==`);
    console.table(sheet.rows.slice(0, 5));
  }
};

const main = async ([command, arg, ...options]: string[]): Promise<void> => {
  if (command === 'terceros' && arg) {
    await generateThirdParties(arg, options.includes('--simple'));
    return;
  }
  if (command === 'facturas' && arg) {
    await generateInvoices(arg);
    return;
  }
  if (command === 'inspect' && arg) {
    await inspect(arg);
    return;
  }
  console.error(USAGE);
  process.exitCode = 1;
};

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof AppError ? `[${error.code}] ${error.message}` : error);
  process.exitCode = 1;
});
