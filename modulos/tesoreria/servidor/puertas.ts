// Lo que tesorería recibe del servidor, sin importar el de identidad
// (dependency-cruiser): la base en una transacción, el portero que abre el
// negocio y la sesión del pedido.

export interface Transaccion {
  consultar<T>(sql: string, params?: readonly unknown[]): Promise<T[]>;
}
export interface BaseDeTesoreria {
  enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>): Promise<T>;
}
export interface PorteroDeTesoreria {
  /** Falso si la cuenta no tiene hoy una membresía activa en el negocio. */
  abrirNegocio(tx: Transaccion, cuenta: string, negocio: string): Promise<boolean>;
}
export type LeerSesion = (
  headers: Headers,
) => Promise<{ readonly cuenta: string; readonly negocioActivo: string | null } | null>;
