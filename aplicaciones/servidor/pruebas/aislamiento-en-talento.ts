// RNF-SEG-01 (R9, T46): el aislamiento contra la base de Talento, sin dejar una
// fila escrita (decisiones 13 y 15 del plan de R9).
//
// 1. Siembra dos negocios inventados, cada uno con un aviso visible, un
//    borrador y una postulación, con las mismas ayudas que las pruebas de la
//    base, y prueba que ninguno ve lo del otro. Todo en una sola transacción
//    que siempre se deshace: los «begin» y «commit» de las ayudas pasan a ser
//    puntos intermedios, y entre uno y otro se olvida el negocio abierto.
// 2. Mira los dos primeros negocios reales solo leyendo: la base misma niega
//    escribir. Después prueba que el negocio abierto en una transacción no
//    sigue abierto en la siguiente.
//
// Se conecta como quien migra (lo único que tiene el flujo), por el modo
// transacción del repartidor, como el servidor. Ese usuario no puede ponerse el
// papel de la aplicación: se lo da dentro de la transacción, que lo deshace.
//
// El registro de la corrida es público: ni los mensajes ni los errores llevan
// un dato de la base, solo nombres de tablas, de funciones y cantidades.

import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  LLAVE,
  leer,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  resumen,
  sembrarTalento,
} from "@coddvisor/base/pruebas/talento";
import type { PGlite } from "@electric-sql/pglite";
import type postgres from "postgres";
import { abrirConexion } from "../src/conexion-de-talento.ts";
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
  /** Las tablas de un negocio que la aplicación puede leer, todas revisadas. */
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

