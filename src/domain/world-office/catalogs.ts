/** Valores permitidos por World Office (hoja "LISTAS" y comentarios de la plantilla). */

export const IDENTIFICATION_TYPES = [
  'Cédula de ciudadanía',
  'Cédula de Extranjería',
  'Documento de Identificación Extranjero',
  'NIT',
  'Pasaporte',
  'Permiso Especial de Permanencia',
  'Registro Civil',
  'Sin ID del exterior o para uso definido por DIAN',
  'Tarjeta de Extranjería',
  'Tarjeta de Identidad',
] as const;

export const THIRD_PARTY_TYPES = [
  'Transportador',
  'Trabajador Independiente',
  'Aseguradora',
  'Vendedor',
  'Fondo',
  'Socio',
  'Proveedor',
  'Empleado',
  'Cliente',
  'Banco',
  'Administrador Impuestos Nacionales',
  'Administrador Impuestos Distritales',
] as const;

export const CONTRIBUTOR_TYPES = [
  'Persona Natural Responsable del IVA',
  'Persona Natural No Responsable del IVA',
  'Persona Jurídica',
  'Grande Contribuyente No Autorretenedor',
  'Grande Contribuyente Autorretenedor',
  'Persona Jurídica Autorretenedor',
  'Persona Natural Autorretenedor',
  'Tercero del Exterior',
  'Proveedor Sociedades de Comercio Internacional',
  'Régimen Simple de Tributación Persona Jurídica',
  'Régimen Simple de Tributación Persona Natural',
  'Entidades Sin Animo De Lucro',
  'Persona Natural Regimen Común Agente Retenedor',
  'Persona Natural o Jurídica Ley 1429',
  'Instituciones del Estado Publicos y Otros',
] as const;

export const TAX_ADMIN_CLASSIFICATIONS = [
  'Exportador',
  'Importador',
  'Importador Zona Franca',
  'Normal',
  'Sociedad de Comercialización Internacional',
  'Tercero en Zona Franca',
  'Zonas Exentas',
  'Zonas y Terceros Excluidos',
] as const;

export const ADDRESS_TYPES = ['Bodega', 'Casa', 'Empresa/Oficina', 'Sucursal'] as const;

export const YES_NO = ['Si', 'No'] as const;

export const TAX_EXCEPTIONS = [
  'Contribuyente Exento',
  'Zona Afectada Terremoto',
  'Zona Franca',
] as const;

/** Tipo de identificación de personas jurídicas: no requiere apellido. */
export const BUSINESS_IDENTIFICATION_TYPE = 'NIT';

export type WorldOfficeIdentificationType = (typeof IDENTIFICATION_TYPES)[number];
