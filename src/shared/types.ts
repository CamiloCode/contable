type DataKeys<T> = {
  [K in keyof T]: T[K] extends (...args: never[]) => unknown ? never : K;
}[keyof T];

type OptionalKeys<T> = {
  [K in DataKeys<T>]: undefined extends T[K] ? K : never;
}[DataKeys<T>];

/**
 * Propiedades de datos de una clase (excluye métodos), útil para constructores con objeto.
 * Las propiedades que admiten `undefined` se pueden omitir.
 */
export type PropsOf<T> = {
  readonly [K in Exclude<DataKeys<T>, OptionalKeys<T>>]: T[K];
} & {
  readonly [K in OptionalKeys<T>]?: T[K];
};
