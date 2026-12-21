import type { ReadResult } from '../../../application/ports/index.js';
import type { Sheet } from '../models/index.js';

/** Transforma una hoja cruda en registros tipados. */
export interface SheetParser<T> {
  parse(sheet: Sheet): ReadResult<T>;
}
