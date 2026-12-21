import {
  SaePlusAddress,
  SaePlusAmounts,
  SaePlusBillingRecord,
  SaePlusCustomer,
  SaePlusDocument,
  SaePlusSubscription,
} from '../../domain/sae-plus/index.js';
import type { SaePlusBillingRow } from './schema.js';

/** Agrupa los campos planos de una fila validada en la estructura de clases. */
export const toBillingRecord = (row: SaePlusBillingRow): SaePlusBillingRecord =>
  new SaePlusBillingRecord({
    customer: new SaePlusCustomer({
      identificationType: row.identificationType,
      identification: row.identification,
      fullName: row.fullName,
      firstNames: row.firstNames,
      lastNames: row.lastNames,
      personType: row.personType,
      phone: row.phone,
      email: row.email,
      affinityGroup: row.affinityGroup,
    }),
    subscription: new SaePlusSubscription({
      subscriberNumber: row.subscriberNumber,
      generalServiceType: row.generalServiceType,
      serviceType: row.serviceType,
      detail: row.subscriptionDetail,
      billedItem: row.billedItem,
      address: new SaePlusAddress({
        street: row.address,
        neighborhood: row.neighborhood,
        zone: row.zone,
        municipality: row.municipality,
        socialStratum: row.socialStratum,
      }),
    }),
    document: new SaePlusDocument({
      consecutive: row.consecutive,
      prefix: row.prefix,
      type: row.documentType,
      issueDate: row.issueDate,
      dianStatus: row.dianStatus,
      period: row.period,
    }),
    amounts: new SaePlusAmounts({
      base: row.baseAmount,
      vat: row.vatAmount,
      total: row.totalAmount,
      internetBase: row.internetBase,
      internetVat: row.internetVat,
      tvBase: row.tvBase,
      tvVat: row.tvVat,
      streamingAppBase: row.streamingAppBase,
      streamingAppVat: row.streamingAppVat,
    }),
  });
