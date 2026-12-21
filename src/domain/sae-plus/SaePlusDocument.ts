import type { PropsOf } from '../../shared/types.js';
import type { SaePlusDocumentType } from './catalogs.js';
import type { BillingPeriod } from './BillingPeriod.js';

/** Documento electrónico (factura o nota crédito). */
export class SaePlusDocument {
  declare readonly consecutive: number;
  declare readonly prefix: string;
  declare readonly type: SaePlusDocumentType;
  declare readonly issueDate: Date;
  declare readonly dianStatus: string;
  declare readonly period: BillingPeriod;

  constructor(props: PropsOf<SaePlusDocument>) {
    Object.assign(this, props);
  }
}
