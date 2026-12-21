import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import ExcelJS from 'exceljs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FileReadError } from '../../../src/infrastructure/excel/index.js';
import { ExcelJsWorkbookReader } from '../../../src/infrastructure/excel/index.js';

describe('ExcelJsWorkbookReader (integración)', () => {
  const reader = new ExcelJsWorkbookReader();
  let dir: string;
  let filePath: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'contable-'));
    filePath = join(dir, 'libro.xlsx');

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Movimientos');
    sheet.addRow(['Concepto', 'Importe', 'Total']);
    sheet.addRow(['Renta', 100]);
    sheet.getCell('C2').value = { formula: 'B2*2', result: 200 };
    await workbook.xlsx.writeFile(filePath);
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('lee hojas y normaliza celdas', async () => {
    const workbook = await reader.read(filePath);

    expect(workbook.sheets).toEqual([
      {
        name: 'Movimientos',
        rows: [
          ['Concepto', 'Importe', 'Total'],
          ['Renta', 100, 200],
        ],
      },
    ]);
  });

  it('lanza FileReadError si el archivo no existe', async () => {
    await expect(reader.read(join(dir, 'no-existe.xlsx'))).rejects.toBeInstanceOf(FileReadError);
  });
});
