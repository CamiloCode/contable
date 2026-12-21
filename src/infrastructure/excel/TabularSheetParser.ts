import type { z } from 'zod';
import { MissingColumnsError } from './errors.js';
import type { ReadResult, RowError } from '../../application/ports/index.js';
import type { CellValue, ColumnDefinition, Row, Sheet } from './models/index.js';
import type { SheetParser } from './ports/index.js';
import { isEmptyRow } from './cells.js';
import { formatIssue, labelsOf } from './issues.js';
import { normalizeText } from '../../shared/text.js';

export interface TabularSheetConfig<S extends z.ZodType> {
  /** Esquema que valida y transforma cada fila. */
  readonly schema: S;
  /** Columnas a leer: campo del registro + encabezado en Excel (se ignora el orden). */
  readonly columns: readonly ColumnDefinition[];
  /** Fila (base 1) donde están los encabezados. Por defecto 1. */
  readonly headerRow?: number;
}

/**
 * Parser genérico para hojas con formato tabla (encabezados + filas).
 * Cada nuevo formato de Excel solo necesita declarar su esquema y su mapeo de columnas.
 */
export class TabularSheetParser<S extends z.ZodType> implements SheetParser<z.output<S>> {
  private readonly headerRow: number;
  private readonly labels: ReadonlyMap<string, string>;

  constructor(private readonly config: TabularSheetConfig<S>) {
    this.headerRow = config.headerRow ?? 1;
    this.labels = labelsOf(config.columns);
  }

  parse(sheet: Sheet): ReadResult<z.output<S>> {
    const columnIndexes = this.resolveColumnIndexes(sheet);
    const records: z.output<S>[] = [];
    const errors: RowError[] = [];

    sheet.rows.slice(this.headerRow).forEach((row, offset) => {
      if (isEmptyRow(row)) return;
      const rowNumber = this.headerRow + offset + 1;
      const result = this.config.schema.safeParse(this.toRawRecord(row, columnIndexes));

      if (result.success) records.push(result.data);
      else
        errors.push(
          ...result.error.issues.map((i) => ({
            row: rowNumber,
            message: formatIssue(i, this.labels),
          })),
        );
    });

    return { records, errors };
  }

  private resolveColumnIndexes(sheet: Sheet): ReadonlyMap<string, number> {
    const headers = (sheet.rows[this.headerRow - 1] ?? []).map((h) =>
      normalizeText(String(h ?? '')),
    );
    const indexes = new Map<string, number>();
    const missing: string[] = [];

    for (const { key, header } of this.config.columns) {
      const index = headers.indexOf(normalizeText(header));
      if (index === -1) missing.push(header);
      else indexes.set(key, index);
    }

    if (missing.length > 0) throw new MissingColumnsError(sheet.name, missing);
    return indexes;
  }

  private toRawRecord(row: Row, indexes: ReadonlyMap<string, number>): Record<string, CellValue> {
    return Object.fromEntries(
      [...indexes].map(([field, index]) => [field, row[index] ?? null] as const),
    );
  }
}
