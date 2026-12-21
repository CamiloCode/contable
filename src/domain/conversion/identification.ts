import { hasValidCheckDigit } from './nit.js';
import type { SaePlusIdentificationType } from '../sae-plus/index.js';
import type { WorldOfficeIdentificationType } from '../world-office/index.js';
import { InvalidNitError } from './errors.js';

/** Tipo de identificación SAE Plus -> World Office. */
export const IDENTIFICATION_TYPE_MAP = {
  CC: 'Cédula de ciudadanía',
  CE: 'Cédula de Extranjería',
  NIT: 'NIT',
  // World Office no tiene PPT (Permiso por Protección Temporal); por ahora se carga como CE.
  PPT: 'Cédula de Extranjería',
} as const satisfies Record<SaePlusIdentificationType, WorldOfficeIdentificationType>;

export interface WorldOfficeIdentification {
  readonly type: WorldOfficeIdentificationType;
  readonly number: string;
}

/**
 * Convierte la identificación de SAE Plus al formato de World Office.
 * SAE Plus trae el NIT con el dígito de verificación pegado al final; World Office lo
 * espera sin él, así que se valida y se quita.
 */
export const toWorldOfficeIdentification = (
  type: SaePlusIdentificationType,
  identification: string,
): WorldOfficeIdentification => {
  if (type !== 'NIT') return { type: IDENTIFICATION_TYPE_MAP[type], number: identification };

  if (!hasValidCheckDigit(identification)) throw new InvalidNitError(identification);
  return { type: IDENTIFICATION_TYPE_MAP.NIT, number: identification.slice(0, -1) };
};
