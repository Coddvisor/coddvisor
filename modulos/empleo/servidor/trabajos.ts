// Los trabajos de fondo de empleo (R5): qué hace cada uno, con las funciones
// empleo.trabajo_* de la base. Quién los programa, los reparte y los
// reintenta no es asunto de empleo: lo pone el servidor
// (aplicaciones/servidor/src/trabajos.ts, sobre la cola de la base). empleo
// no conoce la cola: encola por el puerto ColaDeTrabajos.
//
// Cada transacción es corta y corre con coddvisor_trabajos, sin portero: las
// funciones de la base frenan con CV083 cualquier otra cosa. La consulta del
// RUC va fuera de toda transacción: no traba la base mientras espera.

import type {
  ColaDeTrabajos,
  ConsultasPorPais,
  NombreDeTrabajo,
  SituacionDelIdentificador,
} from "../contratos/puertos.ts";
import type { BaseDeEmpleo } from "./puertas.ts";

/** Los tamaños técnicos de cada vuelta. Los plazos no van aquí: son datos de la base, con fecha. */
export interface LotesDeTrabajos {
  /** Cuántos negocios se planean por vuelta de revisar_ruc. */
  readonly negociosPorRevisar: number;
  /** Cuántas filas por fase en cada llamada de anonimizar_vencidos. */
  readonly anonimizarPorVuelta: number;
  /** Cuántas llamadas, como mucho, en una corrida de anonimizar_vencidos. */
  readonly vueltasDeAnonimizar: number;
  /** Cuántos negocios mide cada llamada de medir_respuestas. */
  readonly negociosPorMedir: number;
  /** Cuántas llamadas, como mucho, en una corrida de medir_respuestas. */
  readonly vueltasDeMedir: number;
}

/**
 * Lo más que dura una transacción de un trabajo (su statement_timeout): con
 * ella se calcula cuánto puede durar una corrida dentro de la visibilidad de
 * su mensaje en la cola.
 */
export const SEGUNDOS_POR_TRANSACCION = 60;

/** La clave única de anonimizar_vencidos: el cron y sus continuaciones nunca corren a la vez. */
export const CLAVE_DE_ANONIMIZAR = "anonimizar_vencidos";

/** La clave única de medir_respuestas, por lo mismo. */
export const CLAVE_DE_MEDIR = "medir_respuestas";

export const LOTES_POR_DEFECTO: LotesDeTrabajos = {
  negociosPorRevisar: 200,
  anonimizarPorVuelta: 500,
  vueltasDeAnonimizar: 50,
  negociosPorMedir: 500,
  vueltasDeMedir: 50,
};

export interface DependenciasDeTrabajos {
  /** La base: cada transacción con el rol coddvisor_trabajos y sin contexto. */
  readonly base: BaseDeEmpleo;
  readonly consultas: ConsultasPorPais;
  readonly cola: ColaDeTrabajos;
  readonly lotes?: LotesDeTrabajos | undefined;
}

/** Un trabajo: su nombre, cada cuánto se programa (cron) y qué hace con sus ids. */
export interface DefinicionDeTrabajo {
  readonly nombre: NombreDeTrabajo;
  /** Cron en UTC. Sin él, el trabajo solo corre cuando otro lo encola. */
  readonly cada?: string;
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
  /** Lo que hace. id es el del trabajo: el mismo en cada reintento. */
  manejar(datos: Readonly<Record<string, unknown>>, id: string): Promise<string>;
}

