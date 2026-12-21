export interface ColumnDefinition {
  /** Nombre del campo en el registro tipado. */
  readonly key: string;
  /** Texto exacto del encabezado en Excel. */
  readonly header: string;
  /** Texto exacto del encabezado agrupador (fila superior combinada), si existe. */
  readonly group?: string;
}

/** Describe la estructura exacta que debe tener una hoja (nombre, filas y orden de columnas). */
export interface SheetLayout {
  readonly sheetName: string;
  /** Fila (base 1) con los encabezados agrupadores. */
  readonly groupRow?: number;
  /** Fila (base 1) con los encabezados de las columnas. */
  readonly headerRow: number;
  readonly columns: readonly ColumnDefinition[];
}
