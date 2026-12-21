import type { PropsOf } from '../../shared/types.js';

/** Valores del documento; los desgloses por servicio vienen vacíos si no aplican. */
export class SaePlusAmounts {
  declare readonly base: number;
  declare readonly vat: number;
  declare readonly total: number;
  declare readonly internetBase: number | undefined;
  declare readonly internetVat: number | undefined;
  declare readonly tvBase: number | undefined;
  declare readonly tvVat: number | undefined;
  declare readonly streamingAppBase: number | undefined;
  declare readonly streamingAppVat: number | undefined;

  constructor(props: PropsOf<SaePlusAmounts>) {
    Object.assign(this, props);
  }
}
