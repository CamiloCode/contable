export interface Issue {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

/**
 * Formatea un error de validación usando el nombre de la columna de Excel en vez del campo
 * interno: "firstLastName: ..." -> "Primer Apellido *: ...".
 */
export const formatIssue = (
  { path, message }: Issue,
  labels: ReadonlyMap<string, string>,
): string => {
  if (path.length === 0) return message;
  const [field, ...rest] = path.map(String);
  const label = [labels.get(field ?? '') ?? field, ...rest].join('.');
  return `${label}: ${message}`;
};

/** Mapa campo -> encabezado a partir de una lista de columnas. */
export const labelsOf = (
  columns: readonly { readonly key: string; readonly header: string }[],
): ReadonlyMap<string, string> => new Map(columns.map((c) => [c.key, c.header]));
