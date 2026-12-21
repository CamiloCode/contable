import { type CustomerComparison, findNewCustomers } from '../../domain/conversion/index.js';
import type { BillingReportSource, ExistingThirdPartiesSource, RowError } from '../ports/index.js';

export interface FindNewCustomersInput {
  /** Reporte de facturación de SAE Plus del mes. */
  readonly saePlusFile: string;
  /** Exportación "Empresas y personas" de World Office. */
  readonly worldOfficeExportFile: string;
}

export interface FindNewCustomersResult extends CustomerComparison {
  /** Filas que no se pudieron leer en cada archivo (no participan en la comparación). */
  readonly saePlusRowErrors: readonly RowError[];
  readonly worldOfficeRowErrors: readonly RowError[];
}

/** Lee ambos archivos y devuelve los clientes de SAE Plus que no existen en World Office. */
export class FindNewCustomersUseCase {
  constructor(
    private readonly billingReport: BillingReportSource,
    private readonly existingThirdParties: ExistingThirdPartiesSource,
  ) {}

  async execute(input: FindNewCustomersInput): Promise<FindNewCustomersResult> {
    const [saePlus, worldOffice] = await Promise.all([
      this.billingReport.read(input.saePlusFile),
      this.existingThirdParties.read(input.worldOfficeExportFile),
    ]);

    const existing = new Set(worldOffice.records.map((t) => t.identification));
    return {
      ...findNewCustomers(saePlus.records, existing),
      saePlusRowErrors: saePlus.errors,
      worldOfficeRowErrors: worldOffice.errors,
    };
  }
}
