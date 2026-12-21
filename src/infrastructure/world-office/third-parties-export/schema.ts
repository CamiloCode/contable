import { z } from 'zod';
import { WorldOfficeAddress, WorldOfficeThirdParty } from '../../../domain/world-office/index.js';
import { cell, cleanCell, enumOf, num, numericCell, str } from '../../excel/index.js';

/** La exportación es la fuente de verdad de World Office: se valida solo lo necesario. */

const THIRD_PARTY_TYPE_SEPARATOR = ';';

const text = () => cleanCell(str());
const optionalText = () => cleanCell(str().optional());
const optionalNumber = () => numericCell(num().optional());
const optionalYesNo = () =>
  cell(
    enumOf(['Si', 'No'])
      .transform((v) => v === 'Si')
      .optional(),
  );

export const worldOfficeExportRowSchema = z.object({
  exportRowNumber: numericCell(num().int()),
  data1: optionalNumber(),
  data2: optionalText(),
  identificationType: text(),
  identification: cleanCell(str().regex(/^[A-Za-z0-9]+$/, 'Solo letras y números, sin espacios')),
  identificationCity: optionalText(),
  firstNameOrBusinessName: text(),
  middleName: optionalText(),
  firstLastName: optionalText(),
  secondLastName: optionalText(),
  thirdPartyTypes: optionalText().transform((v) =>
    v === undefined ? [] : v.split(THIRD_PARTY_TYPE_SEPARATOR).map((t) => t.trim()),
  ),
  code: optionalText(),
  active: optionalYesNo(),
  economicActivity: optionalText(),
  contributorType: optionalText(),
  taxAdminClassification: optionalText(),
  taxException: optionalText(),
  reteicaPurchaseRate: optionalNumber(),
  appliesReteicaSales: optionalYesNo(),
  handlesCreditLimit: optionalYesNo(),
  seller: optionalText(),
  priceList: optionalText(),
  paymentMethod: optionalText(),
  termDays: optionalNumber(),
  discountPercentage: optionalNumber(),
  addressType: optionalText(),
  addressName: optionalText(),
  address: optionalText(),
  phones: optionalText(),
  email: optionalText(),
  addressCity: optionalText(),
  zone: optionalText(),
  neighborhood: optionalText(),
  registration: optionalText(),
  registrationDate: cell(z.union([z.date(), str()]).optional()),
  createdAt: cell(z.date().optional()),
});

export type WorldOfficeExportRow = z.output<typeof worldOfficeExportRowSchema>;

/** Valida la fila y la convierte en la estructura de clases. */
export const worldOfficeThirdPartySchema = worldOfficeExportRowSchema.transform(
  ({
    addressType,
    addressName,
    address,
    phones,
    email,
    addressCity,
    zone,
    neighborhood,
    ...rest
  }) =>
    new WorldOfficeThirdParty({
      ...rest,
      address: new WorldOfficeAddress({
        type: addressType,
        name: addressName,
        street: address,
        phones,
        email,
        city: addressCity,
        zone,
        neighborhood,
      }),
    }),
);
