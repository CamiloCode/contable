import type { PropsOf } from '../../shared/types.js';
import type { SaePlusAddress } from './SaePlusAddress.js';

/** Suscripción (abonado): un cliente puede tener varias, cada una con su dirección. */
export class SaePlusSubscription {
  /** Columna "Nro Abonado". */
  declare readonly subscriberNumber: number;
  declare readonly generalServiceType: string;
  declare readonly serviceType: string;
  declare readonly detail: string;
  declare readonly billedItem: string;
  declare readonly address: SaePlusAddress;

  constructor(props: PropsOf<SaePlusSubscription>) {
    Object.assign(this, props);
  }
}
