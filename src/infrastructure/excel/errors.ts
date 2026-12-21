import { AppError } from '../../domain/errors/index.js';

export class FileReadError extends AppError {
  readonly code = 'FILE_READ_ERROR';

  constructor(filePath: string, cause?: unknown) {
    super(`No se pudo leer el archivo: ${filePath}`, { cause });
  }
}

export class SheetNotFoundError extends AppError {
  readonly code = 'SHEET_NOT_FOUND';

  constructor(sheetName: string, available: readonly string[]) {
    super(`Hoja "${sheetName}" no encontrada. Disponibles: ${available.join(', ') || '(ninguna)'}`);
  }
}

export class MissingColumnsError extends AppError {
  readonly code = 'MISSING_COLUMNS';

  constructor(sheetName: string, columns: readonly string[]) {
    super(`Columnas faltantes en la hoja "${sheetName}": ${columns.join(', ')}`);
  }
}

export class TemplateError extends AppError {
  readonly code = 'TEMPLATE_ERROR';

  constructor(templatePath: string, detail: string) {
    super(`Plantilla "${templatePath}": ${detail}`);
  }
}
