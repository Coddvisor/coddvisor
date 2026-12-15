// El proceso de los trabajos de fondo (decisión D10 del plan de R5): la misma
// imagen del servidor, otro proceso (arranque-trabajos.ts), con su propia
// credencial. pg-boss programa, reparte y reintenta; lo que hace cada trabajo
// lo define cada módulo (hoy, empleo) y vive en funciones SQL.
//
// pg-boss corre sin tocar el esquema (02, «Esquemas de proveedor»):
// migrate: false (su SQL está en 20261211100000_trabajos.sql), colas sin
// partición propia, sin estadísticas persistidas y sin reindex. Sus candados
// son de transacción; LISTEN/NOTIFY queda apagado. Igual, la credencial
// BASE_DE_DATOS_URL_TRABAJOS va directo a la base o por el repartidor en modo
// sesión: un trabajo que espera la consulta del RUC no ocupa un turno del
// repartidor en modo transacción.
//
// El trabajador sobre la cola de la base (R9, T14; plan de R9, decisiones 4 y
// 5) reemplaza a pg-boss: corre por corridas, cuando el reloj de la base lo
// despierta (la función trabajos, T15). Convive aquí con pg-boss hasta que
// pg-boss se va (T18).

import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import type {
  ColaDeTrabajos,
  ConsultasPorPais,
  NombreDeTrabajo,
} from "@coddvisor/empleo/contratos";
import type { BaseDeEmpleo, Transaccion } from "@coddvisor/empleo/servidor";
import {
  type DefinicionDeTrabajo,
  LOTES_POR_DEFECTO,
  type LotesDeTrabajos,
  SEGUNDOS_POR_TRANSACCION,
  trabajosDeEmpleo,
} from "@coddvisor/empleo/servidor";
import { CAMINO_DE_BUSQUEDA, resumenDelFallo } from "@coddvisor/identidad/servidor";
import { PgBoss } from "pg-boss";
import postgres from "postgres";
import { z } from "zod";

/** El esquema de proveedor de pg-boss (paquetes/base/verificador.ts, ESQUEMAS_DE_PROVEEDOR). */
export const ESQUEMA_DE_TRABAJOS = "trabajos";

const entero = (porDefecto: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(max).default(porDefecto),
  );

