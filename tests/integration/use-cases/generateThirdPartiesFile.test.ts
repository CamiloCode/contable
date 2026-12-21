import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ThirdPartyImportWriter } from '../../../src/application/ports/index.js';
import {
  GenerateThirdPartiesFileUseCase,
  type GenerateThirdPartiesFileResult,
} from '../../../src/application/use-cases/index.js';
import { DEFAULTS } from '../../../src/config/defaults.js';
import {
  ExcelJsWorkbookReader,
  findLayoutMismatches,
  type Sheet,
  selectSheet,
  XlsxTemplateWriter,
} from '../../../src/infrastructure/excel/index.js';
import { ExcelRejectedRecordsWriter } from '../../../src/infrastructure/rejected/index.js';
import { createSaePlusBillingReportSource } from '../../../src/infrastructure/sae-plus/index.js';
import { createExistingThirdPartiesSource } from '../../../src/infrastructure/world-office/third-parties-export/index.js';
import {
  createThirdPartiesParser,
  PlainThirdPartiesFileWriter,
  TemplateThirdPartiesFileWriter,
  THIRD_PARTIES_LAYOUT,
  type ThirdPartyRow,
  ZodThirdPartyImportValidator,
} from '../../../src/infrastructure/world-office/third-parties-import/index.js';

const fixture = (name: string): string =>
  fileURLToPath(new URL(`../../fixtures/${name}`, import.meta.url));

describe.each<[string, () => ThirdPartyImportWriter]>([
  ['simple', () => new PlainThirdPartiesFileWriter()],
  ['plantilla oficial', () => new TemplateThirdPartiesFileWriter(new XlsxTemplateWriter())],
])(
  'Generación del archivo de terceros de World Office - formato %s (muestras ficticias)',
  (_, createWriter) => {
    const reader = new ExcelJsWorkbookReader();
    let dir: string;
    let result: GenerateThirdPartiesFileResult;
    let sheet: Sheet;
    let rows: readonly ThirdPartyRow[];

    beforeAll(async () => {
      dir = await mkdtemp(join(tmpdir(), 'contable-terceros-'));
      const outputFile = join(dir, 'worldoffice-terceros-sample.xlsx');
      result = await new GenerateThirdPartiesFileUseCase({
        billingReport: createSaePlusBillingReportSource(reader),
        existingThirdParties: createExistingThirdPartiesSource(reader),
        validator: new ZodThirdPartyImportValidator(),
        writer: createWriter(),
        rejectedWriter: new ExcelRejectedRecordsWriter(),
        defaults: DEFAULTS,
      }).execute({
        saePlusFile: fixture('saeplus-sample.xlsx'),
        worldOfficeExportFile: fixture('worldoffice-terceros-existentes-sample.xlsx'),
        outputFile,
        rejectedFile: join(dir, 'rechazados.xlsx'),
      });
      sheet = selectSheet(await reader.read(outputFile), THIRD_PARTIES_LAYOUT.sheetName);
      rows = createThirdPartiesParser().parse(sheet).records;
    });

    afterAll(() => rm(dir, { recursive: true, force: true }));

    const byId = (id: string): ThirdPartyRow | undefined =>
      rows.find((r) => r.identification === id);

    it('escribe solo los 12 clientes que están en SAE Plus y no en World Office', () => {
      expect(result.existingCount).toBe(13);
      expect(result.writtenCount).toBe(12);
      expect(result.conversionErrors).toEqual([]);
      expect(result.rejectedCount).toBe(0);
      expect(rows.map((r) => r.identification)).toEqual(
        result.newCustomers.map((c) => c.identification.number),
      );
    });

    it('no incluye clientes que ya existen ni terceros que solo están en World Office', () => {
      for (const id of ['1000007919', '7031676', '900095028', '860000001', '79999999']) {
        expect(byId(id)).toBeUndefined();
      }
    });

    it('genera el formato exacto de la plantilla y cumple todas las reglas de World Office', () => {
      expect(findLayoutMismatches(sheet, THIRD_PARTIES_LAYOUT)).toEqual([]);
      expect(createThirdPartiesParser().parse(sheet).errors).toEqual([]);
    });

    it('separa nombres y apellidos por la primera palabra', () => {
      expect(byId('1000071271')).toMatchObject({
        firstNameOrBusinessName: 'LAURA',
        middleName: 'DEL CARMEN',
        firstLastName: 'SILVA',
        secondLastName: 'DIAZ',
        address: expect.not.stringContaining(',') as string,
      });
      expect(byId('70023757')).toMatchObject({
        firstNameOrBusinessName: 'LUISA',
        middleName: undefined,
        firstLastName: 'TORRES',
        secondLastName: 'MORALES',
      });
    });

    it('carga el NIT sin dígito de verificación y como persona jurídica', () => {
      expect(byId('900102947')).toMatchObject({
        identificationType: 'NIT',
        firstNameOrBusinessName: 'CONSTRUCCIONES DEMO SAS',
        firstLastName: undefined,
        contributorType: 'Persona Jurídica',
        thirdPartyType: 'Cliente',
        addressType: 'Empresa/Oficina',
        addressName: 'Principal',
        paymentMethod: 'Contado',
      });
    });

    it('usa ciudades del catálogo, CE para extranjeros y correo por defecto si falta o es inválido', () => {
      expect(byId('70079190')).toMatchObject({
        identificationType: 'Cédula de Extranjería',
        identificationCity: 'Villavicencio',
        addressCity: 'Villavicencio',
        emails: 'diego.morales9@example.com',
        thirdPartyType: 'Cliente',
        addressType: 'Casa',
        addressName: 'Principal',
        paymentMethod: 'Contado',
      });
      expect(byId('1000071271')?.emails).toBe('correo@hotmail.com');
      expect(byId('70166299')?.emails).toBe('correo@hotmail.com');
    });
  },
);
