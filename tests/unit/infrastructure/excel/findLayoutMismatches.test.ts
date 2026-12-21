import { describe, expect, it } from 'vitest';
import { findLayoutMismatches } from '../../../../src/infrastructure/excel/index.js';
import type { SheetLayout } from '../../../../src/infrastructure/excel/index.js';

const layout: SheetLayout = {
  sheetName: 'Datos',
  groupRow: 1,
  headerRow: 2,
  columns: [
    { key: 'a', header: 'A *', group: 'Grupo 1' },
    { key: 'b', header: 'B', group: 'Grupo 1' },
    { key: 'c', header: 'C', group: 'Grupo 2' },
  ],
};

describe('findLayoutMismatches', () => {
  it('no reporta nada si la hoja cumple el layout', () => {
    const sheet = {
      name: 'Datos',
      rows: [
        ['Grupo 1', 'Grupo 1', 'Grupo 2'],
        ['A *', 'B', 'C'],
      ],
    };
    expect(findLayoutMismatches(sheet, layout)).toEqual([]);
  });

  it('reporta nombre de hoja, grupos y encabezados distintos o fuera de orden', () => {
    const sheet = {
      name: 'Otra',
      rows: [
        ['Grupo 1', 'Grupo 2', 'Grupo 2'],
        ['A', 'C', null],
      ],
    };
    expect(findLayoutMismatches(sheet, layout)).toEqual([
      'Hoja: se esperaba "Datos" y se encontró "Otra"',
      'B1: se esperaba "Grupo 1" y se encontró "Grupo 2"',
      'A2: se esperaba "A *" y se encontró "A"',
      'B2: se esperaba "B" y se encontró "C"',
      'C2: se esperaba "C" y se encontró ""',
    ]);
  });

  it('ignora la fila de grupos si el layout no la define', () => {
    const withoutGroups: SheetLayout = { ...layout };
    delete (withoutGroups as { groupRow?: number }).groupRow;
    const sheet = { name: 'Datos', rows: [[], ['A *', 'B', 'C']] };
    expect(findLayoutMismatches(sheet, withoutGroups)).toEqual([]);
  });

  it('reporta una hoja vacía', () => {
    expect(findLayoutMismatches({ name: 'Datos', rows: [] }, layout)).toHaveLength(6);
  });
});
