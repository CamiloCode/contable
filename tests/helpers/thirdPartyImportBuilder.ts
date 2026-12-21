import type { ThirdPartyImport } from '../../src/domain/world-office/index.js';

/** Tercero válido (persona natural) para importar; `overrides` cambia campos puntuales. */
export const aThirdPartyImport = (overrides: Partial<ThirdPartyImport> = {}): ThirdPartyImport => ({
  identificationType: 'Cédula de ciudadanía',
  identification: '1012345678',
  identificationCity: 'Villavicencio',
  firstNameOrBusinessName: 'ANA',
  firstLastName: 'PEREZ',
  thirdPartyType: 'Cliente',
  active: 'Si',
  contributorType: 'Persona Natural No Responsable del IVA',
  taxAdminClassification: 'Normal',
  paymentMethod: 'Contado',
  addressType: 'Casa',
  addressName: 'Principal',
  address: 'CR 10 20 30',
  phones: '3001234567',
  emails: 'ana.perez@example.com',
  addressCity: 'Villavicencio',
  ...overrides,
});
