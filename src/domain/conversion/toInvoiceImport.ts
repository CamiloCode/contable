import type { SaePlusAmounts, SaePlusBillingRecord } from '../sae-plus/index.js';
import type {
  InvoiceHeaderImport,
  InvoiceImport,
  InvoiceMovementImport,
} from '../world-office/index.js';
import { DocumentAmountsError, ServiceAmountsError } from './errors.js';
import { toWorldOfficeIdentification } from './identification.js';
import type { InvoiceDefaults, InvoiceProduct } from './InvoiceDefaults.js';

/**
 * Diferencia máxima aceptada por redondeo de SAE Plus: 2 centavos. SAE Plus reparte un total en
 * pesos cerrados entre base e IVA (159663.87 + 30336.13 = 190000) y redondea cada servicio por
 * separado, así que al sumar hasta tres servicios los centavos se acumulan.
 */
export const AMOUNT_TOLERANCE = 0.02;

const cents = (amount: number | undefined): number => Math.round((amount ?? 0) * 100);

/** `a` y `b` difieren como máximo en `AMOUNT_TOLERANCE` (comparado en centavos enteros). */
const withinTolerance = (a: number, b: number): boolean =>
  Math.abs(cents(a) - cents(b)) <= cents(AMOUNT_TOLERANCE);

const hasValue = (amount: number | undefined): amount is number =>
  amount !== undefined && amount !== 0;

const money = (amount: number): string => amount.toFixed(2);

/** IVA de una base a una tarifa, redondeado al centavo. */
export const vatOf = (base: number, vatRate: number): number => Math.round(base * vatRate) / 100;

/**
 * Movimiento de un servicio de SAE Plus (columnas base / IVA), o nada si el servicio no se
 * facturó (ambas vacías o en cero). La base es el valor unitario sin IVA; cantidad 1, sin
 * descuento. Lanza `ServiceAmountsError` si el IVA no corresponde a la tarifa del producto.
 */
const serviceMovement = (
  service: string,
  amounts: { readonly base: number | undefined; readonly vat: number | undefined },
  product: InvoiceProduct,
  header: InvoiceHeaderImport,
  defaults: InvoiceDefaults,
): InvoiceMovementImport | undefined => {
  const { base, vat } = amounts;
  if (!hasValue(base) && !hasValue(vat)) return undefined;
  if (!hasValue(base)) {
    throw new ServiceAmountsError(service, `trae IVA ${money(vat ?? 0)} sin base`);
  }
  if (base < 0) throw new ServiceAmountsError(service, `la base ${money(base)} es negativa`);
  const expected = vatOf(base, product.vatRate);
  const actual = vat ?? 0;
  if (!withinTolerance(actual, expected)) {
    throw new ServiceAmountsError(
      service,
      `el IVA ${money(actual)} no corresponde al ${product.vatRate}% de la base ${money(base)} ` +
        `(debería ser ${money(expected)})`,
    );
  }
  return {
    company: header.company,
    prefix: header.prefix,
    documentNumber: header.documentNumber,
    product: product.code,
    warehouse: defaults.warehouse,
    unitOfMeasure: defaults.unitOfMeasure,
    quantity: 1,
    vatRate: product.vatRate,
    unitValue: base,
    discount: 0,
    note: product.note,
  };
};

/**
 * Verifica los totales del documento contra sus servicios (TV, streaming, internet):
 * - Monto Base = suma de las bases.
 * - Monto IVA = suma de los IVA.
 * - Monto Total = suma de las bases y los IVA.
 * Acepta hasta 2 centavos de diferencia (`AMOUNT_TOLERANCE`) por el redondeo de SAE Plus. Lanza
 * `DocumentAmountsError` con todas las diferencias encontradas.
 */
