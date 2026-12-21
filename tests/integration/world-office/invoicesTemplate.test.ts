import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import JSZip from 'jszip';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { InvoiceImport } from '../../../src/domain/world-office/index.js';
import {
  ExcelJsWorkbookReader,
  findLayoutMismatches,
  selectSheet,
  XlsxTemplateWriter,
} from '../../../src/infrastructure/excel/index.js';
import {
  INVOICE_HEADERS_LAYOUT,
  INVOICE_MOVEMENTS_LAYOUT,
  INVOICE_PAYMENTS_LAYOUT,
  INVOICES_TEMPLATE_PATH,
  TemplateInvoicesFileWriter,
} from '../../../src/infrastructure/world-office/invoices-import/index.js';

const SHEET_FILES = {
  Encabezados: 'xl/worksheets/sheet1.xml',
  Movimientos: 'xl/worksheets/sheet2.xml',
  Pagos: 'xl/worksheets/sheet3.xml',
} as const;

const zipText = async (file: string, path: string): Promise<string> => {
  const zip = await JSZip.loadAsync(await readFile(file));
  return (await zip.file(path)?.async('string')) ?? '';
};

const tvMovement = (documentNumber: number, unitValue: number) => ({
  company: 'EMPRESA DE PRUEBA SAS',
  prefix: 'FVV',
  documentNumber,
  product: '01',
  warehouse: 'Bodega Prueba',
  unitOfMeasure: 'und',
  quantity: 1,
  vatRate: 19,
  unitValue,
  discount: 0,
  note: 'TV con IVA',
});

const cashPayment = (documentNumber: number, value: number) => ({
  company: 'EMPRESA DE PRUEBA SAS',
  prefix: 'FVV',
  documentNumber,
  paymentMethod: 'Efectivo',
  value,
});

const invoice = (
  documentNumber: number,
  customer: string,
  movements: InvoiceImport['movements'] = [],
  payments: InvoiceImport['payments'] = [cashPayment(documentNumber, 50000)],
): InvoiceImport => ({
  movements,
  payments,
  header: {
    company: 'EMPRESA DE PRUEBA SAS',
    prefix: 'FVV',
    documentNumber,
    date: new Date(Date.UTC(2026, 0, 28)),
    seller: '900000001',
    customer,
    concept: 'Factura de Venta',
    paymentMethod: 'Contado',
    dueDate: new Date(Date.UTC(2026, 0, 28)),
  },
});

describe('Plantilla World Office - Importación de facturas', () => {
  it('tiene las pestañas de la plantilla y el layout exacto de cada una', async () => {
    const workbook = await new ExcelJsWorkbookReader().read(INVOICES_TEMPLATE_PATH);

    expect(workbook.sheets.map((s) => s.name)).toEqual([
      'Encabezados',
      'Movimientos de Inventarios',
      'Detalles del Pago',
      'Listas',
    ]);
    for (const layout of [
      INVOICE_HEADERS_LAYOUT,
      INVOICE_MOVEMENTS_LAYOUT,
      INVOICE_PAYMENTS_LAYOUT,
    ]) {
      const sheet = selectSheet(workbook, layout.sheetName);
      expect(findLayoutMismatches(sheet, layout)).toEqual([]);
      expect(sheet.rows[0]).toHaveLength(layout.columns.length);
    }
  });

  it('viene vacía: sin datos de facturas, solo encabezados', async () => {
    const workbook = await new ExcelJsWorkbookReader().read(INVOICES_TEMPLATE_PATH);
    for (const name of ['Encabezados', 'Movimientos de Inventarios', 'Detalles del Pago']) {
      expect(selectSheet(workbook, name).rows).toHaveLength(1);
    }
  });
});

