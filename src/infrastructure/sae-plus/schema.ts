import { z } from 'zod';
import {
  BillingPeriod,
  SAE_PLUS_DOCUMENT_TYPES,
  SAE_PLUS_IDENTIFICATION_TYPES,
  SAE_PLUS_PERSON_TYPES,
} from '../../domain/sae-plus/index.js';
import { cell, cleanCell, enumOf, num, numericCell, str } from '../excel/index.js';
import { parseDayMonthYear } from '../../shared/dates.js';
import { toBillingRecord } from './toBillingRecord.js';

const text = () => cleanCell(str());
const optionalText = () => cleanCell(str().optional());
const integer = () => numericCell(num().int());
const amount = () => numericCell(num());
const optionalAmount = () => numericCell(num().optional());

const date = () =>
  cell(
    z.union([
      z.date(),
      str()
        .transform(parseDayMonthYear)
        .pipe(z.date({ error: 'Fecha inválida, se espera dd/mm/aaaa' })),
    ]),
  );

const period = () =>
  cell(
    str()
      .transform((v) => BillingPeriod.parse(v))
      .pipe(z.instanceof(BillingPeriod, { error: 'Periodo inválido, se espera mm/aaaa' })),
  );

/** Valida una fila cruda del reporte (campos planos, uno por columna). */
export const saePlusBillingRowSchema = z.object({
  consecutive: integer(),
  subscriberNumber: integer(),
  identification: cell(str().regex(/^[A-Za-z0-9]+$/, 'Solo letras y números, sin espacios')),
  identificationType: cell(enumOf(SAE_PLUS_IDENTIFICATION_TYPES)),
  fullName: text(),
  firstNames: text(),
  lastNames: optionalText(),
  prefix: text(),
  issueDate: date(),
  dianStatus: text(),
  documentType: cell(enumOf(SAE_PLUS_DOCUMENT_TYPES)),
  period: period(),
  baseAmount: amount(),
  vatAmount: amount(),
  totalAmount: amount(),
  generalServiceType: text(),
  phone: cell(str().regex(/^\d+$/, 'Solo dígitos')),
  serviceType: text(),
  address: text(),
  streamingAppVat: optionalAmount(),
  municipality: text(),
  streamingAppBase: optionalAmount(),
  neighborhood: text(),
  zone: text(),
  subscriptionDetail: text(),
  billedItem: text(),
  email: optionalText(),
  personType: cell(enumOf(SAE_PLUS_PERSON_TYPES)),
  affinityGroup: text(),
  socialStratum: text(),
  internetBase: optionalAmount(),
  internetVat: optionalAmount(),
  tvBase: optionalAmount(),
  tvVat: optionalAmount(),
});

export type SaePlusBillingRow = z.output<typeof saePlusBillingRowSchema>;

/** Valida la fila y la convierte en la estructura de clases. */
export const saePlusBillingRecordSchema = saePlusBillingRowSchema.transform(toBillingRecord);