/** Lo que dejó una vuelta de anonimizar_vencidos. */
export interface VueltaDeAnonimizar {
  readonly postulaciones: number;
  readonly vistas: number;
  readonly perfiles: number;
  readonly reportes: number;
  /** Las invitaciones a un negocio que vencieron sin aceptarse y perdieron su correo. */
  readonly invitaciones: number;
  /** Lo anotado por el equipo de Coddvisor y los casos resueltos que dejaron de decir quién (R13, RF-TAL-25). */
  readonly equipo?: number;
  /** Lo que la gente le escribió a Coddvisor y llegó a su plazo (RF-TAL-47). */
  readonly mensajes?: number;
  readonly cursor: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function trabajosDeEmpleo(d: DependenciasDeTrabajos): DefinicionDeTrabajo[] {
  const lotes = d.lotes ?? LOTES_POR_DEFECTO;
  return [
    {
      nombre: "planear_revision_de_ruc",
      cada: "0 * * * *",
      reintentos: 3,
      unoPorClave: true,
      async manejar() {
        const negocios = await d.base.enTransaccion((tx) =>
          tx.consultar<{ n: string }>("select n from empleo.trabajo_negocios_por_revisar($1) n", [
            lotes.negociosPorRevisar,
          ]),
        );
        for (const { n } of negocios)
          await d.cola.encolar("revisar_ruc", { negocio: n }, { unoPorClave: n });
        return `planeados ${negocios.length}`;
      },
    },
    {
      nombre: "revisar_ruc",
      reintentos: 3,
      unoPorClave: true,
      async manejar(datos, id) {
        const negocio = datos.negocio;
        if (typeof negocio !== "string" || !UUID.test(negocio)) return "sin_negocio";
        // 1. Leer el RUC y la hora de la base, en una transacción corta.
        const [ruc] = await d.base.enTransaccion((tx) =>
          tx.consultar<{
            pais_codigo: string | null;
            identificador: string | null;
            consultado_en: string;
          }>(
            `select pais_codigo, identificador,
                    to_char(consultado_en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as consultado_en
               from empleo.trabajo_ruc_de($1)`,
            [negocio],
          ),
        );
        if (!ruc?.pais_codigo || !ruc.identificador) return "sin_empresa";
        // 2. La consulta del país, fuera de toda transacción. Sin consulta o
        // sin respuesta, termina sin anotar ni pausar nada.
        const consulta = d.consultas[ruc.pais_codigo];
        if (!consulta) return "sin_consulta";
        const resultado = await consulta.consultar(ruc.identificador).catch(() => null);
        if (!resultado) return "sin_consulta";
        // 3. Anotar lo que dijo, en otra transacción corta: si dejó de estar
        // activo y habido, sus avisos públicos se pausan ahí mismo.
        const [anotada] = await d.base.enTransaccion((tx) =>
          tx.consultar<{ r: string }>(
            "select empleo.trabajo_anotar_verificacion($1, $2, $3, $4, $5, 'consulta', $6) as r",
            [
              id,
              negocio,
              ruc.identificador,
              resultado.situacion satisfies SituacionDelIdentificador,
              resultado.personaNatural,
              ruc.consultado_en,
            ],
          ),
        );
        return anotada?.r ?? "sin_respuesta";
      },
    },
    {
      nombre: "anonimizar_vencidos",
      cada: "30 * * * *",
      reintentos: 3,
      unoPorClave: true,
      claveFija: CLAVE_DE_ANONIMIZAR,
      // La peor corrida: cada vuelta hasta su statement_timeout, y un margen.
      segundosMaximos: lotes.vueltasDeAnonimizar * SEGUNDOS_POR_TRANSACCION + 60,
      async manejar(datos) {
        const total = {
          postulaciones: 0,
          vistas: 0,
          perfiles: 0,
          reportes: 0,
          invitaciones: 0,
          equipo: 0,
          mensajes: 0,
        };
        // Una corrida que siguió a otra empieza donde aquella dejó las cuentas sin uso.
        let cursor: string | null =
          typeof datos.desde === "string" && UUID.test(datos.desde) ? datos.desde : null;
        let vueltas = 0;
        // Cuando la fase de los perfiles recorrió todos, no vuelve a empezar
        // en esta corrida aunque las otras fases sigan con trabajo.
        let perfiles = true;
        // Cada vuelta, su propia transacción: lo hecho queda aunque la siguiente falle.
        while (vueltas < lotes.vueltasDeAnonimizar) {
          vueltas += 1;
          const desde: string | null = cursor;
          const conPerfiles = perfiles;
          const filas: { r: VueltaDeAnonimizar }[] = await d.base.enTransaccion((tx) =>
            tx.consultar<{ r: VueltaDeAnonimizar }>(
              "select empleo.trabajo_anonimizar_vencidos($1, $2, $3) as r",
              [lotes.anonimizarPorVuelta, desde, conPerfiles],
            ),
          );
          const v: VueltaDeAnonimizar | undefined = filas[0]?.r;
          if (!v) break;
          total.postulaciones += v.postulaciones;
          total.vistas += v.vistas;
          total.perfiles += v.perfiles;
          total.reportes += v.reportes;
          total.invitaciones += v.invitaciones;
          const equipo = v.equipo ?? 0;
          total.equipo += equipo;
          const mensajes = v.mensajes ?? 0;
          total.mensajes += mensajes;
          cursor = v.cursor;
          if (!cursor) perfiles = false;
          if (
            v.postulaciones +
              v.vistas +
              v.perfiles +
              v.reportes +
              v.invitaciones +
              equipo +
              mensajes ===
              0 &&
            !cursor
          )
            break;
        }
        // Se acabaron las vueltas con perfiles por mirar: otra corrida sigue
        // desde ahí, con la misma clave que el cron (espera a que esta termine).
        if (cursor)
          await d.cola.encolar(
            "anonimizar_vencidos",
            { desde: cursor },
            { unoPorClave: CLAVE_DE_ANONIMIZAR },
          );
        return `vueltas ${vueltas}: ${total.postulaciones} postulaciones, ${total.vistas} vistas, ${total.perfiles} perfiles, ${total.reportes} reportes, ${total.invitaciones} invitaciones, ${total.equipo} del equipo, ${total.mensajes} mensajes a Coddvisor`;
      },
    },
    {
      // Cómo responde cada negocio (RF-TAL-65). Va aparte de anonimizar_vencidos: un fallo aquí no puede frenar un
      // vaciado que pide la ley (plan de R58, decisión 2). A las 3:15 en Lima.
      nombre: "medir_respuestas",
      cada: "15 8 * * *",
      reintentos: 3,
      unoPorClave: true,
      claveFija: CLAVE_DE_MEDIR,
      segundosMaximos: lotes.vueltasDeMedir * SEGUNDOS_POR_TRANSACCION + 60,
      async manejar(datos) {
        let cursor: string | null =
          typeof datos.desde === "string" && UUID.test(datos.desde) ? datos.desde : null;
        let negocios = 0;
        let vueltas = 0;
        // Cada vuelta, su propia transacción: lo medido queda aunque la siguiente falle, y repetirlo no lo cambia.
        do {
          vueltas += 1;
          const desde: string | null = cursor;
          const [f] = await d.base.enTransaccion((tx) =>
            tx.consultar<{ r: { negocios: number; cursor: string | null } }>(
              "select empleo.trabajo_medir_respuestas($1, $2) as r",
              [lotes.negociosPorMedir, desde],
            ),
          );
          if (!f) throw new Error("empleo.trabajo_medir_respuestas no respondió");
          negocios += f.r.negocios;
          cursor = f.r.cursor;
        } while (cursor && vueltas < lotes.vueltasDeMedir);
        if (cursor)
          await d.cola.encolar(
            "medir_respuestas",
            { desde: cursor },
            { unoPorClave: CLAVE_DE_MEDIR },
          );
        return `vueltas ${vueltas}: ${negocios} negocios`;
      },
    },
  ];
}
