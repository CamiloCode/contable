import type { PropsOf } from '../../shared/types.js';

/** Dirección de instalación del servicio (abonado). */
export class SaePlusAddress {
  /** Columna "Dirección", ej. "CL 43 SUR # 36-52, SAMAN". */
  declare readonly street: string;
  declare readonly neighborhood: string;
  declare readonly zone: string;
  declare readonly municipality: string;
  declare readonly socialStratum: string;

  constructor(props: PropsOf<SaePlusAddress>) {
    Object.assign(this, props);
  }
}
