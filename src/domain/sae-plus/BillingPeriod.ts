const MONTH_YEAR = /^(0[1-9]|1[0-2])\/(\d{4})$/;

/** Periodo facturado, en SAE Plus con formato "MM/AAAA". */
export class BillingPeriod {
  constructor(
    readonly month: number,
    readonly year: number,
  ) {}

  /** "02/2026" -> BillingPeriod; undefined si el formato no es válido. */
  static parse(text: string): BillingPeriod | undefined {
    const match = MONTH_YEAR.exec(text.trim());
    return match ? new BillingPeriod(Number(match[1]), Number(match[2])) : undefined;
  }

  toString(): string {
    return `${String(this.month).padStart(2, '0')}/${this.year}`;
  }
}
