// Qué es un trabajo de fondo, para quien lo define y para quien lo corre. Cada módulo
// define los suyos con sus nombres; quién los programa, los reparte y los reintenta es
// del servidor (aplicaciones/servidor/src/trabajos.ts, sobre la cola de la base). Vive
// aquí porque ningún módulo puede importar de otro ni del servidor (05, regla 2).

/**
 * Lo más que dura una transacción de un trabajo (su statement_timeout, que pone el
 * servidor): con ella cada trabajo calcula cuánto puede durar su corrida dentro de la
 * visibilidad de su mensaje en la cola.
 */
export const SEGUNDOS_POR_TRANSACCION = 60;

/**
 * La cola de los trabajos de fondo. Un módulo no sabe qué la implementa: solo
 * encola, y solo los trabajos de su lista de nombres.
 */
export interface ColaDeTrabajos<Nombre extends string = string> {
  /**
   * Encola un trabajo con sus ids. Con unoPorClave, no encola otro mientras
   * uno con la misma clave espera, se reintenta o corre; en un trabajo con
   * claveFija, también uno a la vez: lo que encola de sí mismo mientras corre
   * entra al terminar.
   */
  encolar(
    nombre: Nombre,
    datos: Readonly<Record<string, string>>,
    opciones?: { readonly unoPorClave?: string },
  ): Promise<void>;
}

/** Un trabajo: su nombre, cada cuánto se programa (cron) y qué hace con sus ids. */
export interface DefinicionDeTrabajo<Nombre extends string = string> {
  readonly nombre: Nombre;
  /** Cron en UTC. Sin él, el trabajo solo corre cuando otro lo encola. */
  readonly cada?: string;
  /**
   * La llamada a la función de la base que dice si hay algo que hacer, sin argumentos o
   * con una palabra: «esquema.funcion('talento')». El reloj encola el trabajo solo si
   * responde que sí. Sin ella, lo encola siempre a su hora.
   * Es para uno que se mira a cada minuto: así no se despierta a nadie sin motivo.
   */
  readonly soloSi?: string;
  /** Cuántas veces se reintenta si falla, con espera que crece. */
  readonly reintentos: number;
  /** Uno por clave a la vez (la del encolado): no hay dos iguales esperando ni corriendo. */
  readonly unoPorClave: boolean;
  /**
   * Una sola clave para todo el trabajo: la del cron y la de lo que el
   * trabajo encola de sí mismo. Corre uno a la vez: lo que encola de sí mismo
   * entra al terminar, en la misma transacción (plan de R9, decisión 5).
   */
  readonly claveFija?: string;
  /** Cuántos segundos puede durar una corrida antes de que se dé por perdida y se reintente. */
  readonly segundosMaximos?: number;
  /** Lo que hace. id es el del trabajo: el mismo en cada reintento. Sus datos son solo ids, nunca datos de una persona. */
  manejar(datos: Readonly<Record<string, unknown>>, id: string): Promise<string>;
}
