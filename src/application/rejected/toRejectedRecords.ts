import type { CustomerError } from '../../domain/conversion/index.js';
import type { RowError } from '../ports/index.js';
import type { RejectedRecord, RejectedSource } from './RejectedRecord.js';

export interface RejectedSources {
  readonly saePlusRowErrors: readonly RowError[];
  readonly worldOfficeRowErrors: readonly RowError[];
  /** Filas ilegibles del archivo de terceros nuevos (solo en el flujo de facturas). */
  readonly newThirdPartiesRowErrors?: readonly RowError[];
  readonly customerErrors: readonly CustomerError[];
}

/** Un registro por cliente o por fila ilegible, con todos sus problemas juntos. */
export const toRejectedRecords = ({
  saePlusRowErrors,
  worldOfficeRowErrors,
  newThirdPartiesRowErrors = [],
  customerErrors,
}: RejectedSources): RejectedRecord[] => [
  ...customerErrors.map(fromCustomer),
  ...fromRowErrors('SAE Plus', saePlusRowErrors),
  ...fromRowErrors('World Office (exportación)', worldOfficeRowErrors),
  ...fromRowErrors('World Office (terceros nuevos)', newThirdPartiesRowErrors),
];

const fromCustomer = ({ identification, record, messages }: CustomerError): RejectedRecord => {
  const { customer, subscription } = record;
  return {
    source: 'SAE Plus',
    identificationType: customer.identificationType,
    identification,
    customerName: customer.fullName,
    phone: customer.phone,
    email: customer.email,
    address: subscription.address.street,
    municipality: subscription.address.municipality,
    problems: messages,
  };
};

/** Agrupa por número de fila: una fila ilegible puede tener varios problemas. */
const fromRowErrors = (source: RejectedSource, errors: readonly RowError[]): RejectedRecord[] => {
  const byRow = new Map<number, string[]>();
  for (const { row, message } of errors) byRow.set(row, [...(byRow.get(row) ?? []), message]);
  return [...byRow].map(([row, problems]) => ({ source, row, problems }));
};