/** En el repartidor de Supabase, el puerto del modo transacción: por ahí entra el servidor. */
function porElRepartidor(conexion: string): string {
  const url = new URL(conexion);
  if (url.hostname.endsWith(".pooler.supabase.com")) url.port = "6543";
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

/** Las tablas y vistas con «tenant_id» que la aplicación puede leer: las de la base de hoy, no una lista. */
async function tablasDeUnNegocio(sql: postgres.Sql): Promise<string[]> {
  const r = await filas<{ t: string }>(
    sql,
    `select format('%I.%I', n.nspname, c.relname) as t
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       join pg_attribute a on a.attrelid = c.oid and a.attname = 'tenant_id' and not a.attisdropped
      where c.relkind in ('r', 'p', 'v', 'm')
        and n.nspname not in ('pg_catalog', 'information_schema')
        and has_any_column_privilege('coddvisor_app', c.oid, 'select')
      order by 1`,
  );
  return r.map((f) => f.t);
}

/** Con un negocio abierto, o con ninguno (null): las tablas que entregan una fila que no es suya. */
async function conFilasAjenas(
  sql: postgres.Sql,
  tablas: readonly string[],
  negocio: string | null,
): Promise<string[]> {
  const ajenas: string[] = [];
  for (const t of tablas) {
    const [r] = await filas<{ n: string }>(
      sql,
      `select count(*) as n from ${t} where tenant_id is distinct from $1::uuid`,
      [negocio],
    );
    if (Number(r?.n) > 0) ajenas.push(t);
  }
  return ajenas;
}

interface Sembrado {
  readonly g: Negocio;
  readonly aviso: string;
  readonly borrador: string;
  readonly postulacion: string;
}

async function negocioConTodo(db: PGlite, revisor: Equipo): Promise<Sembrado> {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, revisor);
  const borrador = crypto.randomUUID();
  const opciones = JSON.stringify([
    { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
  ]);
  await enNegocio(db, g, () =>
    db.query(
      "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Mozo de salón', 'Tareas', false, $4::jsonb, null)",
      [crypto.randomUUID(), borrador, g.local, opciones],
    ),
  );
  const postulacion = await postularComo(db, await personaConPerfil(db), aviso);
  return { g, aviso, borrador, postulacion };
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

/** Con el negocio de «suyo» abierto por el portero: ve lo suyo y nada de «ajeno». */
async function revisar(
  sql: postgres.Sql,
  db: PGlite,
  tablas: readonly string[],
  suyo: Sembrado,
  ajeno: Sembrado,
): Promise<void> {
  await enNegocio(db, suyo.g, async () => {
    const ajenas = await conFilasAjenas(sql, tablas, suyo.g.negocio);
    if (ajenas.length > 0)
      throw new Falla(
        `Con un negocio abierto, la aplicación lee filas de otro en: ${ajenas.join(", ")}.`,
      );
    // Que la prueba no pase por no ver nada: lo suyo sí lo lee.
    const avisos = (await filas<{ id: string }>(sql, "select id from empleo.aviso")).map(
      (f) => f.id,
    );
    if (!avisos.includes(suyo.aviso) || !avisos.includes(suyo.borrador))
      throw new Falla("Un negocio no lee sus propios avisos: la prueba no probaría nada.");
    if ((await leer(db, [suyo.postulacion])).length !== 1)
      throw new Falla("Un negocio no lee la postulación a su aviso: la prueba no probaría nada.");
    const delAviso = (aviso: string) =>
      filas(sql, "select id from empleo.postulaciones_del_aviso($1, null, 50)", [aviso]);
    if ((await delAviso(suyo.aviso)).length !== 1)
      throw new Falla("La lista no entrega la postulación propia: la prueba no probaría nada.");
    await negado(sql, "CV064", "Un negocio lee una postulación a un aviso de otro.", () =>
      leer(db, [ajeno.postulacion]),
    );
    await negado(sql, "CV043", "La lista de postulaciones de un aviso ajeno entrega filas.", () =>
      delAviso(ajeno.aviso),
    );
  });
  await db.exec("begin");
  try {
    await db.exec("set local role coddvisor_app");
    const [r] = await filas<{ ok: boolean }>(
      sql,
      "select portero.abrir_negocio($1, $2, $3) as ok",
      [LLAVE, suyo.g.cuenta, ajeno.g.negocio],
    );
    if (r?.ok !== false)
      throw new Falla("El portero abre un negocio del que la cuenta no es parte.");
  } finally {
    await db.exec("rollback");
  }
}

/** La siembra y su prueba, en una transacción que siempre se deshace. */
async function conDosSembrados(sql: postgres.Sql, tablas: readonly string[]): Promise<void> {
  const ids: string[] = [];
  await sql.unsafe("begin");
  try {
    await sql.unsafe(LIMITES).simple();
    await sql.unsafe("grant coddvisor_app to current_user with set true");
    const db = sinConfirmar(sql);
    await sembrarTalento(db);
    const revisor = await equipo(db);
    const a = await negocioConTodo(db, revisor);
    const b = await negocioConTodo(db, revisor);
    ids.push(a.g.negocio, b.g.negocio, a.g.cuenta, b.g.cuenta, revisor.cuenta, a.aviso, b.aviso);
    await revisar(sql, db, tablas, a, b);
    await revisar(sql, db, tablas, b, a);
    await db.exec("begin");
    await db.exec("set local role coddvisor_app");
    const sueltas = await conFilasAjenas(sql, tablas, null);
    await db.exec("rollback");
    if (sueltas.length > 0)
      throw new Falla(
        `Sin ningún negocio abierto, la aplicación lee filas en: ${sueltas.join(", ")}.`,
      );
  } finally {
    await sql.unsafe("rollback");
  }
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
async function conLosReales(sql: postgres.Sql, tablas: readonly string[]): Promise<number> {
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
    await sql.unsafe("begin");
    try {
      await sql.unsafe(LIMITES).simple();
      await sql.unsafe("grant coddvisor_app to current_user with set true");
      await sql.unsafe("set transaction read only");
      await filas(sql, "select nucleo.firmar_contexto($1, $2)", [r.negocio, r.cuenta]);
      await sql.unsafe("set local role coddvisor_app");
      const [suyas] = await filas<{ n: string }>(
        sql,
        "select count(*) as n from identidad.membresia where tenant_id = $1",
        [r.negocio],
      );
      if (Number(suyas?.n) === 0)
        throw new Falla("Un negocio real no lee sus propias filas: la prueba no probaría nada.");
      const ajenas = await conFilasAjenas(sql, tablas, r.negocio);
      if (ajenas.length > 0)
        throw new Falla(
          `Con un negocio real abierto, la aplicación lee filas de otro en: ${ajenas.join(", ")}.`,
        );
    } finally {
      await sql.unsafe("rollback");
    }
    // De una transacción a otra: se confirma una de solo lectura con el negocio
    // abierto, y la siguiente no debe tener ninguno.
    await sql.unsafe("begin read only");
    try {
      await filas(sql, "select nucleo.firmar_contexto($1, $2)", [r.negocio, r.cuenta]);
      const [dentro] = await filas<{ abierto: boolean }>(
        sql,
        "select nucleo.tenant_actual() = $1::uuid as abierto",
        [r.negocio],
      );
      if (!dentro?.abierto) throw new Falla("No se abrió el negocio: la prueba no probaría nada.");
    } catch (e) {
      await sql.unsafe("rollback");
      throw e;
    }
    await sql.unsafe("commit");
    const [despues] = await filas<{ abierto: boolean }>(
      sql,
      "select nucleo.tenant_actual() is not null as abierto",
    );
    if (despues?.abierto)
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
