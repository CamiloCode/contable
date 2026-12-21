import type { WorldOfficeThirdParty } from '../../domain/world-office/index.js';
import type { ReadResult } from './ReadResult.js';

/** Fuente de los terceros que ya existen en World Office (exportación "Empresas y personas"). */
export interface ExistingThirdPartiesSource {
  read(filePath: string): Promise<ReadResult<WorldOfficeThirdParty>>;
}
