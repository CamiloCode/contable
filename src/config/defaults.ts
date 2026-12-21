import type { ConversionDefaults, InvoiceDefaults } from '../domain/conversion/index.js';

/**
 * Valores por defecto de la conversión SAE Plus -> World Office.
 * Edita este archivo para cambiarlos.
 */
export const DEFAULTS = {
  /** Correo para clientes sin correo (o con correo inválido) en SAE Plus; World Office lo exige. */
  missingEmail: 'correo@hotmail.com',
  /** Solo cliente: los terceros se cargan para facturación electrónica. */
  thirdPartyType: 'Cliente',
  active: 'Si',
  /** Para todos los tipos de identificación. */
  paymentMethod: 'Contado',
  taxAdminClassification: 'Normal',
  addressName: 'Principal',
  naturalPerson: {
    contributorType: 'Persona Natural No Responsable del IVA',
    addressType: 'Casa',
  },
  legalEntity: {
    contributorType: 'Persona Jurídica',
    addressType: 'Empresa/Oficina',
  },
} as const satisfies ConversionDefaults;

/**
 * Valores fijos del encabezado de las facturas que se cargan en World Office.
 * Edita este archivo para cambiarlos.
 */
export const INVOICE_DEFAULTS = {
  /** Tal cual está creada en World Office (no viene en SAE Plus). */
  company: 'IMPORIENTE SOLUCIONES GLOBALES SAS',
  /** NIT de la empresa, sin DV (no viene en SAE Plus). */
  sellerId: '901306623',
  concept: 'Factura de Venta',
  paymentMethod: 'Contado',
  /** Medio de pago de "Detalles del Pago". */
  paymentDetailMethod: 'Efectivo',
  warehouse: 'Principal',
  unitOfMeasure: 'und',
  products: {
    tv: { code: '01', vatRate: 19, note: 'TV con IVA' },
    streaming: { code: '02', vatRate: 19, note: 'Streaming con IVA' },
    internetTaxed: { code: '03', vatRate: 19, note: 'Internet con IVA' },
    internetExempt: { code: '04', vatRate: 0, note: 'Internet sin IVA' },
  },
} as const satisfies InvoiceDefaults;
