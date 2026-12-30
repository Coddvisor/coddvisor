// Los trabajos de fondo (R9, solicitud 2; plan de R9, decisiones 4 y 5):
// el trabajador corre sobre la cola de la base (el esquema cola, encima de
// pgmq) por corridas, cuando el reloj de la base despierta la función
// trabajos (src/edge/trabajar.ts, programar-trabajos.ts). Lo que hace cada
// trabajo lo define cada módulo (empleo e identidad) y vive en funciones SQL. Hasta
// el 14-dic-2026 lo hacía pg-boss, en un proceso propio (decisión D10 de R5).

import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import type { ConsultasPorPais } from "@coddvisor/empleo/contratos";
import type { BaseDeEmpleo, Transaccion } from "@coddvisor/empleo/servidor";
import {
  LOTES_POR_DEFECTO,
  type LotesDeTrabajos,
  SEGUNDOS_POR_TRANSACCION,
  trabajosDeEmpleo,
} from "@coddvisor/empleo/servidor";
import {
  CAMINO_DE_BUSQUEDA,
  type DependenciasDeTrabajosDeIdentidad,
  resumenDelFallo,
  trabajosDeIdentidad,
} from "@coddvisor/identidad/servidor";
import type { ColaDeTrabajos, DefinicionDeTrabajo } from "@coddvisor/nucleo";
import postgres from "postgres";
import { z } from "zod";
import { consultasPorPais } from "./consultas.ts";
import {
  cartaDeLaInvitacion,
  correoDelEquipo,
  type EntornoDelCorreoDelEquipo,
} from "./correo-de-la-invitacion.ts";
import { esOrigen, LO_DEL_CORREO_DEL_EQUIPO, PAIS_DE_TALENTO } from "./entorno.ts";

const entero = (porDefecto: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(max).default(porDefecto),
  );

/** La base de los trabajos: cada transacción con el rol coddvisor_trabajos y sin contexto. */
export function baseDeTrabajos(sql: postgres.Sql): BaseDeEmpleo {
  return {
    async enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>) {
      const r = await sql.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_trabajos");
        await tx.unsafe(`set local search_path = ${CAMINO_DE_BUSQUEDA}`);
        // Un trabajo no espera mucho a la aplicación: si falla, la cola lo reintenta.
        await tx.unsafe("set local lock_timeout = '5s'");
        // Ninguna transacción pasa de este tope: con él se calcula cuánto
        // puede durar una corrida dentro de la visibilidad de su mensaje.
        await tx.unsafe(`set local statement_timeout = '${SEGUNDOS_POR_TRANSACCION}s'`);
        return fn({
          async consultar<F>(q: string, params: readonly unknown[] = []) {
            return (await tx.unsafe(q, [...params] as never[])) as unknown as F[];
          },
        });
      });
      return r as T;
    },
  };
}

/**
 * Cuántos segundos queda oculto un mensaje tomado (plan de R9, decisión 4).
 * Ningún trabajo puede durar más: si no, otro trabajador lo tomaría mientras
 * corre.
 */
export const VISIBILIDAD_EN_SEGUNDOS = 180;

/** Cuántos segundos dura una corrida (la función trabajos dura 150 como máximo en el plan gratis). */
export const SEGUNDOS_POR_CORRIDA = 100;

/**
 * El encabezado con que el reloj de la base despierta la función trabajos
 * (pg_net, con el secreto que guarda Vault; T17). No es el del repartidor:
 * la función trabajos tiene su propio secreto.
 */
export const ENCABEZADO_DE_TRABAJOS = "x-coddvisor-trabajos";

/**
 * El entorno de la función trabajos en el motor: la conexión de los
 * trabajos, su secreto (solo letras visibles de ASCII, porque viaja en un
 * encabezado) y los lotes. anonimizar hace una sola vuelta por mensaje: más
 * no cabe en la visibilidad.
 */
