import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ExcelJsWorkbookReader,
  SimpleTableFileWriter,
} from '../../../src/infrastructure/excel/index.js';

describe('SimpleTableFileWriter', () => {
  let dir: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'contable-table-'));
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('escribe encabezados y filas en una hoja', async () => {
    const output = join(dir, 'sub', 'tabla.xlsx');
    await new SimpleTableFileWriter('Rechazados', ['A', 'B']).write(output, [
      ['x', 1],
      [null, 'y'],
    ]);

    const { sheets } = await new ExcelJsWorkbookReader().read(output);
    expect(sheets).toEqual([
      {
        name: 'Rechazados',
        rows: [
          ['A', 'B'],
          ['x', 1],
          [null, 'y'],
        ],
      },
    ]);
  });
});
