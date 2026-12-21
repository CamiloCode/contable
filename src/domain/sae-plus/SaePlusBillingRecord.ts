import type { PropsOf } from '../../shared/types.js';
import type { SaePlusAmounts } from './SaePlusAmounts.js';
import type { SaePlusCustomer } from './SaePlusCustomer.js';
import type { SaePlusDocument } from './SaePlusDocument.js';
import type { SaePlusSubscription } from './SaePlusSubscription.js';

/** Una fila del reporte de facturación de SAE Plus. */
export class SaePlusBillingRecord {
  declare readonly customer: SaePlusCustomer;
  declare readonly subscription: SaePlusSubscription;
  declare readonly document: SaePlusDocument;
  declare readonly amounts: SaePlusAmounts;

  constructor(props: PropsOf<SaePlusBillingRecord>) {
    Object.assign(this, props);
  }
}
