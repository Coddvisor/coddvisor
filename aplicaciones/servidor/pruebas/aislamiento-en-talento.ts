// RNF-SEG-01 (R9, T46): el aislamiento contra la base de Talento, sin dejar una
// fila escrita (decisiones 13 y 15 del plan de R9).
//
// 1. Siembra los dos negocios de la prueba de salida de la base, con lo que deja
//    un recorrido (avisos, postulantes, mensajes, medios de cobro), y prueba
//    que con uno abierto, o con quien le postuló, no se lee nada del otro. Todo
//    en una sola transacción que siempre se deshace: los «begin» y «commit» de
//    las ayudas pasan a ser puntos intermedios, y entre uno y otro se olvida el
//    negocio abierto.
// 2. Mira los dos primeros negocios reales solo leyendo: la base misma niega
//    escribir. Después prueba que el negocio abierto en una transacción no
//    sigue abierto en la siguiente.
//
// Se conecta como quien migra (lo único que tiene el flujo), por el modo
// transacción del repartidor, como el servidor. Ese usuario no puede ponerse el
// papel de la aplicación: se lo da dentro de la transacción, que lo deshace.
//
// El barrido de cada función de la base no se repite aquí: lo corre
// «salida-aislamiento» en cada cambio.
//
// El registro de la corrida es público: ni los mensajes ni los errores llevan
// un dato de la base, solo nombres de tablas y cantidades.

import {
  type DosNegocios,
  dosNegocios,
  personasDeA,
  privadasDeB,
} from "@coddvisor/base/pruebas/salida";
import {
  enNegocio,
  enPersona,
  equipo,
  LLAVE,
  leer,
  resumen,
  sembrarTalento,
} from "@coddvisor/base/pruebas/talento";
import type { PGlite } from "@electric-sql/pglite";
import type postgres from "postgres";
import { abrirConexion, PUERTO_DEL_MODO_TRANSACCION } from "../src/conexion-de-talento.ts";
import { TIPOS_COMO_PGLITE } from "./carreras/base-como-pglite.ts";

export type Contra = "ensayo" | "real";

/** Contra qué base corre la comprobación. Sin la variable, ninguna: son las pruebas de siempre. */
export function contraQueBase(
  entorno: Readonly<Record<string, string | undefined>>,
): Contra | undefined {
  const v = entorno.BASE_REAL_DE_TALENTO?.trim();
  if (!v) return undefined;
  if (v === "ensayo" || v === "real") return v;
  throw new Error("BASE_REAL_DE_TALENTO acepta «ensayo» o «real»: no se corrió nada.");
}

export interface Comprobacion {
  /** Las columnas de negocio que la aplicación puede leer, todas revisadas. */
  readonly tablas: number;
  /** Los negocios reales que se miraron, solo leyendo: 0, 1 o 2. */
  readonly negociosReales: number;
}

/** Algo que un negocio no debía ver, o algo que quedó escrito. Su mensaje no lleva datos. */
class Falla extends Error {}

const LIMITES = `set local lock_timeout = '3s';
set local statement_timeout = '30s';
set local idle_in_transaction_session_timeout = '60s'`;

// Lo que el servidor firma dentro de una transacción: entre dos partes de la
// siembra se borra, como lo borraría confirmar.
const OLVIDAR = `select set_config(v, '', true) from unnest(array['coddvisor.contexto',
  'coddvisor.sistema', 'coddvisor.equipo', 'coddvisor.equipo_sistema', 'coddvisor.puerta']) v`;

/** La misma conexión, por donde entra el servidor. */
function porElRepartidor(conexion: string): string {
  const url = new URL(conexion);
  if (url.hostname.endsWith(".pooler.supabase.com")) url.port = PUERTO_DEL_MODO_TRANSACCION;
  return url.toString();
}

async function filas<T>(sql: postgres.Sql, q: string, p: unknown[] = []): Promise<T[]> {
  return [...(await sql.unsafe(q, p as never[]))] as T[];
}

/**
 * La conexión con la forma que esperan las ayudas de la base, dentro de una
 * transacción ya abierta: sus «begin» y «commit» no confirman nada.
 */
