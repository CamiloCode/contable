import type { WorldOfficeIdentificationType } from './catalogs.js';

/**
 * Tercero a cargar en World Office (un registro de la plantilla "Importación Terceros").
 * Los campos opcionales que no se informan quedan vacíos en el archivo.
 */
export interface ThirdPartyImport {
  readonly identificationType: WorldOfficeIdentificationType;
  /** Sin dígito de verificación en el caso del NIT. */
  readonly identification: string;
  readonly identificationCity: string;
  readonly firstNameOrBusinessName: string;
  readonly middleName?: string | undefined;
  /** Obligatorio salvo para NIT. */
  readonly firstLastName?: string | undefined;
  readonly secondLastName?: string | undefined;
  /** Uno o varios tipos separados por coma sin espacios ("Cliente,Proveedor"). */
  readonly thirdPartyType: string;
  readonly code?: string | undefined;
  readonly active?: string | undefined;
  readonly economicActivity?: string | undefined;
  readonly contributorType: string;
  readonly taxAdminClassification: string;
  readonly taxException?: string | undefined;
  readonly reteicaPurchaseRate?: number | undefined;
  readonly appliesReteicaSales?: string | undefined;
  readonly handlesCreditLimit?: string | undefined;
  readonly seller?: string | undefined;
  readonly priceList?: string | undefined;
  readonly paymentMethod?: string | undefined;
  readonly termDays?: number | undefined;
  readonly discountPercentage?: number | undefined;
  readonly addressType: string;
  readonly addressName: string;
  readonly address: string;
  readonly phones: string;
  readonly emails: string;
  readonly addressCity: string;
  readonly zone?: string | undefined;
  readonly neighborhood?: string | undefined;
}

export type ThirdPartyImportField = keyof ThirdPartyImport;
