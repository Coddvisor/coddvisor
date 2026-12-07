// El portero, del lado del servidor: abre en cada transacción la persona o el
// negocio activo, con la llave del servidor (identidad.md, «Su puerta
// pública»). La base revisa la llave y la membresía vigente; nunca set_config.

/** Una transacción abierta con el rol de la aplicación. */
export interface Transaccion {
  consultar<T>(sql: string, params?: readonly unknown[]): Promise<T[]>;
}

/** Lo que el servidor sabe hacer con la base: todo en una transacción. */
export interface BaseDeLaApp {
  enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>): Promise<T>;
}

export interface Portero {
  /** Abre la cuenta en la transacción, sin negocio. Falso si la cuenta no está activa. */
  abrirPersona(tx: Transaccion, cuenta: string): Promise<boolean>;
  /** Abre el negocio si la cuenta tiene hoy una membresía activa en él. Falso: 404. */
  abrirNegocio(tx: Transaccion, cuenta: string, negocio: string): Promise<boolean>;
  /** Abre a la persona del equipo de Coddvisor si dio su segundo paso en esta sesión. Falso: 403. */
  abrirEquipo(tx: Transaccion, cuenta: string, sesion: string): Promise<boolean>;
}

export function crearPortero(llave: string): Portero {
  return {
    async abrirPersona(tx, cuenta) {
      const [fila] = await tx.consultar<{ ok: boolean }>(
        "select portero.abrir_persona($1, $2) as ok",
        [llave, cuenta],
      );
      return fila?.ok === true;
    },
    async abrirNegocio(tx, cuenta, negocio) {
      const [fila] = await tx.consultar<{ ok: boolean }>(
        "select portero.abrir_negocio($1, $2, $3) as ok",
        [llave, cuenta, negocio],
      );
      return fila?.ok === true;
    },
    async abrirEquipo(tx, cuenta, sesion) {
      const [fila] = await tx.consultar<{ ok: boolean }>(
        "select portero.abrir_equipo($1, $2, $3) as ok",
        [llave, cuenta, sesion],
      );
      return fila?.ok === true;
    },
  };
}