function sinConfirmar(sql: postgres.Sql): PGlite {
  const puntos: string[] = [];
  let van = 0;
  const db = {
    async query<T>(q: string, params: unknown[] = []) {
      const r = await filas<T>(sql, q, params);
      return { rows: r, affectedRows: r.length, fields: [] };
    },
    async exec(q: string) {
      if (q === "begin") {
        const punto = `parte_${++van}`;
        puntos.push(punto);
        await sql.unsafe(`savepoint ${punto}`);
      } else if (q === "commit" || q === "rollback") {
        const punto = puntos.pop();
        if (q === "rollback") await sql.unsafe(`rollback to savepoint ${punto}`);
        else {
          await sql.unsafe("reset role");
          await sql.unsafe(OLVIDAR);
        }
        await sql.unsafe(`release savepoint ${punto}`);
      } else await sql.unsafe(q).simple();
      return [];
    },
  };
  return db as unknown as PGlite;
}

/**
 * Corre fn en una transacción y siempre la deshace. Con «begin» del
 * controlador, si la conexión se cae la corrida falla: nunca sigue en otra
 * conexión, donde cada sentencia quedaría confirmada.
 */
async function yDeshacer(sql: postgres.Sql, fn: (tx: postgres.Sql) => Promise<void>) {
  const deshacer = new Error("deshacer");
  try {
    await sql.begin(async (tx) => {
      await fn(tx as unknown as postgres.Sql);
      throw deshacer;
    });
  } catch (e) {
    if (e !== deshacer) throw e;
  }
}

/** Una tabla que la aplicación lee y la columna que dice de qué negocio es cada fila. */
interface DeNegocio {
  readonly tabla: string;
  readonly columna: string;
}

/** Las de la base de hoy, no una lista: «tenant_id», «negocio_id» y la de los negocios mismos. */
async function tablasDeUnNegocio(sql: postgres.Sql): Promise<DeNegocio[]> {
  return filas<DeNegocio>(
    sql,
    `select format('%I.%I', n.nspname, c.relname) as tabla, a.attname as columna
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
      where c.relkind in ('r', 'p')
        and n.nspname not in ('pg_catalog', 'information_schema')
        and (a.attname in ('tenant_id', 'negocio_id')
             or (n.nspname, c.relname, a.attname) = ('nucleo', 'tenant', 'id'))
        and has_column_privilege('coddvisor_app', c.oid, a.attnum, 'select')
      order by 1, 2`,
  );
}

interface Leible {
  readonly tabla: string;
  readonly columnas: string;
}

/** Cada tabla o vista que la aplicación lee, con solo las columnas que puede leer. */
async function loQueLee(sql: postgres.Sql): Promise<Leible[]> {
  return filas<Leible>(
    sql,
    `select format('%I.%I', n.nspname, c.relname) as tabla,
            string_agg(format('%I', a.attname), ', ' order by a.attnum) as columnas
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
      where c.relkind in ('r', 'p', 'v', 'm')
        and n.nspname not in ('pg_catalog', 'information_schema')
        and has_schema_privilege('coddvisor_app', n.oid, 'usage')
        and has_column_privilege('coddvisor_app', c.oid, a.attnum, 'select')
      group by n.nspname, c.relname
      order by 1`,
  );
}

const sinFugas = (tablas: readonly string[], caso: string) => {
  if (tablas.length > 0)
    throw new Falla(`${caso}, la aplicación lee lo de otro en: ${tablas.join(", ")}.`);
};

/** Con un negocio abierto, o con ninguno (null): las tablas que entregan una fila de otro. */
async function conFilasAjenas(
  sql: postgres.Sql,
  tablas: readonly DeNegocio[],
  negocio: string | null,
): Promise<string[]> {
  const ajenas: string[] = [];
  for (const { tabla, columna } of tablas) {
    const [r] = await filas<{ n: string }>(
      sql,
      `select count(*) as n from ${tabla}
        where ${columna} is not null and ${columna} is distinct from $1::uuid`,
      [negocio],
    );
    if (Number(r?.n) > 0) ajenas.push(tabla);
  }
  return ajenas;
}

/** Las tablas y vistas que entregan algo privado de B: un nombre, un correo, un celular, un id. */
async function conDatosDeB(
  sql: postgres.Sql,
  leibles: readonly Leible[],
  deB: readonly string[],
): Promise<string[]> {
  const con: string[] = [];
  for (const { tabla, columnas } of leibles) {
    const [r] = await filas<{ t: string }>(
      sql,
      `select coalesce(json_agg(x)::text, '') as t from (select ${columnas} from ${tabla}) x`,
    );
    if (deB.some((m) => r?.t.includes(m))) con.push(tabla);
  }
  return con;
}

