import { AppError } from '../errors/index.js';

export class InvalidNitError extends AppError {
  readonly code = 'INVALID_NIT';

  constructor(nit: string) {
    super(`NIT "${nit}": el último dígito no es un dígito de verificación válido`);
  }
}

export class UnknownCityError extends AppError {
  readonly code = 'UNKNOWN_CITY';

  constructor(city: string) {
    super(`Ciudad "${city}" no existe en el catálogo de World Office`);
  }
}

export class UnknownCustomerError extends AppError {
  readonly code = 'UNKNOWN_CUSTOMER';

  constructor(customer: string) {
    super(
      `Cliente "${customer}" no existe en World Office ni en el archivo de terceros nuevos: ` +
        'la factura fallaría al subirla',
    );
  }
}

export class ServiceAmountsError extends AppError {
  readonly code = 'INVALID_SERVICE_AMOUNTS';

  constructor(service: string, detail: string) {
    super(`${service}: ${detail}`);
  }
}

export class DocumentAmountsError extends AppError {
  readonly code = 'DOCUMENT_AMOUNTS_MISMATCH';

  constructor(problems: readonly string[]) {
    super(problems.join('; '));
  }
}
