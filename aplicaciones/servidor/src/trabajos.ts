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

import type { ColaDeTrabajos, ConsultasPorPais } from "@coddvisor/empleo/contratos";
import type { BaseDeEmpleo, Transaccion } from "@coddvisor/empleo/servidor";
import {
  type DefinicionDeTrabajo,
  LOTES_POR_DEFECTO,
  type LotesDeTrabajos,
  SEGUNDOS_POR_TRANSACCION,
  trabajosDeEmpleo,
} from "@coddvisor/empleo/servidor";
import { CAMINO_DE_BUSQUEDA } from "@coddvisor/identidad/servidor";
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
