/**
 * Encabezado de una factura a cargar en World Office (una fila de la hoja "Encabezados" de la
 * plantilla de importación de documentos). Los campos opcionales que no se informan quedan
 * vacíos en el archivo.
 */
export interface InvoiceHeaderImport {
  /** Nombre de la empresa tal cual está creada en World Office. */
  readonly company: string;
  readonly prefix: string;
  readonly documentNumber: number;
  readonly date: Date;
  /** Identificación del vendedor (quien hace el documento). */
  readonly seller: string;
  /** Identificación del cliente tal cual está en World Office (NIT sin DV). */
  readonly customer: string;
  readonly concept: string;
  readonly paymentMethod: string;
  readonly dueDate: Date;
  readonly deliveryDate?: Date | undefined;
  /** "SI" / "NO". */
  readonly verified?: string | undefined;
  /** "SI" / "NO". */
  readonly voided?: string | undefined;
  readonly branchAddress?: string | undefined;
  readonly classification?: string | undefined;
  readonly contact?: string | undefined;
  /** "SI" / "NO". */
  readonly export?: string | undefined;
}

export type InvoiceHeaderField = keyof InvoiceHeaderImport;

/**
 * Un producto facturado (una fila de la hoja "Movimientos de Inventarios"). Se une a su
 * encabezado por empresa, prefijo y número de documento. Los campos opcionales que no se
 * informan quedan vacíos en el archivo.
 */
export interface InvoiceMovementImport {
  readonly company: string;
  readonly prefix: string;
  readonly documentNumber: number;
  /** Código del producto tal cual está creado en World Office (texto: "01" conserva el cero). */
  readonly product: string;
  readonly warehouse: string;
  readonly unitOfMeasure: string;
  readonly quantity: number;
  /** Porcentaje de IVA (19 = 19 %). */
  readonly vatRate: number;
  /** Valor unitario sin IVA. */
  readonly unitValue: number;
  readonly discount: number;
  readonly note?: string | undefined;
  readonly costCenter?: string | undefined;
  readonly deferralMonths?: number | undefined;
  readonly consumptionTaxAdValorem?: number | undefined;
  readonly consumptionTaxBags?: number | undefined;
  readonly consumptionTaxDistrict?: number | undefined;
  readonly consumptionTaxNational?: number | undefined;
  readonly fuelTax?: number | undefined;
  readonly consumptionTaxAdValoremRate?: number | undefined;
  readonly healthyTaxUltraProcessedFood?: number | undefined;
  readonly healthyTaxSugaryDrinks?: number | undefined;
  /** Identificación del tercero del detalle, si es distinto al cliente. */
  readonly detailThirdParty?: string | undefined;
}

export type InvoiceMovementField = keyof InvoiceMovementImport;

/**
 * Un pago de la factura (una fila de la hoja "Detalles del Pago"). Se une a su encabezado por
 * empresa, prefijo y número de documento. Los campos opcionales que no se informan quedan vacíos.
 */
export interface InvoicePaymentImport {
  readonly company: string;
  readonly prefix: string;
  readonly documentNumber: number;
  /** Medio de pago tal cual está creado en World Office (p. ej. "Efectivo"). */
  readonly paymentMethod: string;
  /** Valor pagado, IVA incluido. */
  readonly value: number;
  readonly bankOrEntity?: string | undefined;
  readonly transactionNumber?: string | undefined;
  readonly franchise?: string | undefined;
  readonly date?: Date | undefined;
}

export type InvoicePaymentField = keyof InvoicePaymentImport;

/**
 * Factura a cargar en World Office: su encabezado, sus productos (movimientos de inventario) y
 * sus pagos, cada uno en su pestaña de la plantilla.
 */
export interface InvoiceImport {
  readonly header: InvoiceHeaderImport;
  readonly movements: readonly InvoiceMovementImport[];
  readonly payments: readonly InvoicePaymentImport[];
}
