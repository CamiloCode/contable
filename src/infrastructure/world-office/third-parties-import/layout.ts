import type { ThirdPartyImportField } from '../../../domain/world-office/index.js';
import type { ColumnDefinition, SheetLayout } from '../../excel/index.js';

const MAIN = 'Ficha Principal';
const ADDRESS = 'Ficha Dirección';

/**
 * Columnas de la plantilla "Importación Terceros" de World Office, en su orden exacto (A..AD).
 * Fila 1: grupos ("Ficha Principal" A1:V1, "Ficha Dirección" W1:AD1); fila 2: encabezados.
 * World Office rechaza el archivo si falta la fila de grupos.
 */
export const THIRD_PARTY_COLUMNS = [
  { key: 'identificationType', header: 'Tipo Identificación *', group: MAIN },
  { key: 'identification', header: 'Identificación *', group: MAIN },
  { key: 'identificationCity', header: 'Ciudad Identificación*', group: MAIN },
  { key: 'firstNameOrBusinessName', header: 'Primer Nombre ó Razon Social*', group: MAIN },
  { key: 'middleName', header: 'Segundo Nombre', group: MAIN },
  { key: 'firstLastName', header: 'Primer Apellido *', group: MAIN },
  { key: 'secondLastName', header: 'Segundo Apellido', group: MAIN },
  // La plantilla oficial usa un espacio no separable (U+00A0) antes del asterisco.
  { key: 'thirdPartyType', header: 'Tipo Tercero\u00A0*', group: MAIN },
  { key: 'code', header: 'Código', group: MAIN },
  { key: 'active', header: 'Activo', group: MAIN },
  { key: 'economicActivity', header: 'Actividad Económica', group: MAIN },
  { key: 'contributorType', header: 'Tipo Contribuyente *', group: MAIN },
  { key: 'taxAdminClassification', header: 'Clasi. Administrador Impuesto *', group: MAIN },
  { key: 'taxException', header: 'Excepción Impuesto', group: MAIN },
  { key: 'reteicaPurchaseRate', header: 'Tarifa Reteica Compras', group: MAIN },
  { key: 'appliesReteicaSales', header: 'Aplica Reteica Ventas', group: MAIN },
  { key: 'handlesCreditLimit', header: 'Maneja Cupo Crédito', group: MAIN },
  { key: 'seller', header: 'Vendedor', group: MAIN },
  { key: 'priceList', header: 'Lista Precios', group: MAIN },
  { key: 'paymentMethod', header: 'Forma Pago', group: MAIN },
  { key: 'termDays', header: 'Plazo Días', group: MAIN },
  { key: 'discountPercentage', header: 'Porcentaje Descuento', group: MAIN },
  { key: 'addressType', header: 'Tipo Dirección *', group: ADDRESS },
  { key: 'addressName', header: 'Nombre Dirección *', group: ADDRESS },
  { key: 'address', header: 'Dirección *', group: ADDRESS },
  { key: 'phones', header: 'Teléfonos *', group: ADDRESS },
  { key: 'emails', header: 'Email *', group: ADDRESS },
  { key: 'addressCity', header: 'Ciudad Dirección *', group: ADDRESS },
  { key: 'zone', header: 'Zona', group: ADDRESS },
  { key: 'neighborhood', header: 'Barrio', group: ADDRESS },
] as const satisfies readonly (ColumnDefinition & { readonly key: ThirdPartyImportField })[];

type ThirdPartyColumnKey = (typeof THIRD_PARTY_COLUMNS)[number]['key'];
type AssertNever<T extends never> = T;
/** No compila si algún campo de `ThirdPartyImport` no tiene columna en la plantilla. */
export type UnmappedThirdPartyFields = AssertNever<
  Exclude<ThirdPartyImportField, ThirdPartyColumnKey>
>;

export const THIRD_PARTIES_LAYOUT: SheetLayout = {
  sheetName: 'Importación Terceros',
  groupRow: 1,
  headerRow: 2,
  columns: THIRD_PARTY_COLUMNS,
};
