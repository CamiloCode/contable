import { AppError } from '../errors/index.js';
import type { SaePlusBillingRecord, SaePlusCustomer } from '../sae-plus/index.js';
import { toWorldOfficeIdentification, type WorldOfficeIdentification } from './identification.js';
import { latestRecord } from './latestRecord.js';

/** Cliente de SAE Plus que no existe en World Office, con todas sus filas del reporte. */
export interface NewCustomer {
  readonly identification: WorldOfficeIdentification;
  readonly records: readonly SaePlusBillingRecord[];
}

/** Cliente de SAE Plus que no se puede cargar en World Office. */
export interface CustomerError {
  /** Identificación tal como viene en SAE Plus. */
  readonly identification: string;
  /** Fila del reporte con los datos del cliente (la más reciente). */
  readonly record: SaePlusBillingRecord;
  readonly messages: readonly string[];
}

export interface CustomerComparison {
  readonly newCustomers: readonly NewCustomer[];
  readonly existingCount: number;
  readonly errors: readonly CustomerError[];
}

/**
 * Agrupa el reporte de SAE Plus por cliente y devuelve los que no existen en World Office.
 * Se compara solo por número de identificación (NIT sin DV): World Office guarda CE y PPT
 * como CC, así que el tipo no sirve para comparar.
 */
export const findNewCustomers = (
  records: readonly SaePlusBillingRecord[],
  existingIdentifications: ReadonlySet<string>,
): CustomerComparison => {
  const newCustomers: NewCustomer[] = [];
  const errors: CustomerError[] = [];
  let existingCount = 0;

  for (const { customer, records: customerRecords } of groupByCustomer(records)) {
    const saePlusId = customer.identification;
    try {
      const identification = toWorldOfficeIdentification(customer.identificationType, saePlusId);
      if (existingIdentifications.has(identification.number)) existingCount++;
      else newCustomers.push({ identification, records: customerRecords });
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      errors.push({
        identification: saePlusId,
        record: latestRecord(customerRecords),
        messages: [error.message],
      });
    }
  }

  return { newCustomers, existingCount, errors };
};

interface CustomerGroup {
  readonly customer: SaePlusCustomer;
  readonly records: SaePlusBillingRecord[];
}

/** Agrupa las filas por identificación conservando el orden del reporte. */
const groupByCustomer = (records: readonly SaePlusBillingRecord[]): Iterable<CustomerGroup> => {
  const groups = new Map<string, CustomerGroup>();
  for (const record of records) {
    const id = record.customer.identification;
    const group = groups.get(id);
    if (group) group.records.push(record);
    else groups.set(id, { customer: record.customer, records: [record] });
  }
  return groups.values();
};
