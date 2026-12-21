import type { ThirdPartyImport } from '../../domain/world-office/index.js';

/** Escribe el archivo de importación de terceros de World Office. */
export interface ThirdPartyImportWriter {
  write(filePath: string, thirdParties: readonly ThirdPartyImport[]): Promise<void>;
}
