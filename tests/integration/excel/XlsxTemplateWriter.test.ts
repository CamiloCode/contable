import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import JSZip from 'jszip';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TemplateError } from '../../../src/infrastructure/excel/index.js';
import {
  ExcelJsWorkbookReader,
  XlsxTemplateWriter,
} from '../../../src/infrastructure/excel/index.js';
import { INVOICES_TEMPLATE_PATH } from '../../../src/infrastructure/world-office/invoices-import/index.js';
import { THIRD_PARTIES_TEMPLATE_PATH } from '../../../src/infrastructure/world-office/third-parties-import/index.js';

const SHEET = 'Importación Terceros';

/** Cuenta apariciones de `pattern` en un archivo interno del xlsx. */
const countInZip = async (file: string, path: string, pattern: RegExp): Promise<number> => {
  const zip = await JSZip.loadAsync(await readFile(file));
  const xml = (await zip.file(path)?.async('string')) ?? '';
  return xml.match(pattern)?.length ?? 0;
};

describe('XlsxTemplateWriter', () => {
  const writer = new XlsxTemplateWriter();
  let dir: string;
  let output: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'contable-writer-'));
    output = join(dir, 'sub', 'salida.xlsx');
    await writer.write({
      templatePath: THIRD_PARTIES_TEMPLATE_PATH,
      outputPath: output,
      sheetName: SHEET,
      firstRow: 3,
      rows: [
        ['Texto <&> "especial"', 123, true, null, new Date(Date.UTC(2026, 0, 1))],
        ['Texto <&> "especial"', 4.5],
      ],
    });
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('escribe textos, números, booleanos y fechas desde la fila indicada', async () => {
    const workbook = await new ExcelJsWorkbookReader().read(output);
    const sheet = workbook.sheets.find((s) => s.name === SHEET);

    expect(sheet?.rows[2]?.slice(0, 5)).toEqual([
      'Texto <&> "especial"',
      123,
      true,
      null,
      46023, // serial de Excel para 2026-01-01
    ]);
    expect(sheet?.rows[3]?.slice(0, 2)).toEqual(['Texto <&> "especial"', 4.5]);
    expect(sheet?.rows).toHaveLength(4);
  });

  it('conserva listas desplegables, protección, comentarios y la hoja oculta de la plantilla', async () => {
    for (const file of [THIRD_PARTIES_TEMPLATE_PATH, output]) {
      expect(await countInZip(file, 'xl/worksheets/sheet1.xml', /<x14:dataValidation /g)).toBe(9);
      expect(await countInZip(file, 'xl/workbook.xml', /<workbookProtection/g)).toBe(1);
      expect(await countInZip(file, 'xl/workbook.xml', /state="hidden"/g)).toBe(1);
      expect(await countInZip(file, 'xl/comments1.xml', /<comment /g)).toBe(30);
    }
  });

  it('reutiliza el texto compartido cuando se repite', async () => {
    const before = await countInZip(THIRD_PARTIES_TEMPLATE_PATH, 'xl/sharedStrings.xml', /<si>/g);
    expect(await countInZip(output, 'xl/sharedStrings.xml', /<si>/g)).toBe(before + 1);
  });

  it('falla si la hoja no existe', async () => {
    await expect(
      writer.write({
        templatePath: THIRD_PARTIES_TEMPLATE_PATH,
        outputPath: join(dir, 'x.xlsx'),
        sheetName: 'No existe',
        firstRow: 3,
        rows: [],
      }),
    ).rejects.toThrow(TemplateError);
  });

  it('falla si la plantilla no tiene filas suficientes', async () => {
    await expect(
      writer.write({
        templatePath: THIRD_PARTIES_TEMPLATE_PATH,
        outputPath: join(dir, 'x.xlsx'),
        sheetName: SHEET,
        firstRow: 7001,
        rows: [['a'], ['b']],
      }),
    ).rejects.toThrow(/filas suficientes/);
  });

  describe('writeSheets', () => {
    let sheetsOutput: string;

    beforeAll(async () => {
      sheetsOutput = join(dir, 'varias-hojas.xlsx');
      await writer.writeSheets({
        templatePath: INVOICES_TEMPLATE_PATH,
        outputPath: sheetsOutput,
        sheets: [
          { sheetName: 'Encabezados', firstRow: 2, rows: [['A', 'B', 1]] },
          {
            sheetName: 'Detalles del Pago',
            firstRow: 2,
            rows: [
              ['X', null, null, null, null, null, null, null, new Date(Date.UTC(2026, 0, 28))],
              ['Y'],
            ],
          },
        ],
      });
    });

    it('agrega filas que la plantilla no trae, en varias hojas a la vez', async () => {
      const workbook = await new ExcelJsWorkbookReader().read(sheetsOutput);
      const rows = (name: string) => workbook.sheets.find((s) => s.name === name)?.rows;

      expect(rows('Encabezados')?.[1]?.slice(0, 3)).toEqual(['A', 'B', 1]);
      expect(
        rows('Detalles del Pago')
          ?.slice(1)
          .map((r) => r[0]),
      ).toEqual(['X', 'Y']);
      expect(rows('Movimientos de Inventarios')).toHaveLength(1);
    });

    it('da a las celdas nuevas el estilo de su columna y amplía la dimensión', async () => {
      const xml = await JSZip.loadAsync(await readFile(sheetsOutput)).then(
        (zip) => zip.file('xl/worksheets/sheet3.xml')?.async('string') ?? '',
      );

      expect(xml).toContain('<dimension ref="A1:I3"/>');
      expect(xml).toMatch(/<c r="A3" s="1" t="s">/);
      expect(xml).toContain('<c r="I2" s="3"><v>46050</v></c>');
    });

    it('inserta las filas nuevas en orden entre las que ya existen', async () => {
      const output2 = join(dir, 'intercaladas.xlsx');
      await writer.writeSheets({
        templatePath: THIRD_PARTIES_TEMPLATE_PATH,
        outputPath: output2,
        sheets: [{ sheetName: SHEET, firstRow: 7001, rows: [['a'], ['b'], ['c']] }],
      });
      const sheet = (await new ExcelJsWorkbookReader().read(output2)).sheets.find(
        (s) => s.name === SHEET,
      );

      expect(sheet?.rows.slice(7000).map((r) => r[0])).toEqual(['a', 'b', 'c']);
    });

    it('no cambia la hoja si no hay filas', async () => {
      const output3 = join(dir, 'sin-filas.xlsx');
      await writer.writeSheets({
        templatePath: INVOICES_TEMPLATE_PATH,
        outputPath: output3,
        sheets: [{ sheetName: 'Encabezados', firstRow: 2, rows: [] }],
      });
      const read = (file: string) =>
        JSZip.loadAsync(readFile(file)).then(
          (zip) => zip.file('xl/worksheets/sheet1.xml')?.async('string') ?? '',
        );

      expect(await read(output3)).toBe(await read(INVOICES_TEMPLATE_PATH));
    });
  });
});
