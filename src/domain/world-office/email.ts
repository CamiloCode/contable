/** Formato práctico de correo (el mismo que usa zod en `z.email()`). */
const EMAIL =
  /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

export const MAX_EMAIL_LENGTH = 60;

/** Regla de World Office para cada correo: formato válido y máximo 60 caracteres. */
export const isWorldOfficeEmail = (email: string): boolean =>
  email.length <= MAX_EMAIL_LENGTH && EMAIL.test(email);
