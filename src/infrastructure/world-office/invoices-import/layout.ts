import type {
  InvoiceHeaderField,
  InvoiceMovementField,
  InvoicePaymentField,
} from '../../../domain/world-office/index.js';
import type { ColumnDefinition, SheetLayout } from '../../excel/index.js';

/**
 * Columnas de la hoja "Encabezados" de la plantilla de importación de documentos de
 * World Office, en su orden exacto (A..P). Fila 1: encabezados; los datos desde la fila 2.
 */
export const INVOICE_HEADER_COLUMNS = [
  { key: 'company', header: 'Empresa *' },
  { key: 'prefix', header: 'Prefijo' },
  { key: 'documentNumber', header: 'Número de Documento *' },
  { key: 'date', header: 'Fecha *' },
  { key: 'seller', header: 'Vendedor *' },
  { key: 'customer', header: 'Cliente *' },
  { key: 'concept', header: 'Concepto *' },
  { key: 'paymentMethod', header: 'Forma de Pago *' },
  { key: 'dueDate', header: 'Fecha de Vencimiento *' },
  { key: 'deliveryDate', header: 'Fecha de Entrega' },
  { key: 'verified', header: 'Verificado' },
  { key: 'voided', header: 'Anulado' },
  { key: 'branchAddress', header: 'Dirección Sucursal' },
  { key: 'classification', header: 'Clasificación' },
  { key: 'contact', header: 'Contacto' },
  { key: 'export', header: 'Exportación' },
] as const satisfies readonly (ColumnDefinition & { readonly key: InvoiceHeaderField })[];

type InvoiceHeaderColumnKey = (typeof INVOICE_HEADER_COLUMNS)[number]['key'];
type AssertNever<T extends never> = T;
/** No compila si algún campo de `InvoiceHeaderImport` no tiene columna en la plantilla. */
export type UnmappedInvoiceHeaderFields = AssertNever<
  Exclude<InvoiceHeaderField, InvoiceHeaderColumnKey>
>;

export const INVOICE_HEADERS_LAYOUT: SheetLayout = {
  sheetName: 'Encabezados',
  headerRow: 1,
  columns: INVOICE_HEADER_COLUMNS,
};

/**
 * Columnas de la hoja "Movimientos de Inventarios" de la misma plantilla, en su orden exacto
 * (A..V). Fila 1: encabezados; los datos desde la fila 2.
 */
export const INVOICE_MOVEMENT_COLUMNS = [
  { key: 'company', header: 'Empresa *' },
  { key: 'prefix', header: 'Prefijo' },
  { key: 'documentNumber', header: 'Número de Documento *' },
  { key: 'product', header: 'Producto *' },
  { key: 'warehouse', header: 'Bodega *' },
  { key: 'unitOfMeasure', header: 'Unidad de Medida *' },
  { key: 'quantity', header: 'Cantidad *' },
  { key: 'vatRate', header: 'IVA *' },
  { key: 'unitValue', header: 'Valor Unitario *' },
  { key: 'discount', header: 'Descuento *' },
  { key: 'note', header: 'Nota' },
  { key: 'costCenter', header: 'Centro costos' },
  { key: 'deferralMonths', header: 'Meses a Diferir' },
  { key: 'consumptionTaxAdValorem', header: 'ImpoConsumo-Advalorem' },
  { key: 'consumptionTaxBags', header: 'ImpoConsumo-Bolsas' },
  { key: 'consumptionTaxDistrict', header: 'ImpoConsumo-Distrital' },
  { key: 'consumptionTaxNational', header: 'ImpoConsumo-Nacional' },
  { key: 'fuelTax', header: 'Impuesto Nacional a la Gasolina y ACPM' },
  { key: 'consumptionTaxAdValoremRate', header: 'ImpoConsumo-Advalorem- Porcentaje' },
  { key: 'healthyTaxUltraProcessedFood', header: 'ImpSaludable Alimentos Ultraprocesados' },
  { key: 'healthyTaxSugaryDrinks', header: 'ImpSaludable Bebidas Azucaradas' },
  { key: 'detailThirdParty', header: 'Tercero del Detalle' },
] as const satisfies readonly (ColumnDefinition & { readonly key: InvoiceMovementField })[];

type InvoiceMovementColumnKey = (typeof INVOICE_MOVEMENT_COLUMNS)[number]['key'];
/** No compila si algún campo de `InvoiceMovementImport` no tiene columna en la plantilla. */
export type UnmappedInvoiceMovementFields = AssertNever<
  Exclude<InvoiceMovementField, InvoiceMovementColumnKey>
>;

export const INVOICE_MOVEMENTS_LAYOUT: SheetLayout = {
  sheetName: 'Movimientos de Inventarios',
  headerRow: 1,
  columns: INVOICE_MOVEMENT_COLUMNS,
};

/**
 * Columnas de la hoja "Detalles del Pago" de la misma plantilla, en su orden exacto (A..I).
 * Los encabezados " Valor *" y "Número Transacción " llevan espacios en la plantilla oficial.
 */
export const INVOICE_PAYMENT_COLUMNS = [
  { key: 'company', header: 'Empresa *' },
  { key: 'prefix', header: 'Prefijo' },
  { key: 'documentNumber', header: 'Número de Documento *' },
  { key: 'paymentMethod', header: 'Forma de Pago *' },
  { key: 'value', header: ' Valor *' },
  { key: 'bankOrEntity', header: 'Banco / Entidad' },
  { key: 'transactionNumber', header: 'Número Transacción ' },
  { key: 'franchise', header: 'Franquicia' },
  { key: 'date', header: 'Fecha' },
] as const satisfies readonly (ColumnDefinition & { readonly key: InvoicePaymentField })[];

type InvoicePaymentColumnKey = (typeof INVOICE_PAYMENT_COLUMNS)[number]['key'];
/** No compila si algún campo de `InvoicePaymentImport` no tiene columna en la plantilla. */
export type UnmappedInvoicePaymentFields = AssertNever<
  Exclude<InvoicePaymentField, InvoicePaymentColumnKey>
>;

export const INVOICE_PAYMENTS_LAYOUT: SheetLayout = {
  sheetName: 'Detalles del Pago',
  headerRow: 1,
  columns: INVOICE_PAYMENT_COLUMNS,
};
