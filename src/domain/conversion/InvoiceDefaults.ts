/** Producto de World Office con el que se factura un servicio de SAE Plus. */
export interface InvoiceProduct {
  /** Código tal cual está creado en World Office. */
  readonly code: string;
  /** Porcentaje de IVA (19 = 19 %); el IVA de SAE Plus debe corresponder a la base. */
  readonly vatRate: number;
  /** Texto de la columna Nota del movimiento. */
  readonly note: string;
}

/** Valores fijos de las facturas que se cargan en World Office. */
export interface InvoiceDefaults {
  /** Empresa tal cual está creada en World Office. */
  readonly company: string;
  /** Identificación del vendedor (NIT de la empresa, sin DV). */
  readonly sellerId: string;
  readonly concept: string;
  /** Forma de pago del encabezado (p. ej. "Contado"). */
  readonly paymentMethod: string;
  /** Medio de pago de la hoja "Detalles del Pago" (p. ej. "Efectivo"). */
  readonly paymentDetailMethod: string;
  /** Bodega de los movimientos de inventario. */
  readonly warehouse: string;
  readonly unitOfMeasure: string;
  /** Producto por servicio facturado en SAE Plus. */
  readonly products: {
    /** Columnas "Base TV" / "IVA TV". */
    readonly tv: InvoiceProduct;
    /** Columnas "Base App Streaming" / "IVA App Streaming" (siempre con IVA). */
    readonly streaming: InvoiceProduct;
    /** Columnas "Base Internet" / "IVA Internet" cuando trae IVA. */
    readonly internetTaxed: InvoiceProduct;
    /** Columnas "Base Internet" / "IVA Internet" cuando no trae IVA. */
    readonly internetExempt: InvoiceProduct;
  };
}
