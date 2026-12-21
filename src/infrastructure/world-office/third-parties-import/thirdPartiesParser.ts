import { TabularSheetParser } from '../../excel/index.js';
import { THIRD_PARTIES_LAYOUT, THIRD_PARTY_COLUMNS } from './layout.js';
import { thirdPartySchema } from './schema.js';

export const createThirdPartiesParser = (): TabularSheetParser<typeof thirdPartySchema> =>
  new TabularSheetParser({
    schema: thirdPartySchema,
    columns: THIRD_PARTY_COLUMNS,
    headerRow: THIRD_PARTIES_LAYOUT.headerRow,
  });
