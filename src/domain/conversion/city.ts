import { normalizeText } from '../../shared/text.js';
import { CITIES } from '../world-office/index.js';
import { UnknownCityError } from './errors.js';

const CITIES_BY_NORMALIZED_NAME = new Map(CITIES.map((city) => [normalizeText(city), city]));

/**
 * Busca la ciudad en el catálogo de World Office ignorando mayúsculas y acentos
 * y la devuelve con el texto exacto del catálogo ("VILLAVICENCIO" -> "Villavicencio").
 */
export const toWorldOfficeCity = (city: string): string => {
  const match = CITIES_BY_NORMALIZED_NAME.get(normalizeText(city));
  if (match === undefined) throw new UnknownCityError(city);
  return match;
};