/** Que contar cero ajenas signifique algo: en cada tabla el otro negocio sí tiene filas. */
async function exigirFilasDe(
  sql: postgres.Sql,
  tablas: readonly DeNegocio[],
  negocio: string,
): Promise<void> {
  const vacias: string[] = [];
  for (const { tabla, columna } of tablas) {
    const [r] = await filas<{ n: string }>(
      sql,
      `select count(*) as n from ${tabla} where ${columna} = $1`,
      [negocio],
    );
    if (Number(r?.n) === 0) vacias.push(tabla);
  }
  if (vacias.length > 0)
    throw new Falla(
      `La siembra no deja filas de otro negocio en: ${vacias.join(", ")}. Ahí no se probó nada.`,
    );
}

/** Lo mismo en las tablas de quien postula, que no son de ningún negocio: tienen filas de la gente de B. */
async function exigirFilasDePersonasDe(
  sql: postgres.Sql,
  cuentas: readonly string[],
): Promise<void> {
  const tablas = await filas<{ tabla: string }>(
    sql,
    `select format('%I.%I', n.nspname, c.relname) as tabla
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       join pg_attribute a on a.attrelid = c.oid and a.attname = 'cuenta_id' and not a.attisdropped
      where c.relkind in ('r', 'p')
        and n.nspname not in ('pg_catalog', 'information_schema')
        and has_schema_privilege('coddvisor_app', n.oid, 'usage')
        and has_column_privilege('coddvisor_app', c.oid, a.attnum, 'select')
        and not exists (select 1 from pg_attribute o where o.attrelid = c.oid
                         and o.attname in ('tenant_id', 'negocio_id') and not o.attisdropped)
      order by 1`,
  );
  const vacias: string[] = [];
  for (const { tabla } of tablas) {
    const [r] = await filas<{ n: string }>(
      sql,
      `select count(*) as n from ${tabla} where cuenta_id = any($1::uuid[])`,
      [cuentas],
    );
    if (Number(r?.n) === 0) vacias.push(tabla);
  }
  if (vacias.length > 0)
    throw new Falla(
      `La siembra no deja filas de la gente de otro negocio en: ${vacias.join(", ")}. Ahí no se probó nada.`,
    );
}

/** Lo ajeno no entrega nada: o no trae filas, o la base dice con ese código que aquí no existe. */
async function negado(
  sql: postgres.Sql,
  codigo: "CV043" | "CV064",
  falla: string,
  leerlo: () => Promise<readonly unknown[]>,
) {
  await sql.unsafe("savepoint ajeno");
  try {
    if ((await leerlo()).length !== 0) throw new Falla(falla);
  } catch (e) {
    if ((e as { code?: string }).code !== codigo) throw e;
    await sql.unsafe("rollback to savepoint ajeno");
  }
  await sql.unsafe("release savepoint ajeno");
}

interface Postulado {
  readonly aviso: string;
  readonly postulacion: string;
}

/** Las puertas que leen postulaciones: la propia sí responde y la ajena no. */
async function revisarPuertas(
  sql: postgres.Sql,
  db: PGlite,
  suyo: Postulado,
  ajeno: Postulado,
): Promise<void> {
  const delAviso = (aviso: string) =>
    filas(sql, "select id from empleo.postulaciones_del_aviso($1, null, 50)", [aviso]);
  if ((await leer(db, [suyo.postulacion])).length !== 1)
    throw new Falla("Un negocio no lee la postulación a su aviso: la prueba no probaría nada.");
  if ((await delAviso(suyo.aviso)).length === 0)
    throw new Falla("La lista no entrega las postulaciones propias: la prueba no probaría nada.");
  await negado(sql, "CV064", "Un negocio lee una postulación a un aviso de otro.", () =>
    leer(db, [ajeno.postulacion]),
  );
  await negado(sql, "CV043", "La lista de postulaciones de un aviso ajeno entrega filas.", () =>
    delAviso(ajeno.aviso),
  );
}

