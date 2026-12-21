import type { SaePlusBillingRecord } from '../../domain/sae-plus/index.js';

export interface BillingReportRowsRequest {
  /** Reporte de facturación de SAE Plus del que se copian las filas. */
  readonly saePlusFile: string;
  readonly outputFile: string;
  /** Documentos cuyas filas se copian (se identifican por prefijo y consecutivo). */
  readonly records: readonly SaePlusBillingRecord[];
}

/** Copia filas del reporte de SAE Plus a otro archivo, exactamente como vienen. */
export interface BillingReportRowsWriter {
  write(request: BillingReportRowsRequest): Promise<void>;
}
