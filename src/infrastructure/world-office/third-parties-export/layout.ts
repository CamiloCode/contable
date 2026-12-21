import type { ColumnDefinition } from '../../excel/index.js';

/** Hoja y fila de encabezados de la exportación "Empresas y personas" de World Office. */
export const THIRD_PARTIES_EXPORT_SHEET = 'Empresas y personas';
export const THIRD_PARTIES_EXPORT_HEADER_ROW = 1;

/**
 * Columnas de la exportación (A..AJ). En el archivo los encabezados traen espacios
 * al final ("Identificación  "); el parser los compara normalizados.
 */
export const THIRD_PARTIES_EXPORT_COLUMNS = [
  { key: 'exportRowNumber', header: 'No Fila' },
  { key: 'data1', header: 'data#1' },
  { key: 'data2', header: 'data#2' },
  { key: 'identificationType', header: 'Tipo Identificación' },
  { key: 'identification', header: 'Identificación' },
  { key: 'identificationCity', header: 'Ciudad Identificación' },
  { key: 'firstNameOrBusinessName', header: 'Primer Nombre ó Razon Social' },
  { key: 'middleName', header: 'Segundo Nombre' },
  { key: 'firstLastName', header: 'Primer Apellido' },
  { key: 'secondLastName', header: 'Segundo Apellido' },
  { key: 'thirdPartyTypes', header: 'Tipo Tercero' },
  { key: 'code', header: 'Código' },
  { key: 'active', header: 'Activo' },
  { key: 'economicActivity', header: 'Actividad Económica' },
  { key: 'contributorType', header: 'Tipo Contribuyente' },
  { key: 'taxAdminClassification', header: 'Clasi. Administrador Impuesto' },
  { key: 'taxException', header: 'Excepción Impuesto' },
  { key: 'reteicaPurchaseRate', header: 'Tarifa Reteica Compras' },
  { key: 'appliesReteicaSales', header: 'Aplica Reteica Ventas' },
  { key: 'handlesCreditLimit', header: 'Maneja Cupo Crédito' },
  { key: 'seller', header: 'Vendedor' },
  { key: 'priceList', header: 'Lista Precios' },
  { key: 'paymentMethod', header: 'Forma Pago' },
  { key: 'termDays', header: 'Plazo Días' },
  { key: 'discountPercentage', header: 'Porcentaje Descuento' },
  { key: 'addressType', header: 'Tipo Dirección' },
  { key: 'addressName', header: 'Nombre Dirección' },
  { key: 'address', header: 'Dirección' },
  { key: 'phones', header: 'Teléfonos' },
  { key: 'email', header: 'Email' },
  { key: 'addressCity', header: 'Ciudad Dirección' },
  { key: 'zone', header: 'Zona' },
  { key: 'neighborhood', header: 'Barrio' },
  { key: 'registration', header: 'Matricula' },
  { key: 'registrationDate', header: 'Fecha Matricula' },
  { key: 'createdAt', header: 'Fecha Creación' },
] as const satisfies readonly ColumnDefinition[];