const EsquemaDelEntorno = z.object({
  /**
   * Los trabajos: un rol que hereda coddvisor_trabajos y nada más, directo a
   * la base o por el repartidor en modo sesión.
   */
  BASE_DE_DATOS_URL_TRABAJOS: z.string().regex(/^postgres(ql)?:\/\//),
  /** Tamaños técnicos de cada vuelta, con su valor por defecto. Los plazos son datos de la base. */
  TRABAJOS_NEGOCIOS_POR_REVISAR: entero(LOTES_POR_DEFECTO.negociosPorRevisar, 1000),
  TRABAJOS_ANONIMIZAR_POR_VUELTA: entero(LOTES_POR_DEFECTO.anonimizarPorVuelta, 1000),
  TRABAJOS_VUELTAS_DE_ANONIMIZAR: entero(LOTES_POR_DEFECTO.vueltasDeAnonimizar, 1000),
});

export type EntornoDeTrabajos = z.infer<typeof EsquemaDelEntorno>;

export function leerEntornoDeTrabajos(
  env: Readonly<Record<string, string | undefined>>,
): EntornoDeTrabajos {
  const r = EsquemaDelEntorno.safeParse(env);
  if (r.success) return r.data;
  const llaves = [...new Set(r.error.issues.map((i) => String(i.path[0])))].sort();
  throw new Error(`Los trabajos no arrancan: falta o está mal ${llaves.join(", ")}`);
}

export function lotesDelEntorno(e: EntornoDeTrabajos): LotesDeTrabajos {
  return {
    negociosPorRevisar: e.TRABAJOS_NEGOCIOS_POR_REVISAR,
    anonimizarPorVuelta: e.TRABAJOS_ANONIMIZAR_POR_VUELTA,
    vueltasDeAnonimizar: e.TRABAJOS_VUELTAS_DE_ANONIMIZAR,
  };
}

/** La base de los trabajos: cada transacción con el rol coddvisor_trabajos y sin contexto. */
export function baseDeTrabajos(sql: postgres.Sql): BaseDeEmpleo {
  return {
    async enTransaccion<T>(fn: (tx: Transaccion) => Promise<T>) {
      const r = await sql.begin(async (tx) => {
        await tx.unsafe("set local role coddvisor_trabajos");
        await tx.unsafe(`set local search_path = ${CAMINO_DE_BUSQUEDA}`);
        // Un trabajo no espera mucho a la aplicación: si falla, pg-boss lo reintenta.
        await tx.unsafe("set local lock_timeout = '5s'");
        // Ninguna transacción pasa de este tope: con él se calcula cuánto
        // puede durar una corrida antes de que pg-boss la dé por perdida.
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

/** Las opciones de pg-boss: nada de DDL en marcha. */
export function opcionesDePgBoss(url: string) {
  return {
    connectionString: url,
    schema: ESQUEMA_DE_TRABAJOS,
    application_name: "coddvisor-trabajos",
    migrate: false,
    reindex: false,
    persistQueueStats: false,
    useListenNotify: false,
  } as const;
}

export interface Trabajos {
  readonly boss: PgBoss;
  readonly cola: ColaDeTrabajos;
  readonly definiciones: readonly DefinicionDeTrabajo[];
  cerrar(): Promise<void>;
}

export interface OpcionesDeTrabajos {
  readonly url: string;
  readonly consultas: ConsultasPorPais;
  readonly lotes?: LotesDeTrabajos;
  /** Segundos entre reintentos (crece en cada uno). Las pruebas lo bajan. */
  readonly esperaEntreReintentos?: number;
  /** Cada cuántos segundos mira la cola un trabajador. Las pruebas lo bajan. */
  readonly mirarCadaSegundos?: number;
  /** Si programa los trabajos con su cron. Las pruebas los encolan a mano. */
  readonly programar?: boolean;
  /** Dónde avisa un error de pg-boss. */
  readonly alFallar?: (e: unknown) => void;
}

/** Arranca pg-boss, crea las colas (sin DDL), conecta cada trabajo y lo programa. */
export async function iniciarTrabajos(o: OpcionesDeTrabajos): Promise<Trabajos> {
  const sql = postgres(o.url, { prepare: false, max: 4, onnotice: () => {} });
  const boss = new PgBoss(opcionesDePgBoss(o.url));
  boss.on("error", (e) => (o.alFallar ?? console.error)(e));
  await boss.start();
  const cola: ColaDeTrabajos = {
    async encolar(nombre, datos, opciones) {
      await boss.send(
        nombre,
        { ...datos },
        opciones?.unoPorClave ? { singletonKey: opciones.unoPorClave } : {},
      );
    },
  };
  const definiciones = trabajosDeEmpleo({
    base: baseDeTrabajos(sql),
    consultas: o.consultas,
    cola,
    lotes: o.lotes,
  });
  for (const t of definiciones) {
    const opciones = {
      retryLimit: t.reintentos,
      retryDelay: o.esperaEntreReintentos ?? 30,
      retryBackoff: true,
      ...(t.segundosMaximos ? { expireInSeconds: t.segundosMaximos } : {}),
    };
    // Con clave fija, uno corre y otro puede esperar (stately): así una
    // corrida encola la siguiente. Con clave por encolado, uno por clave a la
    // vez, esperando, reintentándose o corriendo (exclusive).
    const policy = t.claveFija ? "stately" : t.unoPorClave ? "exclusive" : "standard";
    // createQueue no toca una cola que ya existe: updateQueue le pone las
    // opciones de hoy (la política no se puede cambiar después).
    await boss.createQueue(t.nombre, { policy, ...opciones });
    await boss.updateQueue(t.nombre, opciones);
    await boss.work<Record<string, unknown>, string>(
      t.nombre,
      { pollingIntervalSeconds: o.mirarCadaSegundos ?? 2 },
      async ([job]) => (job ? t.manejar(job.data ?? {}, job.id) : "vacío"),
    );
    if (t.cada && o.programar !== false)
      await boss.schedule(
        t.nombre,
        t.cada,
        {},
        { tz: "UTC", ...(t.claveFija ? { singletonKey: t.claveFija } : {}) },
      );
  }
  return {
    boss,
    cola,
    definiciones,
    async cerrar() {
      await boss.stop({ graceful: true, timeout: 10_000 });
      await sql.end();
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
  readonly consultas: ConsultasPorPais;
  readonly lotes?: LotesDeTrabajos;
  /** Segundos antes del primer reintento; se dobla en cada uno. Las pruebas lo bajan a 0. */
  readonly esperaEntreReintentos?: number;
  readonly segundosPorCorrida?: number;
  /** Dónde avisa que un trabajo falló. */
  readonly alFallar?: (e: unknown) => void;
}

/** Un trabajo que lleva hora: cuándo se encola (cron en UTC) y con qué clave, para no apilarse. */
export interface Programado {
  readonly nombre: NombreDeTrabajo;
  readonly cada: string;
  readonly clave: string;
}

/** Los programados de unas definiciones, en orden por nombre. La clave es la fija o el nombre. */
export function programadosDe(definiciones: readonly DefinicionDeTrabajo[]): Programado[] {
  return definiciones
    .flatMap((d) =>
      d.cada ? [{ nombre: d.nombre, cada: d.cada, clave: d.claveFija ?? d.nombre }] : [],
    )
    .sort((a, b) => (a.nombre < b.nombre ? -1 : a.nombre > b.nombre ? 1 : 0));
}

/**
 * Los programados de empleo, sin base ni consultas: solo se leen sus horas y
 * sus claves, nunca se corre un trabajo.
 */
export function programadosDeEmpleo(): Programado[] {
  const sinUsar = new Proxy(
    {},
    {
      get() {
        throw new Error("Solo se leen las horas de los trabajos");
      },
    },
  );
  return programadosDe(
    trabajosDeEmpleo({ base: sinUsar as never, consultas: {}, cola: sinUsar as never }),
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

  const definiciones = trabajosDeEmpleo({
    base: baseDeTrabajos(sql),
    consultas: o.consultas,
    cola,
    lotes: o.lotes ?? LOTES_DEL_TRABAJADOR,
  });
  for (const d of definiciones)
    if ((d.segundosMaximos ?? 0) >= VISIBILIDAD_EN_SEGUNDOS) {
      await sql.end();
      throw new Error(
        `El trabajador no arranca: ${d.nombre} puede durar ${d.segundosMaximos} s y su mensaje se oculta ${VISIBILIDAD_EN_SEGUNDOS} s`,
      );
    }
  const porNombre = new Map(definiciones.map((d) => [d.nombre as string, d]));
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
