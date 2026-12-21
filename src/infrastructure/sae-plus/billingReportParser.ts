import type { BillingReportSource } from '../../application/ports/index.js';
import { ExcelSheetSource, TabularSheetParser, type WorkbookReader } from '../excel/index.js';
import { SAE_PLUS_BILLING_COLUMNS, SAE_PLUS_HEADER_ROW } from './layout.js';
import { saePlusBillingRecordSchema } from './schema.js';

/** Parser del reporte de facturación de SAE Plus -> SaePlusBillingRecord[]. */
export const createSaePlusBillingReportParser = (): TabularSheetParser<
  typeof saePlusBillingRecordSchema
> =>
  new TabularSheetParser({
    schema: saePlusBillingRecordSchema,
    columns: SAE_PLUS_BILLING_COLUMNS,
    headerRow: SAE_PLUS_HEADER_ROW,
  });

/** Adaptador del puerto `BillingReportSource`: lee la primera hoja del reporte en Excel. */
export const createSaePlusBillingReportSource = (reader: WorkbookReader): BillingReportSource =>
  new ExcelSheetSource(reader, createSaePlusBillingReportParser());
