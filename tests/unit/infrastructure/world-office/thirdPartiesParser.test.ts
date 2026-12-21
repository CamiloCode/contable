import { describe, expect, it } from 'vitest';
import {
  createThirdPartiesParser,
  THIRD_PARTY_COLUMNS,
} from '../../../../src/infrastructure/world-office/third-parties-import/index.js';
import { aThirdPartyRow, toCells } from '../../../helpers/thirdPartyRowBuilder.js';

const headers = THIRD_PARTY_COLUMNS.map((c) => c.header);
const groups = THIRD_PARTY_COLUMNS.map((c) => c.group);

describe('createThirdPartiesParser', () => {
  it('lee los datos desde la fila 3 y reporta errores con número de fila de Excel', () => {
    const sheet = {
      name: 'Importación Terceros',
      rows: [groups, headers, toCells(aThirdPartyRow()), toCells(aThirdPartyRow({ emails: 'x' }))],
    };

    const result = createThirdPartiesParser().parse(sheet);

    expect(result.records).toHaveLength(1);
    expect(result.errors).toEqual([
      { row: 4, message: expect.stringMatching(/^Email \*: /) as string },
    ]);
  });
});
