import type { ThirdPartyImportSource } from '../../../application/ports/index.js';
import { ExcelSheetSource, type WorkbookReader } from '../../excel/index.js';
import { THIRD_PARTIES_LAYOUT } from './layout.js';
import { createThirdPartiesParser } from './thirdPartiesParser.js';

/** Adaptador del puerto `ThirdPartyImportSource`: lee la hoja "Importación Terceros". */
export const createThirdPartyImportSource = (reader: WorkbookReader): ThirdPartyImportSource =>
  new ExcelSheetSource(reader, createThirdPartiesParser(), THIRD_PARTIES_LAYOUT.sheetName);
