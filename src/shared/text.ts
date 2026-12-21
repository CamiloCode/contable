/** Normaliza un texto para compararlo: sin acentos, minúsculas y espacios colapsados. */
export const normalizeText = (value: string): string =>
  value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
