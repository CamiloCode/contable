import type { ThirdPartyImportValidator } from '../../../application/ports/index.js';
import type { ThirdPartyImport } from '../../../domain/world-office/index.js';
import { formatIssue, labelsOf } from '../../excel/index.js';
import { THIRD_PARTY_COLUMNS } from './layout.js';
import { thirdPartySchema } from './schema.js';

const LABELS = labelsOf(THIRD_PARTY_COLUMNS);

/**
 * Valida un tercero con las mismas reglas que se usan para leer la plantilla; los problemas
 * se reportan con el nombre de la columna de Excel ("Primer Apellido *: ...").
 */
export class ZodThirdPartyImportValidator implements ThirdPartyImportValidator {
  validate(thirdParty: ThirdPartyImport): readonly string[] {
    const result = thirdPartySchema.safeParse(thirdParty);
    return result.success ? [] : result.error.issues.map((i) => formatIssue(i, LABELS));
  }
}
