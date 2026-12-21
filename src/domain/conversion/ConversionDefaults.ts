/** Valores fijos que se asignan al convertir un cliente de SAE Plus en tercero de World Office. */
export interface ConversionDefaults {
  /** Correo para clientes sin correo (o con correo inválido); World Office lo exige. */
  readonly missingEmail: string;
  readonly thirdPartyType: string;
  readonly active: string;
  readonly paymentMethod: string;
  readonly taxAdminClassification: string;
  readonly addressName: string;
  readonly naturalPerson: PersonTypeDefaults;
  readonly legalEntity: PersonTypeDefaults;
}

/** Valores que dependen de si el cliente es persona natural o jurídica. */
export interface PersonTypeDefaults {
  readonly contributorType: string;
  readonly addressType: string;
}
