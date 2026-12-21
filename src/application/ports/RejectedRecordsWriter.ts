import type { RejectedRecord } from '../rejected/index.js';

/** Escribe el archivo con los registros que no se pudieron cargar. */
export interface RejectedRecordsWriter {
  write(filePath: string, records: readonly RejectedRecord[]): Promise<void>;
}