/** El portero no abre un negocio del que la cuenta no es parte, y nada queda abierto. */
async function revisarPortero(
  sql: postgres.Sql,
  db: PGlite,
  tablas: readonly DeNegocio[],
  cuenta: string,
  ajeno: string,
): Promise<void> {
  await db.exec("begin");
  try {
    await db.exec("set local role coddvisor_app");
    const [r] = await filas<{ ok: boolean }>(
      sql,
      "select portero.abrir_negocio($1, $2, $3) as ok",
      [LLAVE, cuenta, ajeno],
    );
    if (r?.ok !== false)
      throw new Falla("El portero abre un negocio del que la cuenta no es parte.");
    sinFugas(await conFilasAjenas(sql, tablas, null), "Cuando el portero dice que no");
  } finally {
    await db.exec("rollback");
  }
  const [firma] = await filas<{ puede: boolean }>(
    sql,
    `select coalesce(bool_or(has_function_privilege('coddvisor_app', p.oid, 'execute')), false) as puede
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'nucleo' and p.proname = 'firmar_contexto'`,
  );
  if (firma?.puede !== false)
    throw new Falla("La aplicación puede firmar el negocio sin pasar por el portero.");
}

/** La siembra y su prueba, en una transacción que siempre se deshace. */
async function conDosSembrados(sql: postgres.Sql, tablas: readonly DeNegocio[]): Promise<void> {
  const ids: string[] = [];
  await yDeshacer(sql, async (tx) => {
    await tx.unsafe(LIMITES).simple();
    await tx.unsafe("grant coddvisor_app to current_user with set true");
    const db = sinConfirmar(tx);
    await sembrarTalento(db);
    const r: DosNegocios = await dosNegocios(db, await equipo(db));
    ids.push(r.a.negocio, r.b.negocio, r.a.cuenta, r.b.cuenta, r.avisoA, r.avisoB);
    // El recorrido no silencia ninguna conversación: se silencia la de B.
    await enPersona(db, r.deB.p.cuenta, () =>
      db.query("select empleo.silenciar_conversacion(gen_random_uuid(), $1, true)", [r.deB.id]),
    );
    await exigirFilasDe(tx, tablas, r.b.negocio);
    await exigirFilasDePersonasDe(tx, r.cuentasDeB);
    const leibles = await loQueLee(tx);
    const deB = privadasDeB(r);

    await enNegocio(db, r.a, async () => {
      sinFugas(await conFilasAjenas(tx, tablas, r.a.negocio), "Con un negocio abierto");
      sinFugas(await conDatosDeB(tx, leibles, deB), "Con un negocio abierto");
      await revisarPuertas(
        tx,
        db,
        { aviso: r.avisoA, postulacion: r.conEntrevista.id },
        { aviso: r.avisoB, postulacion: r.deB.id },
      );
    });
    await enNegocio(db, r.b, async () => {
      sinFugas(await conFilasAjenas(tx, tablas, r.b.negocio), "Con el otro negocio abierto");
      await revisarPuertas(
        tx,
        db,
        { aviso: r.avisoB, postulacion: r.deB.id },
        { aviso: r.avisoA, postulacion: r.sinLeer.id },
      );
    });
    for (const cuenta of personasDeA(r))
      await enPersona(db, cuenta, async () =>
        sinFugas(await conDatosDeB(tx, leibles, deB), "Con quien postula a un negocio abierto"),
      );
    await revisarPortero(tx, db, tablas, r.a.cuenta, r.b.negocio);
    await db.exec("begin");
    await db.exec("set local role coddvisor_app");
    sinFugas(await conFilasAjenas(tx, tablas, null), "Sin ningún negocio abierto");
    sinFugas(await conDatosDeB(tx, leibles, deB), "Sin ningún negocio abierto");
    await db.exec("rollback");
  });
  // Lo sembrado no está: se busca por su identificador, sin contar lo que
  // escriba el servidor mientras tanto.
  const [quedan] = await filas<{ n: number }>(
    sql,
    `select ((select count(*) from nucleo.tenant where id = any($1::uuid[]))
           + (select count(*) from control.cuenta where id = any($1::uuid[]))
           + (select count(*) from empleo.aviso where id = any($1::uuid[]))
           + (select count(*) from control.llave_del_portero where resumen = $2))::int as n`,
    [ids, resumen(LLAVE)],
  );
  if (quedan?.n !== 0) throw new Falla("La siembra dejó filas escritas en la base.");
}

