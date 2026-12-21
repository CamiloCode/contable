import type { PropsOf } from '../../shared/types.js';

/** Dirección principal de un tercero en World Office. */
export class WorldOfficeAddress {
  declare readonly type: string | undefined;
  declare readonly name: string | undefined;
  declare readonly street: string | undefined;
  declare readonly phones: string | undefined;
  declare readonly email: string | undefined;
  /** Formato de la exportación: "Ciudad, Departamento" (ej. "Villavicencio, Meta"). */
  declare readonly city: string | undefined;
  declare readonly zone: string | undefined;
  declare readonly neighborhood: string | undefined;

  constructor(props: PropsOf<WorldOfficeAddress>) {
    Object.assign(this, props);
  }
}
