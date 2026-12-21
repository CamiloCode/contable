import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { TabularSheetParser } from '../../../../src/infrastructure/excel/index.js';
import { MissingColumnsError } from '../../../../src/infrastructure/excel/index.js';
import type { Sheet } from '../../../../src/infrastructure/excel/index.js';

const parser = new TabularSheetParser({
  schema: z.object({
    fecha: z.date(),
    concepto: z.string().trim().min(1),
    importe: z.number(),
  }),
  columns: [
    { key: 'fecha', header: 'Fecha' },
    { key: 'concepto', header: 'Concepto' },
    { key: 'importe', header: 'Importe' },
  ],
});

const date = new Date('2026-01-15');

describe('TabularSheetParser', () => {
  it('mapea filas a registros usando los encabezados (sin importar orden ni acentos)', () => {
    const sheet: Sheet = {
      name: 'Movimientos',
      rows: [
        ['IMPORTE', 'concepto ', 'Fecha', 'Extra'],
        [100.5, ' Renta', date, 'ignorado'],
      ],
    };

    expect(parser.parse(sheet)).toEqual({
      records: [{ fecha: date, concepto: 'Renta', importe: 100.5 }],
      errors: [],
    });
  });

  it('omite filas vacías y reporta errores con el número de fila de Excel', () => {
    const sheet: Sheet = {
      name: 'Movimientos',
      rows: [
        ['Fecha', 'Concepto', 'Importe'],
        [null, null, null],
        [date, 'Luz', 'no-numero'],
      ],
    };

    const result = parser.parse(sheet);

    expect(result.records).toHaveLength(0);
    expect(result.errors).toEqual([
      { row: 3, message: expect.stringMatching(/^Importe: /) as string },
    ]);
  });

  it('soporta encabezados en una fila distinta a la primera', () => {
    const custom = new TabularSheetParser({
      schema: z.object({ cuenta: z.string() }),
      columns: [{ key: 'cuenta', header: 'Cuenta' }],
      headerRow: 3,
    });
    const sheet: Sheet = { name: 'X', rows: [['Título'], [], ['Cuenta'], ['1010']] };

    expect(custom.parse(sheet).records).toEqual([{ cuenta: '1010' }]);
  });

  it('lanza MissingColumnsError si faltan columnas', () => {
    const sheet: Sheet = { name: 'Movimientos', rows: [['Fecha']] };

    expect(() => parser.parse(sheet)).toThrow(MissingColumnsError);
    expect(() => parser.parse(sheet)).toThrow(/Concepto, Importe/);
  });

  it('reporta errores sin ruta (validaciones a nivel de registro)', () => {
    const refined = new TabularSheetParser({
      schema: z.object({ a: z.number() }).refine((r) => r.a > 0, 'debe ser positivo'),
      columns: [{ key: 'a', header: 'A' }],
    });

    expect(refined.parse({ name: 'X', rows: [['A'], [-1]] }).errors).toEqual([
      { row: 2, message: 'debe ser positivo' },
    ]);
  });
});
