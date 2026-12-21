import type { SaePlusBillingRecord } from '../../domain/sae-plus/index.js';
import type { ReadResult } from './ReadResult.js';

/** Fuente del reporte de facturación de SAE Plus. */
export interface BillingReportSource {
  read(filePath: string): Promise<ReadResult<SaePlusBillingRecord>>;
}
