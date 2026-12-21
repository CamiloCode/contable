/**
 * SAE Plus separa el barrio con coma ("CR 11 # 21-11, VILLA LORENA"): se cambian las comas por
 * un espacio y se dejan los espacios sencillos ("CR 11 # 21-11 VILLA LORENA").
 */
export const streetWithoutCommas = (street: string): string =>
  street.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
