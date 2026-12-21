import {
  type CustomerError,
  type InvoiceDefaults,
  splitByDocumentType,
  toInvoiceImport,
  UnknownCustomerError,
} from '../../domain/conversion/index.js';
import { AppError } from '../../domain/errors/index.js';
import type { SaePlusBillingRecord } from '../../domain/sae-plus/index.js';
import {
  type InvoiceImport,
  invoiceRowsPerSheet,
  splitIntoImportBatches,
  WORLD_OFFICE_MAX_ROWS_PER_SHEET,
} from '../../domain/world-office/index.js';
import type {
  BillingReportRowsWriter,
  BillingReportSource,
  ExistingThirdPartiesSource,
  InvoiceImportWriter,
  RejectedRecordsWriter,
  ThirdPartyImportSource,
} from '../ports/index.js';
import { toRejectedRecords } from '../rejected/index.js';

export interface GenerateInvoicesFileDependencies {
  readonly billingReport: BillingReportSource;
  /** Terceros que ya existen en World Office (exportación "Empresas y personas"). */
  readonly existingThirdParties: ExistingThirdPartiesSource;
  /** Terceros nuevos del mes, generados con `npm run terceros` (se suben antes que las facturas). */
  readonly newThirdParties: ThirdPartyImportSource;
  readonly writer: InvoiceImportWriter;
  /** Copia las filas de las notas crédito tal como vienen en SAE Plus. */
  readonly creditNotesWriter: BillingReportRowsWriter;
  readonly rejectedWriter: RejectedRecordsWriter;
  readonly defaults: InvoiceDefaults;
  /** Máximo de filas por pestaña y archivo (límite de World Office Cloud). */
  readonly maxRowsPerSheet?: number;
}

export interface GenerateInvoicesFileInput {
  /** Reporte de facturación de SAE Plus del mes. */
  readonly saePlusFile: string;
  /** Exportación "Empresas y personas" de World Office. */
  readonly worldOfficeExportFile: string;
  /** Archivo de importación de terceros nuevos del mes. */
  readonly thirdPartiesFile: string;
  /**
   * Cargue masivo de facturas para World Office. Si no cabe en un archivo se parte en varios:
   * `facturas-parte-1-de-2.xlsx`, `facturas-parte-2-de-2.xlsx`...
   */
  readonly outputFile: string;
  /** Notas crédito, filas exactas de SAE Plus, para ingresar a mano (solo si hay alguna). */
  readonly creditNotesFile: string;
  /** Registros que no se pueden cargar (solo se crea si hay alguno). */
  readonly rejectedFile: string;
}

export interface GenerateInvoicesFileResult {
  /** Facturas escritas en el cargue masivo (sumando todos sus archivos). */
  readonly writtenCount: number;
  /** Archivos del cargue masivo, en el orden en que se suben, con las facturas de cada uno. */
  readonly outputFiles: readonly { readonly file: string; readonly count: number }[];
  /** Facturas rechazadas porque el cliente no existe como tercero. */
  readonly unknownCustomersCount: number;
  /** Notas crédito copiadas a su archivo aparte. */
  readonly creditNotesCount: number;
  /** Registros escritos en el archivo de rechazados (0 si no se creó). */
  readonly rejectedCount: number;
}

/** `facturas.xlsx` → `facturas-parte-2-de-3.xlsx`; si es un solo archivo, el nombre no cambia. */
export const partFileName = (file: string, part: number, totalParts: number): string => {
  if (totalParts === 1) return file;
  const dot = file.lastIndexOf('.');
  const suffix = `-parte-${part}-de-${totalParts}`;
  return dot > file.lastIndexOf('/')
    ? `${file.slice(0, dot)}${suffix}${file.slice(dot)}`
    : `${file}${suffix}`;
};

/**
 * Genera el cargue masivo de facturas de World Office a partir del reporte de SAE Plus.
 * Todas las facturas (FVV) van al cargue masivo; las filas de nota crédito (NC) no, y se
 * copian a un archivo aparte para ingresarlas a mano.
 * Antes de escribir se verifica que el cliente de cada factura exista como tercero (en World
 * Office o en los terceros nuevos del mes); si no, World Office rechazaría el cargue, así que
 * esa factura va a rechazados.
 */
export class GenerateInvoicesFileUseCase {
  constructor(private readonly deps: GenerateInvoicesFileDependencies) {}

  async execute(input: GenerateInvoicesFileInput): Promise<GenerateInvoicesFileResult> {
    const report = await this.deps.billingReport.read(input.saePlusFile);
    const { invoices, creditNotes } = splitByDocumentType(report.records);
    const existing = await this.deps.existingThirdParties.read(input.worldOfficeExportFile);
    const newThirdParties = await this.deps.newThirdParties.read(input.thirdPartiesFile);
    const knownCustomers = new Set([
      ...existing.records.map((t) => t.identification),
      ...newThirdParties.records.map((t) => t.identification),
    ]);

    const { converted, errors, unknownCustomersCount } = this.convertAll(invoices, knownCustomers);
    const batches = splitIntoImportBatches(
      converted,
      invoiceRowsPerSheet,
      this.deps.maxRowsPerSheet ?? WORLD_OFFICE_MAX_ROWS_PER_SHEET,
    );
    const outputFiles = batches.map((batch, i) => ({
      file: partFileName(input.outputFile, i + 1, batches.length),
      count: batch.length,
    }));
    for (const [i, batch] of batches.entries()) {
      await this.deps.writer.write(outputFiles[i]?.file ?? input.outputFile, batch);
    }

    if (creditNotes.length > 0) {
      await this.deps.creditNotesWriter.write({
        saePlusFile: input.saePlusFile,
        outputFile: input.creditNotesFile,
        records: creditNotes,
      });
    }

    const rejected = toRejectedRecords({
      saePlusRowErrors: report.errors,
      worldOfficeRowErrors: existing.errors,
      newThirdPartiesRowErrors: newThirdParties.errors,
      customerErrors: errors,
    });
    if (rejected.length > 0) await this.deps.rejectedWriter.write(input.rejectedFile, rejected);

    return {
      writtenCount: converted.length,
      outputFiles,
      unknownCustomersCount,
      creditNotesCount: creditNotes.length,
      rejectedCount: rejected.length,
    };
  }

  private convertAll(
    records: readonly SaePlusBillingRecord[],
    knownCustomers: ReadonlySet<string>,
  ): { converted: InvoiceImport[]; errors: CustomerError[]; unknownCustomersCount: number } {
    const converted: InvoiceImport[] = [];
    const errors: CustomerError[] = [];
    let unknownCustomersCount = 0;
    for (const record of records) {
      try {
        const invoice = toInvoiceImport(record, this.deps.defaults);
        if (!knownCustomers.has(invoice.header.customer)) {
          unknownCustomersCount++;
          throw new UnknownCustomerError(invoice.header.customer);
        }
        converted.push(invoice);
      } catch (e) {
        if (!(e instanceof AppError)) throw e;
        const { prefix, consecutive } = record.document;
        errors.push({
          identification: record.customer.identification,
          record,
          messages: [`Factura ${prefix}-${consecutive}: ${e.message}`],
        });
      }
    }
    return { converted, errors, unknownCustomersCount };
  }
}
