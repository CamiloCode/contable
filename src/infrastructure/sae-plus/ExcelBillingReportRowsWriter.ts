import type {
  BillingReportRowsRequest,
  BillingReportRowsWriter,
} from '../../application/ports/index.js';
import {
  type CellValue,
  MissingColumnsError,
  type Row,
  selectSheet,
  SimpleTableFileWriter,
  type WorkbookReader,
} from '../excel/index.js';
import { SAE_PLUS_HEADER_ROW } from './layout.js';

const CONSECUTIVE = 'Consecutivo';
const PREFIX = 'Prefijo';

const text = (value: CellValue | undefined): string =>
  value === null || value === undefined ? '' : String(value).trim();

/** Ajuste de las celdas de texto de una columna, identificada por su encabezado. */
export type TextColumnTransforms = Readonly<Record<string, (text: string) => string>>;

/**
 * Copia filas del reporte de SAE Plus a un Excel aparte, con el mismo encabezado y todas las
 * celdas tal cual vienen (incluida la columna A vacía), salvo las columnas de texto indicadas
 * en `transforms`. Las filas se identifican por prefijo + consecutivo, que no se repiten.
 */
export class ExcelBillingReportRowsWriter implements BillingReportRowsWriter {
  constructor(
    private readonly reader: WorkbookReader,
    private readonly transforms: TextColumnTransforms = {},
  ) {}

  async write({ saePlusFile, outputFile, records }: BillingReportRowsRequest): Promise<void> {
    const sheet = selectSheet(await this.reader.read(saePlusFile));
    const header = sheet.rows[SAE_PLUS_HEADER_ROW - 1] ?? [];
    const consecutiveIndex = header.findIndex((cell) => text(cell) === CONSECUTIVE);
    const prefixIndex = header.findIndex((cell) => text(cell) === PREFIX);
    const missing = [
      ...(consecutiveIndex < 0 ? [CONSECUTIVE] : []),
      ...(prefixIndex < 0 ? [PREFIX] : []),
    ];
    if (missing.length > 0) throw new MissingColumnsError(sheet.name, missing);

    const key = (prefix: string, consecutive: string) => `${prefix}|${consecutive}`;
    const wanted = new Set(
      records.map((r) => key(r.document.prefix, String(r.document.consecutive))),
    );
    const transformByIndex = header.map((cell) => this.transforms[text(cell)]);
    const rows: Row[] = sheet.rows
      .slice(SAE_PLUS_HEADER_ROW)
      .filter((row) => wanted.has(key(text(row[prefixIndex]), text(row[consecutiveIndex]))))
      .map((row) =>
        row.map((cell, i) => {
          const transform = transformByIndex[i];
          return transform && typeof cell === 'string' ? transform(cell) : cell;
        }),
      );

    await new SimpleTableFileWriter(sheet.name, header.map(text)).write(outputFile, rows);
  }
}