describe('TemplateInvoicesFileWriter', () => {
  let dir: string;
  let output: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'contable-invoices-'));
    output = join(dir, 'facturas.xlsx');
    await new TemplateInvoicesFileWriter(new XlsxTemplateWriter()).write(output, [
      invoice(200001, '70015838', [tvMovement(200001, 8403.36)], [cashPayment(200001, 10000)]),
      invoice(200002, '900123456', [], [cashPayment(200002, 50000)]),
      invoice(200003, '70015838', [tvMovement(200003, 12605.04)], [cashPayment(200003, 15000)]),
    ]);
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('escribe un encabezado por factura desde la fila 2', async () => {
    const sheet = selectSheet(
      await new ExcelJsWorkbookReader().read(output),
      INVOICE_HEADERS_LAYOUT.sheetName,
    );

    expect(findLayoutMismatches(sheet, INVOICE_HEADERS_LAYOUT)).toEqual([]);
    expect(sheet.rows.slice(1).map((r) => r.slice(0, 9))).toEqual([
      [
        'EMPRESA DE PRUEBA SAS',
        'FVV',
        200001,
        new Date(Date.UTC(2026, 0, 28)),
        900000001,
        70015838,
        'Factura de Venta',
        'Contado',
        new Date(Date.UTC(2026, 0, 28)),
      ],
      [
        'EMPRESA DE PRUEBA SAS',
        'FVV',
        200002,
        new Date(Date.UTC(2026, 0, 28)),
        900000001,
        900123456,
        'Factura de Venta',
        'Contado',
        new Date(Date.UTC(2026, 0, 28)),
      ],
      [
        'EMPRESA DE PRUEBA SAS',
        'FVV',
        200003,
        new Date(Date.UTC(2026, 0, 28)),
        900000001,
        70015838,
        'Factura de Venta',
        'Contado',
        new Date(Date.UTC(2026, 0, 28)),
      ],
    ]);
  });

  it('escribe un movimiento por producto, en el orden de las facturas, desde la fila 2', async () => {
    const sheet = selectSheet(
      await new ExcelJsWorkbookReader().read(output),
      INVOICE_MOVEMENTS_LAYOUT.sheetName,
    );

    expect(findLayoutMismatches(sheet, INVOICE_MOVEMENTS_LAYOUT)).toEqual([]);
    expect(sheet.rows.slice(1).map((r) => r.slice(0, 11))).toEqual([
      [
        'EMPRESA DE PRUEBA SAS',
        'FVV',
        200001,
        '01',
        'Bodega Prueba',
        'und',
        1,
        19,
        8403.36,
        0,
        'TV con IVA',
      ],
      [
        'EMPRESA DE PRUEBA SAS',
        'FVV',
        200003,
        '01',
        'Bodega Prueba',
        'und',
        1,
        19,
        12605.04,
        0,
        'TV con IVA',
      ],
    ]);
  });

  it('el producto va como texto para conservar el cero ("01") y las columnas opcionales vacías', async () => {
    const xml = await zipText(output, SHEET_FILES.Movimientos);

    expect(xml).toMatch(/<c r="D2"[^>]* t="s">/);
    expect(xml).toMatch(/<c r="L2" s="\d+"\/>/);
    expect(xml).toContain('<dimension ref="A1:V3"/>');
  });

  it('escribe un pago por factura, en el orden de las facturas, desde la fila 2', async () => {
    const sheet = selectSheet(
      await new ExcelJsWorkbookReader().read(output),
      INVOICE_PAYMENTS_LAYOUT.sheetName,
    );

    expect(findLayoutMismatches(sheet, INVOICE_PAYMENTS_LAYOUT)).toEqual([]);
    expect(sheet.rows.slice(1).map((r) => r.slice(0, 5))).toEqual([
      ['EMPRESA DE PRUEBA SAS', 'FVV', 200001, 'Efectivo', 10000],
      ['EMPRESA DE PRUEBA SAS', 'FVV', 200002, 'Efectivo', 50000],
      ['EMPRESA DE PRUEBA SAS', 'FVV', 200003, 'Efectivo', 15000],
    ]);
    expect(await zipText(output, SHEET_FILES.Pagos)).toContain('<dimension ref="A1:I4"/>');
  });

  it('las fechas usan el formato dd/mm/aaaa de la columna en la plantilla', async () => {
    const xml = await zipText(output, SHEET_FILES.Encabezados);
    const styles = await zipText(output, 'xl/styles.xml');
    const dateStyle = /<c r="D2" s="(\d+)"/.exec(xml)?.[1];
    const xfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1]?.match(/<xf [^>]*>/g) ?? [];

    expect(/<c r="I2" s="(\d+)"/.exec(xml)?.[1]).toBe(dateStyle);
    expect(xfs[Number(dateStyle)]).toContain('numFmtId="164"');
    expect(styles).toContain('<numFmt numFmtId="164" formatCode="dd/mm/yyyy;@"/>');
    expect(xml).toContain('<dimension ref="A1:P4"/>');
  });

  it('conserva protección, comentarios y la hoja oculta Listas', async () => {
    for (const file of [INVOICES_TEMPLATE_PATH, output]) {
      expect(await zipText(file, 'xl/workbook.xml')).toMatch(/<workbookProtection/);
      expect(await zipText(file, 'xl/workbook.xml')).toMatch(/name="Listas" [^>]*state="hidden"/);
      expect(await zipText(file, SHEET_FILES.Encabezados)).toMatch(/<sheetProtection /);
      expect(await zipText(file, SHEET_FILES.Movimientos)).toMatch(/<sheetProtection /);
      expect(await zipText(file, SHEET_FILES.Pagos)).toMatch(/<sheetProtection /);
      expect((await zipText(file, 'xl/comments1.xml')).match(/<comment /g)).toHaveLength(16);
    }
  });
});
