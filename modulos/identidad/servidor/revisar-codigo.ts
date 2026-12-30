// Revisar el código de la app en un solo lugar (R44 de Talento, T28; RF-NEG-15). Lo
// usan las rutas del segundo paso y toda ruta que pide un código nuevo para dar un
// acceso. El servidor descifra el secreto y busca a qué paso de 30 segundos
// corresponde lo escrito; la base decide si ese paso todavía se puede usar, cuenta los
// equivocados y bloquea.
import type { Transaccion } from "./portero.ts";
import { descifrar, pasoDelCodigo } from "./segundo-paso.ts";

/** Las puertas de la base de cada juego de rutas: las del equipo frenan a quien no es del equipo. */
export const PUERTAS_DEL_SEGUNDO_PASO = {
  "/api/equipo": {
    ver: "identidad.segundo_paso_de_la_cuenta",
    anotar: "identidad.anotar_segundo_paso",
    dar: "identidad.dar_segundo_paso",
    equivocado: "identidad.codigo_equivocado",
  },
  "/api/cuenta": {
    ver: "identidad.mi_segundo_paso",
    anotar: "identidad.anotar_mi_segundo_paso",
    dar: "identidad.dar_mi_segundo_paso",
    equivocado: "identidad.mi_codigo_equivocado",
  },
} as const;
export type PuertasDelSegundoPaso =
  (typeof PUERTAS_DEL_SEGUNDO_PASO)[keyof typeof PUERTAS_DEL_SEGUNDO_PASO];

/** La app de códigos de la cuenta abierta, como la da la base. */
export interface AppDeCodigos {
  readonly situacion: "sin_anotar" | "pendiente" | "activo";
  readonly secreto_cifrado: string | null;
  readonly ultimo_paso: string | null;
  readonly bloqueada: boolean;
}
const SIN_APP: AppDeCodigos = {
  situacion: "sin_anotar",
  secreto_cifrado: null,
  ultimo_paso: null,
  bloqueada: false,
};

export interface OpcionesDeCodigos {
  /** La llave del entorno que cifra los secretos. */
  readonly llave: string;
  /** El reloj, para las pruebas. */
  readonly ahora?: (() => number) | undefined;
  /** Si la base cierra la sesión que mandó demasiados equivocados (Talento). */
  readonly cierraLaSesionEquivocada?: boolean | undefined;
}

export type RevisorDeCodigos = ReturnType<typeof crearRevisorDeCodigos>;

export function crearRevisorDeCodigos(o: OpcionesDeCodigos) {
  const ahora = o.ahora ?? Date.now;
  return {
    /**
     * El candado de la app de códigos de esa cuenta, hasta que termine la transacción. Va
     * antes de leerla: comparar un código y contarlo si no corresponde es una sola cosa. Sin
     * él, muchos pedidos a la vez comparan antes de que se cuente ninguno y pasan el tope, y
     * otra sesión podría cambiar la app en el medio (RF-NEG-15).
     */
    async trabarApp(tx: Transaccion, cuenta: string): Promise<void> {
      await tx.consultar(
        "select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('segundo_paso|' || $1, 0))",
        [cuenta],
      );
    },
    async leerApp(tx: Transaccion, puertas: PuertasDelSegundoPaso): Promise<AppDeCodigos> {
      const [f] = await tx.consultar<AppDeCodigos>(
        `select situacion, secreto_cifrado, ultimo_paso::text, bloqueada from ${puertas.ver}()`,
      );
      return f ?? SIN_APP;
    },
    /** El paso del código en esa app, posterior a `despuesDe`; null si no corresponde o si no hay app. */
    pasoDe(app: AppDeCodigos, cuenta: string, codigo: string, despuesDe: number): number | null {
      if (app.secreto_cifrado === null) return null;
      const secreto = descifrar(app.secreto_cifrado, o.llave, cuenta);
      return pasoDelCodigo(secreto, codigo, ahora(), despuesDe);
    },
    /**
     * Cuenta un código equivocado. Al llegar al tope, la base bloquea la app un rato y,
     * en Talento, cierra la sesión que los mandó: entonces dice la clave de lo que pasó.
     */
    async contarEquivocado(
      tx: Transaccion,
      puertas: PuertasDelSegundoPaso,
      sesion: string,
    ): Promise<{ bloqueada: boolean; clave?: string }> {
      const [b] = await (o.cierraLaSesionEquivocada
        ? tx.consultar<{ bloqueada: boolean }>(`select ${puertas.equivocado}($1) as bloqueada`, [
            sesion,
          ])
        : tx.consultar<{ bloqueada: boolean }>(`select ${puertas.equivocado}() as bloqueada`));
      if (!b?.bloqueada) return { bloqueada: false };
      return o.cierraLaSesionEquivocada
        ? { bloqueada: true, clave: "identidad.errores.sesion_cerrada_por_codigos" }
        : { bloqueada: true };
    },
  };
}
