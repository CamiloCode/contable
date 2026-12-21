import type { ExistingThirdPartiesSource } from '../../../application/ports/index.js';
import { ExcelSheetSource, TabularSheetParser, type WorkbookReader } from '../../excel/index.js';
import {
  THIRD_PARTIES_EXPORT_COLUMNS,
  THIRD_PARTIES_EXPORT_HEADER_ROW,
  THIRD_PARTIES_EXPORT_SHEET,
} from './layout.js';
import { worldOfficeThirdPartySchema } from './schema.js';

/** Parser de la exportación "Empresas y personas" de World Office -> WorldOfficeThirdParty[]. */
export const createThirdPartiesExportParser = (): TabularSheetParser<
  typeof worldOfficeThirdPartySchema
> =>
  new TabularSheetParser({
    schema: worldOfficeThirdPartySchema,
    columns: THIRD_PARTIES_EXPORT_COLUMNS,
    headerRow: THIRD_PARTIES_EXPORT_HEADER_ROW,
  });

/** Adaptador del puerto `ExistingThirdPartiesSource`: lee la hoja "Empresas y personas". */
export const createExistingThirdPartiesSource = (
  reader: WorkbookReader,
): ExistingThirdPartiesSource =>
  new ExcelSheetSource(reader, createThirdPartiesExportParser(), THIRD_PARTIES_EXPORT_SHEET);