export const checkDocumentAmounts = (amounts: SaePlusAmounts): void => {
  const bases =
    cents(amounts.tvBase) + cents(amounts.streamingAppBase) + cents(amounts.internetBase);
  const vats = cents(amounts.tvVat) + cents(amounts.streamingAppVat) + cents(amounts.internetVat);
  const checks = [
    ['Monto Base', amounts.base, bases, 'la suma de las bases de TV, streaming e internet'],
    ['Monto IVA', amounts.vat, vats, 'la suma de los IVA de TV, streaming e internet'],
    [
      'Monto Total',
      amounts.total,
      bases + vats,
      'la suma de bases e IVA de TV, streaming e internet',
    ],
  ] as const;
  const problems = checks
    .filter(([, actual, expected]) => !withinTolerance(actual, expected / 100))
    .map(
      ([column, actual, expected, what]) =>
        `${column} ${money(actual)} no es ${what} (${money(expected / 100)})`,
    );
  if (problems.length > 0) throw new DocumentAmountsError(problems);
};

/**
 * Convierte una factura de SAE Plus en la factura a cargar en World Office.
 * Encabezado:
 * - Prefijo, número (consecutivo) y fecha (emisión) salen del documento de SAE Plus.
 * - Fecha de vencimiento = fecha de emisión (pago de contado).
 * - Cliente: identificación como quedó en World Office (NIT sin DV).
 * Movimientos, uno por servicio facturado (empresa, prefijo y número iguales al encabezado),
 * máximo tres, con valor unitario = base sin IVA:
 * - TV ("Base TV" / "IVA TV"): producto de TV, IVA 19 %.
 * - Streaming ("Base App Streaming" / "IVA App Streaming"): producto de streaming, IVA 19 %.
 * - Internet ("Base Internet" / "IVA Internet"): con IVA -> internet gravado (19 %);
 *   sin IVA (vacío o 0) -> internet no gravado (IVA 0).
 * Un servicio con base e IVA vacíos o en cero no se facturó y no lleva movimiento.
 * Detalles del pago: un pago por factura, de contado, por el Monto Total (ya verificado contra
 * la suma de los servicios).
 * Lanza `InvalidNitError` si el NIT trae un dígito de verificación inválido,
 * `ServiceAmountsError` si el IVA de un servicio no corresponde a su base y
 * `DocumentAmountsError` si Monto Base / IVA / Total no son la suma de los servicios.
 */
export const toInvoiceImport = (
  record: SaePlusBillingRecord,
  defaults: InvoiceDefaults,
): InvoiceImport => {
  const { customer, document, amounts } = record;
  const header: InvoiceHeaderImport = {
    company: defaults.company,
    prefix: document.prefix,
    documentNumber: document.consecutive,
    date: document.issueDate,
    seller: defaults.sellerId,
    customer: toWorldOfficeIdentification(customer.identificationType, customer.identification)
      .number,
    concept: defaults.concept,
    paymentMethod: defaults.paymentMethod,
    dueDate: document.issueDate,
  };
  const { products } = defaults;
  const movements = [
    serviceMovement(
      'TV (Base TV / IVA TV)',
      { base: amounts.tvBase, vat: amounts.tvVat },
      products.tv,
      header,
      defaults,
    ),
    serviceMovement(
      'Streaming (Base App Streaming / IVA App Streaming)',
      { base: amounts.streamingAppBase, vat: amounts.streamingAppVat },
      products.streaming,
      header,
      defaults,
    ),
    serviceMovement(
      'Internet (Base Internet / IVA Internet)',
      { base: amounts.internetBase, vat: amounts.internetVat },
      hasValue(amounts.internetVat) ? products.internetTaxed : products.internetExempt,
      header,
      defaults,
    ),
  ].filter((m) => m !== undefined);
  checkDocumentAmounts(amounts);
  const payment = {
    company: header.company,
    prefix: header.prefix,
    documentNumber: header.documentNumber,
    paymentMethod: defaults.paymentDetailMethod,
    value: amounts.total,
  };
  return { header, movements, payments: [payment] };
};
