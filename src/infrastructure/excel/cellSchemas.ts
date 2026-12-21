import { z } from 'zod';

/** Bloques reutilizables de zod para validar valores de celdas de Excel. */

export const REQUIRED_MESSAGE = 'Campo obligatorio';

/** Celda vacía -> undefined; números -> texto; el resto se deja para que lo valide zod. */
export const toText = (value: unknown): unknown => {
  if (typeof value === 'string') return value.trim() === '' ? undefined : value;
  if (typeof value === 'number') return String(value);
  return value ?? undefined;
};

/** Como `toText`, pero además quita espacios sobrantes ("ANA  PEREZ " -> "ANA PEREZ"). */
export const toCleanText = (value: unknown): unknown => {
  const text = toText(value);
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : text;
};

/** Acepta número o texto con coma decimal ("0,00966"). */
export const toDecimal = (value: unknown): unknown => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value.replace(',', '.'));
  return toText(value);
};

/** Convierte la celda a texto antes de validar con `schema`. */
export const cell = <T extends z.ZodType>(schema: T): z.ZodPreprocess<T> =>
  z.preprocess(toText, schema);

/** Convierte la celda a texto limpio (sin espacios sobrantes) antes de validar con `schema`. */
export const cleanCell = <T extends z.ZodType>(schema: T): z.ZodPreprocess<T> =>
  z.preprocess(toCleanText, schema);

/** Convierte la celda a número antes de validar con `schema`. */
export const numericCell = <T extends z.ZodType>(schema: T): z.ZodPreprocess<T> =>
  z.preprocess(toDecimal, schema);

export const str = (max = Number.MAX_SAFE_INTEGER): z.ZodString =>
  z.string({ error: REQUIRED_MESSAGE }).max(max, `Máximo ${max} caracteres`);

export const num = (): z.ZodNumber => z.number({ error: `${REQUIRED_MESSAGE} (numérico)` });

export const enumOf = <const T extends readonly [string, ...string[]]>(
  values: T,
): z.ZodEnum<{ [K in T[number]]: K }> =>
  z.enum(values, { error: `Valores válidos: ${values.join(', ')}` });
