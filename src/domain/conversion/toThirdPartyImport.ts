import { streetWithoutCommas } from './address.js';
import type { SaePlusCustomer } from '../sae-plus/index.js';
import { isWorldOfficeEmail, type ThirdPartyImport } from '../world-office/index.js';
import { toWorldOfficeCity } from './city.js';
import type { ConversionDefaults } from './ConversionDefaults.js';
import type { NewCustomer } from './findNewCustomers.js';
import { latestRecord } from './latestRecord.js';
import { splitFirstWord } from './names.js';

/**
 * Convierte un cliente nuevo de SAE Plus en un tercero para importar en World Office.
 * Toma los datos de contacto de su factura más reciente.
 * Lanza `UnknownCityError` si el municipio no está en el catálogo de World Office.
 */
export const toThirdPartyImport = (
  { identification, records }: NewCustomer,
  defaults: ConversionDefaults,
): ThirdPartyImport => {
  const { customer, subscription } = latestRecord(records);
  const city = toWorldOfficeCity(subscription.address.municipality);
  const personDefaults = customer.isLegalEntity() ? defaults.legalEntity : defaults.naturalPerson;

  return {
    identificationType: identification.type,
    identification: identification.number,
    identificationCity: city,
    ...(customer.isLegalEntity()
      ? { firstNameOrBusinessName: customer.fullName }
      : personNames(customer)),
    thirdPartyType: defaults.thirdPartyType,
    active: defaults.active,
    contributorType: personDefaults.contributorType,
    taxAdminClassification: defaults.taxAdminClassification,
    paymentMethod: defaults.paymentMethod,
    addressType: personDefaults.addressType,
    addressName: defaults.addressName,
    address: streetWithoutCommas(subscription.address.street),
    phones: customer.phone,
    emails: toEmail(customer.email, defaults.missingEmail),
    addressCity: city,
  };
};

/** Regla: la primera palabra es el primer nombre/apellido y el resto el segundo. */
const personNames = ({
  firstNames,
  lastNames,
}: Pick<SaePlusCustomer, 'firstNames' | 'lastNames'>) => {
  const [firstName = '', middleName] = splitFirstWord(firstNames);
  const [firstLastName, secondLastName] = splitFirstWord(lastNames);
  return { firstNameOrBusinessName: firstName, middleName, firstLastName, secondLastName };
};

/** Correo en minúsculas; si falta o no cumple el formato de World Office, el correo por defecto. */
const toEmail = (email: string | undefined, missingEmail: string): string => {
  const normalized = email?.toLowerCase();
  return normalized !== undefined && isWorldOfficeEmail(normalized) ? normalized : missingEmail;
};
