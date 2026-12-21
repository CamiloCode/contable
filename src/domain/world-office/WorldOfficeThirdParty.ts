import type { PropsOf } from '../../shared/types.js';
import type { WorldOfficeAddress } from './WorldOfficeAddress.js';

/** Tercero existente en World Office (una fila de la exportación "Empresas y personas"). */
export class WorldOfficeThirdParty {
  declare readonly exportRowNumber: number;
  /** Columnas internas de la exportación ("data#1", "data#2"). */
  declare readonly data1: number | undefined;
  declare readonly data2: string | undefined;
  /** "CC" o "NIT" en la exportación (World Office guarda CE/PPT como CC). */
  declare readonly identificationType: string;
  /** Número sin dígito de verificación. */
  declare readonly identification: string;
  declare readonly identificationCity: string | undefined;
  declare readonly firstNameOrBusinessName: string;
  declare readonly middleName: string | undefined;
  declare readonly firstLastName: string | undefined;
  declare readonly secondLastName: string | undefined;
  /** "Proveedor;Cliente" -> ["Proveedor", "Cliente"]. */
  declare readonly thirdPartyTypes: readonly string[];
  declare readonly code: string | undefined;
  declare readonly active: boolean | undefined;
  declare readonly economicActivity: string | undefined;
  declare readonly contributorType: string | undefined;
  declare readonly taxAdminClassification: string | undefined;
  declare readonly taxException: string | undefined;
  declare readonly reteicaPurchaseRate: number | undefined;
  declare readonly appliesReteicaSales: boolean | undefined;
  declare readonly handlesCreditLimit: boolean | undefined;
  declare readonly seller: string | undefined;
  declare readonly priceList: string | undefined;
  declare readonly paymentMethod: string | undefined;
  declare readonly termDays: number | undefined;
  declare readonly discountPercentage: number | undefined;
  declare readonly address: WorldOfficeAddress;
  declare readonly registration: string | undefined;
  declare readonly registrationDate: Date | string | undefined;
  declare readonly createdAt: Date | undefined;

  constructor(props: PropsOf<WorldOfficeThirdParty>) {
    Object.assign(this, props);
  }

  isCustomer(): boolean {
    return this.thirdPartyTypes.includes('Cliente');
  }
}
