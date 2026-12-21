import type { ThirdPartyImport } from '../../domain/world-office/index.js';

/** Verifica que un tercero cumpla las reglas de la plantilla de importación de World Office. */
export interface ThirdPartyImportValidator {
  /** Problemas encontrados (vacío si el tercero es válido). */
  validate(thirdParty: ThirdPartyImport): readonly string[];
}
