import { describe, expect, it } from 'vitest';
import { selectSheet } from '../../../../src/infrastructure/excel/index.js';
import { SheetNotFoundError } from '../../../../src/infrastructure/excel/index.js';
import type { Workbook } from '../../../../src/infrastructure/excel/index.js';

const workbook: Workbook = {
  sheets: [
    { name: 'Resumen', rows: [] },
    { name: 'Pólizas', rows: [] },
  ],
};

describe('selectSheet', () => {
  it('devuelve la primera hoja si no se indica nombre', () => {
    expect(selectSheet(workbook).name).toBe('Resumen');
  });

  it('busca ignorando mayúsculas y acentos', () => {
    expect(selectSheet(workbook, 'POLIZAS').name).toBe('Pólizas');
  });

  it('lanza SheetNotFoundError si no existe', () => {
    expect(() => selectSheet(workbook, 'Otra')).toThrow(SheetNotFoundError);
  });

  it('lanza SheetNotFoundError si el libro no tiene hojas', () => {
    expect(() => selectSheet({ sheets: [] })).toThrow(SheetNotFoundError);
  });
});
