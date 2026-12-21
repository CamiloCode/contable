import { z } from 'zod';
import {
  ADDRESS_TYPES,
  BUSINESS_IDENTIFICATION_TYPE,
  CITIES,
  CONTRIBUTOR_TYPES,
  ECONOMIC_ACTIVITY_CODES,
  IDENTIFICATION_TYPES,
  isWorldOfficeEmail,
  TAX_ADMIN_CLASSIFICATIONS,
  TAX_EXCEPTIONS,
  THIRD_PARTY_TYPES,
  YES_NO,
} from '../../../domain/world-office/index.js';
import { cell, enumOf, numericCell, REQUIRED_MESSAGE, str, toText } from '../../excel/index.js';

/** Reglas tomadas de los comentarios de cada encabezado en la plantilla de World Office. */

const LIST_SEPARATOR = ',';

const inCatalog = (catalog: readonly string[], label: string) => {
  const allowed = new Set(catalog);
  return str().refine((v) => allowed.has(v), `${label} no existe en World Office`);
};

/** Lista separada por comas sin espacios, donde cada elemento cumple `isValid`. */
const commaList = (isValid: (item: string) => boolean, message: string) =>
  str().refine((v) => v.split(LIST_SEPARATOR).every(isValid), message);

const thirdPartyTypes = new Set<string>(THIRD_PARTY_TYPES);

export const thirdPartySchema = z
  .object({
    identificationType: cell(enumOf(IDENTIFICATION_TYPES)),
    identification: cell(str(20).regex(/^[A-Za-z0-9]+$/, 'Solo letras y números, sin espacios')),
    identificationCity: cell(inCatalog(CITIES, 'Ciudad')),
    firstNameOrBusinessName: cell(str(50)),
    middleName: cell(str(50).optional()),
    firstLastName: cell(str(50).optional()),
    secondLastName: cell(str(50).optional()),
    thirdPartyType: cell(
      commaList(
        (t) => thirdPartyTypes.has(t),
        `Valores válidos (separados por coma sin espacios): ${THIRD_PARTY_TYPES.join(', ')}`,
      ),
    ),
    code: cell(str(10).regex(/^\d+$/, 'Solo dígitos').optional()),
    active: cell(enumOf(YES_NO).optional()),
    economicActivity: z.preprocess(
      (v) => (typeof v === 'number' ? String(v).padStart(4, '0') : toText(v)),
      inCatalog(ECONOMIC_ACTIVITY_CODES, 'Actividad económica').optional(),
    ),
    contributorType: cell(enumOf(CONTRIBUTOR_TYPES)),
    taxAdminClassification: cell(enumOf(TAX_ADMIN_CLASSIFICATIONS)),
    taxException: cell(enumOf(TAX_EXCEPTIONS).optional()),
    reteicaPurchaseRate: numericCell(z.number().min(0).max(1).optional()),
    appliesReteicaSales: cell(enumOf(YES_NO).optional()),
    handlesCreditLimit: cell(enumOf(YES_NO).optional()),
    seller: cell(str(200).optional()),
    priceList: cell(str(50).optional()),
    paymentMethod: cell(str(100).optional()),
    termDays: numericCell(z.number().int().min(0).max(9999).optional()),
    discountPercentage: numericCell(
      z
        .number()
        .min(0)
        .max(100)
        .refine((n) => Number.isInteger(Math.round(n * 1e6) / 1e4), 'Máximo dos decimales')
        .optional(),
    ),
    addressType: cell(enumOf(ADDRESS_TYPES)),
    addressName: cell(str(50)),
    address: cell(str(500)),
    phones: cell(
      commaList(
        (p) => /^\d{1,10}$/.test(p),
        'Cada teléfono: máximo 10 dígitos, separados por coma sin espacios',
      ),
    ),
    emails: cell(
      commaList(
        isWorldOfficeEmail,
        'Cada correo: formato nombre@organizacion.tipo, máximo 60 caracteres, separados por coma sin espacios',
      ),
    ),
    addressCity: cell(inCatalog(CITIES, 'Ciudad')),
    zone: cell(str(50).optional()),
    neighborhood: cell(str(50).optional()),
  })
  .refine(
    (r) => r.identificationType === BUSINESS_IDENTIFICATION_TYPE || r.firstLastName !== undefined,
    { path: ['firstLastName'], message: `${REQUIRED_MESSAGE} para personas naturales` },
  );

export type ThirdPartyRow = z.output<typeof thirdPartySchema>;
