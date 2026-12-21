import type { SaePlusBillingRecord } from '../sae-plus/index.js';

const periodKey = ({ document }: SaePlusBillingRecord): number =>
  document.period.year * 12 + document.period.month;

/** Factura del periodo más reciente de un cliente (si hay empate, la última del reporte). */
export const latestRecord = (
  records:
    readonly [SaePlusBillingRecord, ...SaePlusBillingRecord[]] | readonly SaePlusBillingRecord[],
): SaePlusBillingRecord =>
  records.reduce((latest, record) => (periodKey(record) >= periodKey(latest) ? record : latest));
