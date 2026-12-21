import type { Row } from '../models/index.js';

export interface TemplateRowsRequest {
  /** Archivo plantilla (no se modifica). */
  readonly templatePath: string;
  readonly outputPath: string;
  readonly sheetName: string;
  /** Fila (base 1) donde se escribe la primera fila de datos. */
  readonly firstRow: number;
  readonly rows: readonly Row[];
}

/** Escribe filas sobre una copia de una plantilla de Excel, conservando su formato. */
export interface TemplateRowsWriter {
  write(request: TemplateRowsRequest): Promise<void>;
}

/** Filas a escribir en una hoja de la plantilla. */
export interface TemplateSheetRows {
  readonly sheetName: string;
  /** Fila (base 1) donde se escribe la primera fila de datos. */
  readonly firstRow: number;
  readonly rows: readonly Row[];
}

export interface TemplateSheetsRequest {
  /** Archivo plantilla (no se modifica). */
  readonly templatePath: string;
  readonly outputPath: string;
  /** Una entrada por hoja; las hojas que no aparecen quedan como en la plantilla. */
  readonly sheets: readonly TemplateSheetRows[];
}

/**
 * Escribe filas en varias hojas de una copia de una plantilla, conservando su formato.
 * Las filas que la plantilla no trae se agregan con el estilo de su columna.
 */
export interface TemplateSheetsWriter {
  writeSheets(request: TemplateSheetsRequest): Promise<void>;
}