const EsquemaDelMotor = z.object({
  BASE_DE_DATOS_URL_TRABAJOS: z.string().regex(/^postgres(ql)?:\/\//),
  TRABAJOS_SECRETO: z
    .string()
    .min(32)
    .regex(/^[!-~]+$/),
  TRABAJOS_NEGOCIOS_POR_REVISAR: entero(LOTES_POR_DEFECTO.negociosPorRevisar, 1000),
  TRABAJOS_ANONIMIZAR_POR_VUELTA: entero(LOTES_POR_DEFECTO.anonimizarPorVuelta, 1000),
  // Lo que pide el correo de las invitaciones al equipo (RF-TAL-52). Todo es opcional:
  // sin algo no sale ninguno, y los demás trabajos corren igual.
  ...LO_DEL_CORREO_DEL_EQUIPO,
  TALENTO_ORIGEN: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.string().refine(esOrigen).optional(),
  ),
  TALENTO_PAIS: PAIS_DE_TALENTO,
});

export type EntornoDeTrabajosEnElMotor = z.infer<typeof EsquemaDelMotor>;

export function leerEntornoDeTrabajosEnElMotor(
  env: Readonly<Record<string, string | undefined>>,
): EntornoDeTrabajosEnElMotor {
  const r = EsquemaDelMotor.safeParse(env);
  if (r.success) return r.data;
  const llaves = [...new Set(r.error.issues.map((i) => String(i.path[0])))].sort();
  throw new Error(`La función trabajos no arranca: falta o está mal ${llaves.join(", ")}`);
}

/** Cuántas veces se toma un mensaje antes de abandonarlo: la cola no lo entrega una cuarta (cola.tomar). */
export const INTENTOS_POR_MENSAJE = 3;

/**
 * Los lotes del trabajador: anonimizar hace una vuelta por mensaje y sigue
 * desde su cursor en el siguiente, para caber en la visibilidad.
 */
export const LOTES_DEL_TRABAJADOR: LotesDeTrabajos = {
  ...LOTES_POR_DEFECTO,
  vueltasDeAnonimizar: 1,
};

/** Lo que dejó una corrida. */
export interface ResumenDeCorrida {
  readonly tomados: number;
  readonly terminados: number;
  readonly reintentados: number;
  readonly abandonados: number;
}

export interface Trabajador {
  /** Encola fuera de un trabajo. Dentro de uno, lo encolado espera a que termine (decisión 5). */
  readonly cola: ColaDeTrabajos;
  readonly definiciones: readonly DefinicionDeTrabajo[];
  /** Los trabajos que llevan hora, con su cron en UTC y su clave: los programa el guion de plataforma (T17). */
  programados(): Programado[];
  /** Toma y corre lo pendiente hasta que no quede nada o se acabe el tiempo de la corrida. */
  correr(): Promise<ResumenDeCorrida>;
  cerrar(): Promise<void>;
}

export interface OpcionesDelTrabajador {
  readonly url: string;
  /** Si falta, las de verdad (consultas.ts), con la conexión de los trabajos. */
  readonly consultas?: ConsultasPorPais;
  readonly lotes?: LotesDeTrabajos;
  /** Por dónde salen las invitaciones al equipo y qué dicen (correosDelEquipo). Si falta, no sale ninguna. */
  readonly correos?: DependenciasDeTrabajosDeIdentidad["correos"];
  /** Segundos antes del primer reintento; se dobla en cada uno. Las pruebas lo bajan a 0. */
  readonly esperaEntreReintentos?: number;
  readonly segundosPorCorrida?: number;
  /** Dónde avisa que un trabajo falló. */
  readonly alFallar?: (e: unknown) => void;
}

/** Un trabajo que lleva hora: cuándo se encola (cron en UTC) y con qué clave, para no apilarse. */
export interface Programado {
  readonly nombre: string;
  readonly cada: string;
  readonly clave: string;
  /** La función de la base que dice si hay algo que hacer. Si falta, se encola siempre. */
  readonly soloSi?: string;
}

/** Los programados de unas definiciones, en orden por nombre. La clave es la fija o el nombre. */
export function programadosDe(definiciones: readonly DefinicionDeTrabajo[]): Programado[] {
  return definiciones
    .flatMap((d) =>
      d.cada
        ? [
            {
              nombre: d.nombre,
              cada: d.cada,
              clave: d.claveFija ?? d.nombre,
              ...(d.soloSi ? { soloSi: d.soloSi } : {}),
            },
          ]
        : [],
    )
    .sort((a, b) => (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0));
}

