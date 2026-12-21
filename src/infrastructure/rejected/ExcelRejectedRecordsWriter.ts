import type { RejectedRecordsWriter } from '../../application/ports/index.js';
import type { RejectedRecord } from '../../application/rejected/index.js';
import { type Row, SimpleTableFileWriter } from '../excel/index.js';

/** Columnas del archivo de rechazados: encabezado y cómo se obtiene cada valor. */
const COLUMNS = [
  ['Origen', (r) => r.source],
  ['Fila', (r) => r.row],
  ['Tipo Identificación', (r) => r.identificationType],
  ['Identificación', (r) => r.identification],
  ['Cliente', (r) => r.customerName],
  ['Teléfono', (r) => r.phone],
  ['Correo', (r) => r.email],
  ['Dirección', (r) => r.address],
  ['Municipio', (r) => r.municipality],
  ['Problemas', (r) => r.problems.join('; ')],
] as const satisfies readonly (readonly [
  string,
  (r: RejectedRecord) => string | number | undefined,
])[];

export const REJECTED_SHEET = 'Rechazados';
export const REJECTED_HEADERS = COLUMNS.map(([header]) => header);
export type RejectedHeader = (typeof COLUMNS)[number][0];

/** Fila del archivo de rechazados (celdas vacías para los datos que no se conocen). */
export const toRejectedRow = (record: RejectedRecord): Row =>
  COLUMNS.map(([, value]) => value(record) ?? null);

/** Escribe los rechazados en un Excel simple: hoja "Rechazados" con filtro. */
export class ExcelRejectedRecordsWriter implements RejectedRecordsWriter {
  private readonly table = new SimpleTableFileWriter(REJECTED_SHEET, REJECTED_HEADERS);

  write(filePath: string, records: readonly RejectedRecord[]): Promise<void> {
    return this.table.write(filePath, records.map(toRejectedRow));
  }
}
