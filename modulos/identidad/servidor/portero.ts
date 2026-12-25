// El portero, del lado del servidor: abre en cada transacción la persona o el
// negocio activo, con la llave del servidor (identidad.md, «Su puerta
// pública»). La base revisa la llave y la membresía vigente; nunca set_config.

/** Una transacción abierta con el rol de la aplicación. */
export interface Transaccion {
  consultar<T>(sql: string, params?: readonly unknown[]): Promise<T[]>;
}

/**
 * Lo más que espera la transacción de un pedido por un candado que tiene
 * otra (una migración que traba una tabla). Pasado eso, el pedido falla y
 * suelta su conexión: en el motor cada copia tiene pocas, y dos pedidos
 * esperando sin plazo dejaban sin atender a todos los negocios de la copia
 * (revisión adversaria de R9). El pedido se puede repetir sin daño (op_id).
 * Las migraciones esperan 1 s por el suyo.
 */
export const ESPERA_POR_UN_CANDADO = "3s";

/**
 * El search_path de cada transacción de la aplicación y de los trabajos: el
 * mismo que fija toda función de la base (BD-14). Con el de la conexión,
 * PostgreSQL busca los tipos primero en pg_temp, y un tipo que un SQL colado
 * dejara ahí correría dentro del pedido siguiente, de otro negocio, que la
 * conexión atiende después. La base ya no deja crear en pg_temp (BD-05); esto
 * cubre el SQL del servidor aunque ese permiso volviera.
 */
export const CAMINO_DE_BUSQUEDA = "pg_catalog, pg_temp";

/** Lo que el servidor sabe hacer con la base: todo en una transacción. */
export interface BaseDeLaApp {
  enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>): Promise<T>;
}

export interface Portero {
  /** Abre la cuenta en la transacción, sin negocio. Falso si la cuenta no está activa. */
  abrirPersona(tx: Transaccion, cuenta: string): Promise<boolean>;
  /** Abre el negocio si la cuenta tiene hoy una membresía activa en él. Falso: 404. */
  abrirNegocio(tx: Transaccion, cuenta: string, negocio: string): Promise<boolean>;
  /** Abre a la persona del equipo de Coddvisor si dio su segundo paso en esta sesión, o las partes que abre una entrada reciente con Google (R50). Falso si no abre ninguna. */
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
