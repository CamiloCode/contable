import { describe, expect, it } from 'vitest';
import { MissingColumnsError } from '../../../../src/infrastructure/excel/index.js';
import { createSaePlusBillingReportParser } from '../../../../src/infrastructure/sae-plus/index.js';
import {
  aSaePlusRow,
  SAE_PLUS_HEADER_CELLS,
  toSaePlusCells,
} from '../../../helpers/saePlusRowBuilder.js';

describe('createSaePlusBillingReportParser', () => {
  const parser = createSaePlusBillingReportParser();

  it('lee filas desde la fila 2 y reporta errores con el número de fila de Excel', () => {
    const sheet = {
      name: 'Sheet1',
      rows: [
        SAE_PLUS_HEADER_CELLS,
        toSaePlusCells(aSaePlusRow()),
        toSaePlusCells(aSaePlusRow({ identificationType: 'XX' })),
      ],
    };

    const result = parser.parse(sheet);

    expect(result.records).toHaveLength(1);
    expect(result.errors).toEqual([
      { row: 3, message: expect.stringMatching(/^Inicial: /) as string },
    ]);
  });

  it('falla si el reporte no trae alguna columna esperada', () => {
    const sheet = { name: 'Sheet1', rows: [SAE_PLUS_HEADER_CELLS.slice(0, -1)] };

    expect(() => parser.parse(sheet)).toThrow(MissingColumnsError);
    expect(() => parser.parse(sheet)).toThrow(/IVA TV/);
  });
});
