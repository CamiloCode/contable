/** Pesos de la DIAN para el dígito de verificación, aplicados de derecha a izquierda. */
const WEIGHTS = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];

/** Calcula el dígito de verificación (DV) de un NIT sin DV. */
export const nitCheckDigit = (nit: string): number => {
  let sum = 0;
  for (let i = 0; i < nit.length; i++) {
    sum += Number(nit.charAt(nit.length - 1 - i)) * (WEIGHTS[i] ?? 0);
  }
  const remainder = sum % 11;
  return remainder > 1 ? 11 - remainder : remainder;
};

/** Indica si el último dígito de `nitWithCheckDigit` es un DV válido para el resto. */
export const hasValidCheckDigit = (nitWithCheckDigit: string): boolean =>
  /^\d{2,16}$/.test(nitWithCheckDigit) &&
  nitCheckDigit(nitWithCheckDigit.slice(0, -1)) === Number(nitWithCheckDigit.slice(-1));
