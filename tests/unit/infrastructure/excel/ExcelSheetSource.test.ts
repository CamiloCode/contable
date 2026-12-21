import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  ExcelSheetSource,
  TabularSheetParser,
} from '../../../../src/infrastructure/excel/index.js';
import { InMemoryWorkbookReader } from '../../../helpers/InMemoryWorkbookReader.js';

describe('ExcelSheetSource', () => {
  const reader = new InMemoryWorkbookReader({
    sheets: [
      { name: 'Portada', rows: [['Cuenta'], ['portada']] },
      { name: 'Datos', rows: [['Cuenta'], ['1010'], ['2020']] },
    ],
  });
  const parser = new TabularSheetParser({
    schema: z.object({ cuenta: z.string() }),
    columns: [{ key: 'cuenta', header: 'Cuenta' }],
  });

  it('lee el archivo y parsea la hoja indicada', async () => {
    const result = await new ExcelSheetSource(reader, parser, 'Datos').read('archivo.xlsx');

    expect(reader.readPaths).toContain('archivo.xlsx');
    expect(result.records).toEqual([{ cuenta: '1010' }, { cuenta: '2020' }]);
  });

  it('usa la primera hoja si no se indica ninguna', async () => {
    const result = await new ExcelSheetSource(reader, parser).read('archivo.xlsx');
    expect(result.records).toEqual([{ cuenta: 'portada' }]);
  });
});
