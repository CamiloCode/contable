import type { ThirdPartyImportWriter } from '../../../application/ports/index.js';
import type { ThirdPartyImport } from '../../../domain/world-office/index.js';
import type { TemplateRowsWriter } from '../../excel/index.js';
import { THIRD_PARTIES_LAYOUT } from './layout.js';
import { THIRD_PARTIES_FIRST_DATA_ROW, THIRD_PARTIES_TEMPLATE_PATH } from './template.js';
import { toImportRow } from './toImportRow.js';

/**
 * Archivo de importación sobre la plantilla oficial: conserva protección, listas
 * desplegables, comentarios y la hoja oculta LISTAS.
 */
export class TemplateThirdPartiesFileWriter implements ThirdPartyImportWriter {
  constructor(private readonly writer: TemplateRowsWriter) {}

  write(outputPath: string, thirdParties: readonly ThirdPartyImport[]): Promise<void> {
    return this.writer.write({
      templatePath: THIRD_PARTIES_TEMPLATE_PATH,
      outputPath,
      sheetName: THIRD_PARTIES_LAYOUT.sheetName,
      firstRow: THIRD_PARTIES_FIRST_DATA_ROW,
      rows: thirdParties.map(toImportRow),
    });
  }
}
