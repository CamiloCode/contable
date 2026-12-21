import { describe, expect, it } from 'vitest';
import { splitFirstWord } from '../../../../src/domain/conversion/names.js';

describe('splitFirstWord', () => {
  it.each<[string | undefined, [string | undefined, string | undefined]]>([
    ['LUIS ALFREDO', ['LUIS', 'ALFREDO']],
    ['LAURA DEL CARMEN', ['LAURA', 'DEL CARMEN']],
    ['MARIA DE LOS ANGELES', ['MARIA', 'DE LOS ANGELES']],
    ['LUISA', ['LUISA', undefined]],
    ['  ANA   LUCIA  ', ['ANA', 'LUCIA']],
    ['', [undefined, undefined]],
    [undefined, [undefined, undefined]],
  ])('"%s" -> %j', (text, expected) => {
    expect(splitFirstWord(text)).toEqual(expected);
  });
});
