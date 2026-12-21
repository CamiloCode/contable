import { describe, expect, it } from 'vitest';
import { normalizeText } from '../../../src/shared/text.js';

describe('normalizeText', () => {
  it.each([
    ['  Descripción  ', 'descripcion'],
    ['N°   de  Póliza', 'n° de poliza'],
    ['IMPORTE', 'importe'],
  ])('normaliza "%s" -> "%s"', (input, expected) => {
    expect(normalizeText(input)).toBe(expected);
  });
});
