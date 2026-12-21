import type { ThirdPartyImport } from '../../domain/world-office/index.js';
import type { ReadResult } from './ReadResult.js';

/** Fuente de un archivo de importación de terceros ya generado (los terceros nuevos del mes). */
export interface ThirdPartyImportSource {
  read(filePath: string): Promise<ReadResult<ThirdPartyImport>>;
}
