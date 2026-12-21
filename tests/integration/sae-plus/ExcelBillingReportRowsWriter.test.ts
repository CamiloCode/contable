import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { streetWithoutCommas } from '../../../src/domain/conversion/index.js';
import type { SaePlusBillingRecord } from '../../../src/domain/sae-plus/index.js';
import {
  ExcelJsWorkbookReader,
  MissingColumnsError,
  SimpleTableFileWriter,
} from '../../../src/infrastructure/excel/index.js';
import {
  ExcelBillingReportRowsWriter,
  saePlusBillingRecordSchema,
} from '../../../src/infrastructure/sae-plus/index.js';
import {
  aSaePlusRow,
  type RawSaePlusRow,
  SAE_PLUS_HEADER_CELLS,
  toSaePlusCells,
} from '../../helpers/saePlusRowBuilder.js';

const record = (overrides: Partial<RawSaePlusRow>): SaePlusBillingRecord =>
  saePlusBillingRecordSchema.parse(aSaePlusRow(overrides));

const creditNote: Partial<RawSaePlusRow> = {
  consecutive: 7,
  prefix: 'NC',
  documentType: 'NOTA CREDITO',
  identification: 1000000001,
};

describe('ExcelBillingReportRowsWriter', () => {
  const reader = new ExcelJsWorkbookReader();
  const writer = new ExcelBillingReportRowsWriter(reader);
  let dir: string;
  let source: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'contable-rows-'));
    source = join(dir, 'saeplus.xlsx');
    // Mismo consecutivo con otro prefijo: solo se copia la fila del documento pedido.
    await new SimpleTableFileWriter(
      'Sheet1',
      SAE_PLUS_HEADER_CELLS.map((c) => (c === null ? '' : String(c))),
    ).write(source, [
      toSaePlusCells(aSaePlusRow({ consecutive: 7 })),
      toSaePlusCells(aSaePlusRow(creditNote)),
      toSaePlusCells(aSaePlusRow({ consecutive: 8 })),
    ]);
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  it('copia el encabezado y solo las filas pedidas, con todas sus celdas como vienen', async () => {
    const output = join(dir, 'notas.xlsx');
    await writer.write({ saePlusFile: source, outputFile: output, records: [record(creditNote)] });

    const sourceRows = (await reader.read(source)).sheets[0]?.rows ?? [];
    const written = (await reader.read(output)).sheets[0];

    expect(written?.name).toBe('Sheet1');
    expect(written?.rows).toEqual([sourceRows[0], sourceRows[2]]);
    expect(written?.rows[1]?.[9]).toBe('28/01/2026');
  });

  it('aplica los ajustes solo a las columnas indicadas', async () => {
    const output = join(dir, 'notas-direccion.xlsx');
    await new ExcelBillingReportRowsWriter(reader, { Dirección: streetWithoutCommas }).write({
      saePlusFile: source,
      outputFile: output,
      records: [record(creditNote)],
    });

    const sourceRow = (await reader.read(source)).sheets[0]?.rows[2] ?? [];
    const row = (await reader.read(output)).sheets[0]?.rows[1] ?? [];
    const address = SAE_PLUS_HEADER_CELLS.indexOf('Dirección');

    expect(sourceRow[address]).toBe('CR 11 SUR # 21-11, VILLA LORENA');
    expect(row[address]).toBe('CR 11 SUR # 21-11 VILLA LORENA');
    // El resto de la fila queda igual (el detalle de la suscripción conserva su coma).
    expect(row.filter((_, i) => i !== address)).toEqual(sourceRow.filter((_, i) => i !== address));
  });

  it('falla si el reporte no tiene las columnas para identificar el documento', async () => {
    const broken = join(dir, 'sin-columnas.xlsx');
    await new SimpleTableFileWriter('Sheet1', ['', 'Otra']).write(broken, [[null, 1]]);

    await expect(
      writer.write({ saePlusFile: broken, outputFile: join(dir, 'x.xlsx'), records: [] }),
    ).rejects.toThrow(MissingColumnsError);
  });
});