/** Los dos primeros negocios con alguien activo, solo leyendo. */
async function conLosReales(sql: postgres.Sql, tablas: readonly DeNegocio[]): Promise<number> {
  const reales = await filas<{ negocio: string; cuenta: string }>(
    sql,
    `select tenant_id as negocio, cuenta_id as cuenta from (
       select distinct on (m.tenant_id) m.tenant_id, m.cuenta_id, t.creado_en
         from identidad.membresia m
         join nucleo.tenant t on t.id = m.tenant_id and t.estado = 'activo'
         join control.cuenta c on c.id = m.cuenta_id and c.estado = 'activo' and c.situacion = 'activa'
        where m.situacion = 'activa' and m.estado = 'activo'
        order by m.tenant_id, m.cuenta_id
     ) x order by creado_en, tenant_id limit 2`,
  );
  for (const r of reales) {
    // Sus filas, con su negocio abierto: el permiso se da antes de pasar a solo
    // lectura, y desde ahí la base niega cualquier escritura.
    await yDeshacer(sql, async (tx) => {
      await tx.unsafe(LIMITES).simple();
      await tx.unsafe("grant coddvisor_app to current_user with set true");
      await tx.unsafe("set transaction read only");
      await filas(tx, "select nucleo.firmar_contexto($1, $2)", [r.negocio, r.cuenta]);
      await tx.unsafe("set local role coddvisor_app");
      const [suyas] = await filas<{ n: string }>(
        tx,
        "select count(*) as n from identidad.membresia where tenant_id = $1",
        [r.negocio],
      );
      if (Number(suyas?.n) === 0)
        throw new Falla("Un negocio real no lee sus propias filas: la prueba no probaría nada.");
      sinFugas(await conFilasAjenas(tx, tablas, r.negocio), "Con un negocio real abierto");
    });
    // De una transacción a otra: se confirma una de solo lectura con el negocio
    // abierto, y la sentencia siguiente no debe tener ninguno. Todo va en un solo
    // mensaje: en dos, el repartidor puede mandar la segunda a otra sesión, que
    // nunca tuvo el negocio, y la prueba pasaría sola. Los dos identificadores
    // son los que la base acaba de entregar.
    const pasos = (await sql
      .unsafe(
        `begin read only; ${LIMITES};
         select nucleo.firmar_contexto('${r.negocio}', '${r.cuenta}');
         select nucleo.tenant_actual() = '${r.negocio}'::uuid as si;
         commit;
         select nucleo.tenant_actual() is not null as si`,
      )
      .simple()) as unknown as { si?: boolean }[][];
    const [dentro, despues] = [pasos.at(-3)?.[0]?.si, pasos.at(-1)?.[0]?.si];
    if (!dentro) throw new Falla("No se abrió el negocio: la prueba no probaría nada.");
    if (despues !== false)
      throw new Falla("El negocio abierto en una transacción sigue abierto en la siguiente.");
  }
  return reales.length;
}

export async function comprobarAislamiento(corrida: {
  readonly conexion: string;
  readonly ensayo: boolean;
}): Promise<Comprobacion> {
  let paso = "conectar";
  let sql: postgres.Sql | undefined;
  try {
    sql = await abrirConexion(
      { conexion: porElRepartidor(corrida.conexion), ensayo: corrida.ensayo },
      undefined,
      TIPOS_COMO_PGLITE,
    );
    paso = "listar las tablas";
    const tablas = await tablasDeUnNegocio(sql);
    paso = "sembrar y probar dos negocios inventados";
    await conDosSembrados(sql, tablas);
    paso = "mirar los negocios reales";
    const negociosReales = await conLosReales(sql, tablas);
    return { tablas: tablas.length, negociosReales };
  } catch (e) {
    if (e instanceof Falla) throw new Error(e.message);
    // Un error de la base trae la consulta y sus valores: aquí no sale ninguno.
    const codigo = (e as { code?: string }).code ?? "sin código";
    const mensaje = corrida.ensayo ? `: ${(e as Error).message}` : "";
    throw new Error(
      `La comprobación no terminó, al ${paso} (${codigo})${mensaje}. Lo escrito se deshizo.`,
    );
  } finally {
    await sql?.end();
  }
}
