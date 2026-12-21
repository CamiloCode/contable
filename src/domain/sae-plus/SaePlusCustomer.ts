import type { PropsOf } from '../../shared/types.js';
import type { SaePlusIdentificationType, SaePlusPersonType } from './catalogs.js';

/** Cliente (tercero) asociado a una fila del reporte de facturación. */
export class SaePlusCustomer {
  declare readonly identificationType: SaePlusIdentificationType;
  declare readonly identification: string;
  /** Columna "Cliente": nombre completo o razón social. */
  declare readonly fullName: string;
  /** Columna "Nombre": nombres o razón social. */
  declare readonly firstNames: string;
  /** Columna "Apellido": vacía en personas jurídicas. */
  declare readonly lastNames: string | undefined;
  declare readonly personType: SaePlusPersonType;
  declare readonly phone: string;
  declare readonly email: string | undefined;
  declare readonly affinityGroup: string;

  constructor(props: PropsOf<SaePlusCustomer>) {
    Object.assign(this, props);
  }

  isLegalEntity(): boolean {
    return this.personType === 'JURIDICO';
  }
}
