/** Archivo de origen de un registro rechazado. */
export type RejectedSource =
  'SAE Plus' | 'World Office (exportación)' | 'World Office (terceros nuevos)';

/**
 * Registro que no se pudo cargar en World Office, con todos sus problemas.
 * Si es una fila ilegible solo se conoce su número; si es un cliente, sus datos de SAE Plus.
 */
export interface RejectedRecord {
  readonly source: RejectedSource;
  /** Fila del archivo de origen (solo para filas que no se pudieron leer). */
  readonly row?: number | undefined;
  readonly identificationType?: string | undefined;
  readonly identification?: string | undefined;
  readonly customerName?: string | undefined;
  readonly phone?: string | undefined;
  readonly email?: string | undefined;
  readonly address?: string | undefined;
  readonly municipality?: string | undefined;
  readonly problems: readonly string[];
}
