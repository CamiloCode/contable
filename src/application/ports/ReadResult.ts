/** Fila de un archivo de entrada que no se pudo leer. */
export interface RowError {
  /** Número de fila tal como se ve en Excel (base 1). */
  readonly row: number;
  readonly message: string;
}

/** Registros leídos de un archivo de entrada y las filas que no se pudieron leer. */
export interface ReadResult<T> {
  readonly records: readonly T[];
  readonly errors: readonly RowError[];
}
