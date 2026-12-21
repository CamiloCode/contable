import type { ColumnDefinition } from '../excel/index.js';

/** Fila de encabezados del reporte "SaePlus v6" (la columna A viene vacía). */
export const SAE_PLUS_HEADER_ROW = 1;

/** Columnas del reporte de facturación de SAE Plus, en el orden en que vienen (B..AI). */
export const SAE_PLUS_BILLING_COLUMNS = [
  { key: 'consecutive', header: 'Consecutivo' },
  { key: 'subscriberNumber', header: 'Nro Abonado' },
  { key: 'identification', header: 'Identificación' },
  { key: 'identificationType', header: 'Inicial' },
  { key: 'fullName', header: 'Cliente' },
  { key: 'firstNames', header: 'Nombre' },
  { key: 'lastNames', header: 'Apellido' },
  { key: 'prefix', header: 'Prefijo' },
  { key: 'issueDate', header: 'Fecha Emisión' },
  { key: 'dianStatus', header: 'Estado DIAN' },
  { key: 'documentType', header: 'Tipo Documento' },
  { key: 'period', header: 'Periodo' },
  { key: 'baseAmount', header: 'Monto Base' },
  { key: 'vatAmount', header: 'Monto IVA' },
  { key: 'totalAmount', header: 'Monto Total' },
  { key: 'generalServiceType', header: 'Tipo Servicio General' },
  { key: 'phone', header: 'Teléfono' },
  { key: 'serviceType', header: 'Tipo Servicio' },
  { key: 'address', header: 'Dirección' },
  { key: 'streamingAppVat', header: 'IVA App Streaming' },
  { key: 'municipality', header: 'Municipio' },
  { key: 'streamingAppBase', header: 'Base App Streaming' },
  { key: 'neighborhood', header: 'Barrio' },
  { key: 'zone', header: 'Zona' },
  { key: 'subscriptionDetail', header: 'Detalle Suscripción' },
  { key: 'billedItem', header: 'Item Facturado' },
  { key: 'email', header: 'Correo Electrónico' },
  { key: 'personType', header: 'Tipo Persona' },
  { key: 'affinityGroup', header: 'Grupo Afinidad' },
  { key: 'socialStratum', header: 'Estrato Social' },
  { key: 'internetBase', header: 'Base Internet' },
  { key: 'internetVat', header: 'IVA Internet' },
  { key: 'tvBase', header: 'Base TV' },
  { key: 'tvVat', header: 'IVA TV' },
] as const satisfies readonly ColumnDefinition[];
