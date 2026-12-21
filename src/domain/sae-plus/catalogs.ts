/** Valores conocidos en el reporte de SAE Plus. Un valor nuevo se reporta como error para mapearlo. */

export const SAE_PLUS_IDENTIFICATION_TYPES = ['CC', 'CE', 'NIT', 'PPT'] as const;
export type SaePlusIdentificationType = (typeof SAE_PLUS_IDENTIFICATION_TYPES)[number];

export const SAE_PLUS_PERSON_TYPES = ['NATURAL', 'JURIDICO'] as const;
export type SaePlusPersonType = (typeof SAE_PLUS_PERSON_TYPES)[number];

export const SAE_PLUS_DOCUMENT_TYPES = ['FACTURA', 'NOTA CREDITO'] as const;
export type SaePlusDocumentType = (typeof SAE_PLUS_DOCUMENT_TYPES)[number];