/** Todos los trabajos de Talento: los de cada módulo, sobre la misma base y la misma cola. */
function trabajosDeTalento(d: {
  readonly base: BaseDeEmpleo;
  readonly consultas: ConsultasPorPais;
  readonly cola: ColaDeTrabajos;
  readonly lotes?: LotesDeTrabajos;
  readonly correos: DependenciasDeTrabajosDeIdentidad["correos"];
}): DefinicionDeTrabajo[] {
  const { base, cola } = d;
  return [
    ...trabajosDeEmpleo({ base, consultas: d.consultas, cola, lotes: d.lotes }),
    ...trabajosDeIdentidad({ base, correos: d.correos, cola }),
  ];
}

/** Por dónde sale el correo de una invitación al equipo y qué dice, con lo del entorno (RF-TAL-52). */
export function correosDelEquipo(
  e: EntornoDelCorreoDelEquipo & {
    readonly TALENTO_ORIGEN?: string | undefined;
    readonly TALENTO_PAIS?: string | undefined;
  },
): DependenciasDeTrabajosDeIdentidad["correos"] {
  const { TALENTO_ORIGEN: origen, TALENTO_PAIS: pais } = e;
  if (origen === undefined || pais === undefined) return null;
  return {
    correo: correoDelEquipo(e),
    origen,
    pais,
    carta: (i) => cartaDeLaInvitacion({ ...i, origen, pais }),
  };
}

/**
 * Los que llevan hora, sin base ni consultas: solo se leen sus horas y
 * sus claves, nunca se corre un trabajo.
 */
export function programadosDeTalento(): Programado[] {
  const sinUsar = new Proxy(
    {},
    {
      get() {
        throw new Error("Solo se leen las horas de los trabajos");
      },
    },
  );
  return programadosDe(
    trabajosDeTalento({
      base: sinUsar as never,
      consultas: {},
      cola: sinUsar as never,
      correos: null,
    }),
  );
}

interface Siguiente {
  readonly nombre: string;
  readonly datos: Readonly<Record<string, string>>;
  readonly clave: string | null;
}

interface Tomado {
  readonly id: string;
  readonly nombre: string;
  readonly datos: Record<string, unknown> | null;
  readonly intento: number;
}

/**
 * El id que recibe un trabajo: un UUID versión 8 que sale del número de su
 * mensaje (BD-06, la excepción de un id que sale de un dato que ya existe).
 * Es el mismo en cada reintento, y así revisar_ruc no anota dos veces.
 */
