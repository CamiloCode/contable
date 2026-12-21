/** Valor primitivo de una celda, independiente de la librería de Excel usada. */
export type CellValue = string | number | boolean | Date | null;

export type Row = readonly CellValue[];

export interface Sheet {
  readonly name: string;
  readonly rows: readonly Row[];
}

export interface Workbook {
  readonly sheets: readonly Sheet[];
}
