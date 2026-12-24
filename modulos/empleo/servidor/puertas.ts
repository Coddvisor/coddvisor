// Lo que empleo recibe del servidor, sin importar identidad (dependency-cruiser):
// la base en una transacción, el portero que abre la persona, el negocio o el
// equipo, y la sesión del pedido.

export interface Transaccion {
  consultar<T>(sql: string, params?: readonly unknown[]): Promise<T[]>;
}

export interface BaseDeEmpleo {
  enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>): Promise<T>;
}

export interface PorteroDeEmpleo {
  /** Abre la cuenta sin negocio. Falso si la cuenta no está activa. */
  abrirPersona(tx: Transaccion, cuenta: string): Promise<boolean>;
  abrirNegocio(tx: Transaccion, cuenta: string, negocio: string): Promise<boolean>;
  /** Abre al equipo de Coddvisor si la sesión dio su segundo paso y sigue vigente, o las partes que abre una entrada reciente con Google (R50). */
  abrirEquipo(tx: Transaccion, cuenta: string, sesion: string): Promise<boolean>;
}

export interface SesionDelPedido {
  readonly cuenta: string;
  readonly sesion: string;
  readonly negocioActivo: string | null;
}

export type LeerSesion = (headers: Headers) => Promise<SesionDelPedido | null>;