export function idDelTrabajo(mensaje: string): string {
  const b = createHash("sha256").update(`cola:trabajos:${mensaje}`).digest().subarray(0, 16);
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x80;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = b.toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Arranca el trabajador sobre cola.*: no crea ni cambia nada en la base. */
export async function iniciarTrabajador(o: OpcionesDelTrabajador): Promise<Trabajador> {
  const sql = postgres(o.url, { prepare: false, max: 4, onnotice: () => {} });
  /** Cada llamada a la cola, en su transacción, con el rol de los trabajos. */
  const enLaCola = <T>(fn: (tx: postgres.TransactionSql) => Promise<T>) =>
    sql.begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_trabajos");
      await tx.unsafe(`set local statement_timeout = '${SEGUNDOS_POR_TRANSACCION}s'`);
      return fn(tx);
    }) as Promise<T>;

  // Lo que encola un trabajo mientras corre se guarda aquí y entra con
  // cola.terminar, en la misma transacción que borra su mensaje.
  const enCurso = new AsyncLocalStorage<Siguiente[]>();
  const cola: ColaDeTrabajos = {
    async encolar(nombre, datos, opciones) {
      const siguiente = { nombre, datos: { ...datos }, clave: opciones?.unoPorClave ?? null };
      const guardados = enCurso.getStore();
      if (guardados) {
        guardados.push(siguiente);
        return;
      }
      await enLaCola((tx) =>
        tx.unsafe("select cola.encolar($1, $2::jsonb, $3)", [
          siguiente.nombre,
          tx.json(siguiente.datos),
          siguiente.clave,
        ]),
      );
    },
  };

  const base = baseDeTrabajos(sql);
  const definiciones = trabajosDeTalento({
    base,
    consultas: o.consultas ?? consultasPorPais(base),
    cola,
    lotes: o.lotes ?? LOTES_DEL_TRABAJADOR,
    correos: o.correos ?? null,
  });
  for (const d of definiciones)
    if ((d.segundosMaximos ?? 0) >= VISIBILIDAD_EN_SEGUNDOS) {
      await sql.end();
      throw new Error(
        `El trabajador no arranca: ${d.nombre} puede durar ${d.segundosMaximos} s y su mensaje se oculta ${VISIBILIDAD_EN_SEGUNDOS} s`,
      );
    }
  const porNombre = new Map(definiciones.map((d) => [d.nombre, d]));
  const espera = o.esperaEntreReintentos ?? 30;
  const segundosPorCorrida = o.segundosPorCorrida ?? SEGUNDOS_POR_CORRIDA;

  /**
   * Cierra un mensaje: lo termina, lo reintenta o lo abandona. Falso si ya no
   * está en la cola en ese intento (P0002), porque otro lo retomó o la cola lo
   * archivó: se anota y la corrida sigue.
   */
  const cerrarMensaje = async (llamada: (tx: postgres.TransactionSql) => PromiseLike<unknown>) => {
    try {
      await enLaCola(async (tx) => {
        await llamada(tx);
      });
      return true;
    } catch (e) {
      if ((e as { code?: unknown }).code !== "P0002") throw e;
      console.warn(`un mensaje ya no está en su intento: ${resumenDelFallo(e)}`);
      return false;
    }
  };

  return {
    cola,
    definiciones,
    programados() {
      return programadosDe(definiciones);
    },
    async correr() {
      const inicio = Date.now();
      let tomados = 0;
      let terminados = 0;
      let reintentados = 0;
      let abandonados = 0;
      // Un mensaje nuevo se toma solo si queda tiempo para su transacción más
      // larga: así la corrida termina dentro de sus segundos.
      while ((Date.now() - inicio) / 1000 + SEGUNDOS_POR_TRANSACCION <= segundosPorCorrida) {
        const [m] = await enLaCola((tx) =>
          tx.unsafe<Tomado[]>(
            "select id::text as id, nombre, datos, intento from cola.tomar(1, $1)",
            [VISIBILIDAD_EN_SEGUNDOS],
          ),
        );
        if (!m) break;
        tomados += 1;
        const definicion = porNombre.get(m.nombre);
        const siguientes: Siguiente[] = [];
        try {
          if (!definicion) throw new Error(`No hay un trabajo que se llame ${m.nombre}`);
          await enCurso.run(siguientes, () =>
            definicion.manejar(m.datos ?? {}, idDelTrabajo(m.id)),
          );
          const cerrado = await cerrarMensaje((tx) =>
            tx.unsafe("select cola.terminar($1::bigint, $2, $3::jsonb)", [
              m.id,
              m.intento,
              tx.json(siguientes as unknown as postgres.JSONValue),
            ]),
          );
          if (cerrado) terminados += 1;
        } catch (e) {
          (o.alFallar ?? console.error)(e);
          if (!definicion || m.intento >= INTENTOS_POR_MENSAJE) {
            const cerrado = await cerrarMensaje((tx) =>
              tx.unsafe("select cola.abandonar($1::bigint, $2)", [m.id, m.intento]),
            );
            if (cerrado) abandonados += 1;
          } else {
            const cerrado = await cerrarMensaje((tx) =>
              tx.unsafe("select cola.reintentar($1::bigint, $2, $3)", [
                m.id,
                m.intento,
                espera * 2 ** (m.intento - 1),
              ]),
            );
            if (cerrado) reintentados += 1;
          }
        }
      }
      return { tomados, terminados, reintentados, abandonados };
    },
    async cerrar() {
      await sql.end();
    },
  };
}
