import { describe, expect, it } from 'vitest';
import { formatIssue, labelsOf } from '../../../../src/infrastructure/excel/issues.js';

describe('formatIssue', () => {
  const labels = labelsOf([{ key: 'firstLastName', header: 'Primer Apellido *' }]);

  it('usa el encabezado de Excel en vez del nombre del campo', () => {
    expect(formatIssue({ path: ['firstLastName'], message: 'Obligatorio' }, labels)).toBe(
      'Primer Apellido *: Obligatorio',
    );
  });

  it('conserva campos sin encabezado conocido y rutas anidadas', () => {
    expect(formatIssue({ path: ['otro', 0], message: 'M' }, labels)).toBe('otro.0: M');
  });

  it('devuelve solo el mensaje si no hay ruta', () => {
    expect(formatIssue({ path: [], message: 'General' }, labels)).toBe('General');
  });
});
