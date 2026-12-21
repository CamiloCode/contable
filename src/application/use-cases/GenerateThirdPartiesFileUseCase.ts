import {
  type ConversionDefaults,
  type CustomerError,
  latestRecord,
  type NewCustomer,
  toThirdPartyImport,
} from '../../domain/conversion/index.js';
import { AppError } from '../../domain/errors/index.js';
import type { ThirdPartyImport } from '../../domain/world-office/index.js';
import type {
  BillingReportSource,
  ExistingThirdPartiesSource,
  RejectedRecordsWriter,
  ThirdPartyImportValidator,
  ThirdPartyImportWriter,
} from '../ports/index.js';
import { toRejectedRecords } from '../rejected/index.js';
import {
  FindNewCustomersUseCase,
  type FindNewCustomersInput,
  type FindNewCustomersResult,
} from './FindNewCustomersUseCase.js';

export interface GenerateThirdPartiesFileDependencies {
  readonly billingReport: BillingReportSource;
  readonly existingThirdParties: ExistingThirdPartiesSource;
  readonly validator: ThirdPartyImportValidator;
  readonly writer: ThirdPartyImportWriter;
  readonly rejectedWriter: RejectedRecordsWriter;
  readonly defaults: ConversionDefaults;
}

export interface GenerateThirdPartiesFileInput extends FindNewCustomersInput {
  /** Archivo de importación de terceros para World Office. */
  readonly outputFile: string;
  /** Archivo con los registros que no se pueden cargar (solo se crea si hay alguno). */
  readonly rejectedFile: string;
}

export interface GenerateThirdPartiesFileResult extends FindNewCustomersResult {
  /** Terceros escritos en el archivo de salida. */
  readonly writtenCount: number;
  /** Clientes nuevos que no se pudieron convertir (no se escriben). */
  readonly conversionErrors: readonly CustomerError[];
  /** Registros escritos en el archivo de rechazados (0 si no se creó). */
  readonly rejectedCount: number;
}

/**
 * Genera el archivo de importación de terceros de World Office con los clientes que están
 * en SAE Plus pero no en la exportación de World Office, y un archivo aparte con los
 * registros que no cumplen las reglas.
 */
export class GenerateThirdPartiesFileUseCase {
  constructor(private readonly deps: GenerateThirdPartiesFileDependencies) {}

  async execute(input: GenerateThirdPartiesFileInput): Promise<GenerateThirdPartiesFileResult> {
    const comparison = await new FindNewCustomersUseCase(
      this.deps.billingReport,
      this.deps.existingThirdParties,
    ).execute(input);
    const thirdParties: ThirdPartyImport[] = [];
    const conversionErrors: CustomerError[] = [];

    for (const customer of comparison.newCustomers) {
      const result = this.convert(customer);
      if ('thirdParty' in result) thirdParties.push(result.thirdParty);
      else conversionErrors.push(result.error);
    }

    await this.deps.writer.write(input.outputFile, thirdParties);

    const rejected = toRejectedRecords({
      saePlusRowErrors: comparison.saePlusRowErrors,
      worldOfficeRowErrors: comparison.worldOfficeRowErrors,
      customerErrors: [...comparison.errors, ...conversionErrors],
    });
    if (rejected.length > 0) await this.deps.rejectedWriter.write(input.rejectedFile, rejected);

    return {
      ...comparison,
      writtenCount: thirdParties.length,
      conversionErrors,
      rejectedCount: rejected.length,
    };
  }

  /** Convierte y valida un cliente nuevo; si falla, devuelve todos sus problemas juntos. */
  private convert(
    customer: NewCustomer,
  ): { thirdParty: ThirdPartyImport } | { error: CustomerError } {
    const error = (messages: readonly string[]) => ({
      error: {
        identification:
          customer.records[0]?.customer.identification ?? customer.identification.number,
        record: latestRecord(customer.records),
        messages,
      },
    });

    try {
      const thirdParty = toThirdPartyImport(customer, this.deps.defaults);
      const problems = this.deps.validator.validate(thirdParty);
      return problems.length === 0 ? { thirdParty } : error(problems);
    } catch (e) {
      if (!(e instanceof AppError)) throw e;
      return error([e.message]);
    }
  }
}
