import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  ExportFileNotFoundError,
  findExportFile,
  pickLatestExportFile,
} from '../../../../src/infrastructure/world-office/third-parties-export/index.js';

const FALLBACK = 'worldoffice-terceros-existentes.xlsx';

describe('pickLatestExportFile', () => {
  it('reconoce el nombre con que World Office descarga la exportación', () => {
    expect(pickLatestExportFile(['Exportación Documento TD 2026-11-12 18_42_01.xlsx'])).toBe(
      'Exportación Documento TD 2026-11-12 18_42_01.xlsx',
    );
  });

  it('elige la más reciente por fecha y hora del nombre', () => {
    expect(
      pickLatestExportFile([
        'Exportación Documento TD 2026-11-12 18_42_01.xlsx',
        'Exportación Documento TD 2026-12-01 08_00_00.xlsx',
        'Exportación Documento TD 2026-12-01 07_59_59.xlsx',
      ]),
    ).toBe('Exportación Documento TD 2026-12-01 08_00_00.xlsx');
  });

  it('acepta la "ó" descompuesta (como la guarda macOS)', () => {
    const nfd = 'Exportación Documento TD 2026-11-12 18_42_01.xlsx'.normalize('NFD');
    expect(pickLatestExportFile([nfd])).toBe(nfd);
  });

  it('ignora otros archivos, el archivo temporal de Excel y otras extensiones', () => {
    expect(
      pickLatestExportFile([
        'saeplus-enero-2026.xlsx',
        '~$Exportación Documento TD 2026-11-12 18_42_01.xlsx',
        'Exportación Documento TD 2026-11-12 18_42_01.csv',
        'Exportación Documento TD 2026-11-12.xlsx',
      ]),
    ).toBeUndefined();
  });
});

describe('findExportFile', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'contable-export-'));
  });

  afterEach(() => rm(dir, { recursive: true, force: true }));

  const touch = (name: string) => writeFile(join(dir, name), '');

  it('prefiere la exportación de World Office sobre el nombre anterior', async () => {
    await touch(FALLBACK);
    await touch('Exportación Documento TD 2026-11-12 18_42_01.xlsx');

    expect(await findExportFile(dir, FALLBACK)).toBe(
      join(dir, 'Exportación Documento TD 2026-11-12 18_42_01.xlsx'),
    );
  });

  it('usa el nombre anterior si no hay exportación con el formato de World Office', async () => {
    await touch(FALLBACK);

    expect(await findExportFile(dir, FALLBACK)).toBe(join(dir, FALLBACK));
  });

  it('falla si no hay ninguna', async () => {
    await touch('otro.xlsx');

    await expect(findExportFile(dir, FALLBACK)).rejects.toThrow(ExportFileNotFoundError);
  });
});
