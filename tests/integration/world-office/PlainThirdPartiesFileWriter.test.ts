import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import JSZip from 'jszip';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ExcelJsWorkbookReader } from '../../../src/infrastructure/excel/index.js';
import {
  PlainThirdPartiesFileWriter,
  THIRD_PARTY_COLUMNS,
} from '../../../src/infrastructure/world-office/third-parties-import/index.js';
import { aThirdPartyImport } from '../../helpers/thirdPartyImportBuilder.js';

describe('PlainThirdPartiesFileWriter', () => {
  let dir: string;
  let output: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'contable-plain-'));
    output = join(dir, 'sub', 'terceros.xlsx');
    await new PlainThirdPartiesFileWriter().write(output, [
      aThirdPartyImport({ identification: '123' }),
    ]);
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('genera una sola hoja, sin protección, listas desplegables ni comentarios', async () => {
    const zip = await JSZip.loadAsync(await readFile(output));
    const workbookXml = (await zip.file('xl/workbook.xml')?.async('string')) ?? '';
    const sheetXml = (await zip.file('xl/worksheets/sheet1.xml')?.async('string')) ?? '';

    expect(workbookXml).not.toContain('Protection');
    expect(sheetXml).not.toMatch(/Protection|dataValidation/);
    expect(Object.keys(zip.files).some((f) => f.includes('comments'))).toBe(false);
    expect((await new ExcelJsWorkbookReader().read(output)).sheets.map((s) => s.name)).toEqual([
      'Importación Terceros',
    ]);
  });

  it('pone los grupos en la fila 1, los encabezados en la 2 y los datos desde la 3', async () => {
    const [sheet] = (await new ExcelJsWorkbookReader().read(output)).sheets;
    expect(sheet?.rows[0]?.[0]).toBe('Ficha Principal');
    expect(sheet?.rows[0]?.[22]).toBe('Ficha Dirección');
    expect(sheet?.rows[1]).toEqual(THIRD_PARTY_COLUMNS.map((c) => c.header));
    expect(sheet?.rows[2]?.slice(0, 2)).toEqual(['Cédula de ciudadanía', 123]);
  });

  it('combina los grupos de la fila 1 como en la plantilla', async () => {
    const zip = await JSZip.loadAsync(await readFile(output));
    const sheetXml = (await zip.file('xl/worksheets/sheet1.xml')?.async('string')) ?? '';
    expect(sheetXml.match(/<mergeCell ref="([^"]+)"/g)).toEqual([
      '<mergeCell ref="A1:V1"',
      '<mergeCell ref="W1:AD1"',
    ]);
  });
});
