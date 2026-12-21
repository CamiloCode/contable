import type { SaePlusBillingRecord } from '../sae-plus/index.js';

export interface DocumentsByType {
  /** Facturas (FVV): todas van al cargue masivo, aunque el cliente tenga nota crédito. */
  readonly invoices: readonly SaePlusBillingRecord[];
  /** Notas crédito (NC): no van al cargue masivo; se ingresan a mano. */
  readonly creditNotes: readonly SaePlusBillingRecord[];
}

const byConsecutive = (a: SaePlusBillingRecord, b: SaePlusBillingRecord): number =>
  a.document.consecutive - b.document.consecutive;

/**
 * Separa las filas del reporte por tipo de documento. Solo se excluye la fila de la nota
 * crédito; las demás facturas del mismo cliente se cargan normalmente.
 * Las facturas quedan ordenadas por consecutivo; las notas crédito, en el orden del reporte.
 */
export const splitByDocumentType = (records: readonly SaePlusBillingRecord[]): DocumentsByType => ({
  invoices: records.filter((r) => r.document.type === 'FACTURA').sort(byConsecutive),
  creditNotes: records.filter((r) => r.document.type === 'NOTA CREDITO'),
});
