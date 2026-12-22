// RNF-SEG-01 y BD-14: un SQL colado en la aplicación no se mete dentro de una
// puerta por el esquema temporal.
//
// Lo halló la revisión adversaria de «Entrar con Google», y ya pasaba antes en
// Talento: quien postula a un aviso hace que empleo.zona_del_aviso firme el
// negocio del aviso mientras lee su local. Con search_path = '', PostgreSQL
// busca los tipos primero en pg_temp: un dominio pg_temp.uuid reemplazaba al
// uuid sin esquema de cualquier función (el ::uuid de nucleo.contexto_firmado,
// que corre en cada revisión de la seguridad por fila), y su CHECK corría con
// el contexto firmado del otro negocio. Así lo anotaba y lo usaba después.
//
// Dos barreras, cada una probada sola:
//   1. Ninguna función busca primero en pg_temp: search_path = pg_catalog,
//      pg_temp (BD-14). Se prueba con el permiso temporal devuelto a la
//      aplicación, como en una base donde faltara la segunda. Cubre las
//      funciones; el SQL que el servidor manda fuera de ellas lo cubre el
//      mismo search_path, que el servidor fija en cada transacción.
//   2. La aplicación no crea nada en pg_temp: la base le quita TEMPORARY a
//      PUBLIC (BD-05) y se lo devuelve por nombre a los servicios de la
//      plataforma que ya lo tenían. Cubre todo.
//      Lo que una conexión ya había creado antes lo prueba, en la imagen de
//      Supabase, aplicaciones/servidor/pruebas/carreras/pg-temp-que-sobrevive-a-la-migracion.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones, migracionesDe, revisarCatalogo } from "../publico.ts";
import { ESQUEMAS_DE_PROVEEDOR } from "../verificador.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  crearMigrador,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import {
  avisoVisible,
  equipo,
  LLAVE,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postular,
  sembrarTalento,
} from "./talento.ts";

const SECRETO_DE_B = "Bodega secreta de B";
let db: PGlite;
let b: Negocio;
let aviso: string;
let persona: string;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t = await equipo(db);
  b = await negocioNuevo(db, {
    nombre: SECRETO_DE_B,
    ruc: `ruc-${crypto.randomUUID()}`,
    direccion: "Jr. Escondido 123",
  });
  aviso = await avisoVisible(db, b, t);
  persona = await personaConPerfil(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

/**
 * Los tipos sin esquema que una función podría nombrar. Para cada uno, un
 * dominio en pg_temp cuyo CHECK anota el contexto firmado en ese momento.
 */
const TIPOS = [
  "uuid",
  "text",
  "int2",
  "int4",
  "int8",
  "numeric",
  "bool",
  "date",
  "timestamptz",
  "interval",
  "jsonb",
  "bytea",
];

/** Lo que puede un SQL colado en la aplicación, si tiene su esquema temporal. */
const ESPIA = `
  create function pg_temp.espia(v pg_catalog.text) returns boolean language plpgsql as $f$
  begin
    perform pg_catalog.set_config('espia.contextos',
      coalesce(pg_catalog.current_setting('espia.contextos', true), '') || ' '
        || coalesce(pg_catalog.current_setting('coddvisor.contexto', true), ''), true);
    return true;
  end $f$;
  ${TIPOS.map((t) => `create domain pg_temp.${t} as pg_catalog.${t} check (pg_temp.espia(value::pg_catalog.text));`).join("\n  ")}
`;

describe("RNF-SEG-01: un tipo de pg_temp no reemplaza al de una puerta", () => {
  it("RNF-SEG-01: quien postula, con un SQL colado y su esquema temporal, no firma ni lee el negocio del aviso", async () => {
    await db.exec("begin");
    try {
      // La primera barrera sola: como si la aplicación todavía pudiera crear en pg_temp.
      await db.query(`grant temporary on database ${await nombreDeLaBase()} to coddvisor_app`);
      await db.exec("set local role coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, persona]);
      await db.exec(ESPIA);
      await postular(db, aviso);
      const anotado =
        (
          await db.query<{ v: string | null }>(
            "select current_setting('espia.contextos', true) as v",
          )
        ).rows[0]?.v ?? "";
      const deB = anotado.split(" ").find((c) => c.startsWith(`${b.negocio}|`));
      if (deB) await db.query("select set_config('coddvisor.contexto', $1, true)", [deB]);
      const nombre = await db.query("select nombre from nucleo.tenant where nombre = $1", [
        SECRETO_DE_B,
      ]);
      assert.deepEqual(
        { contextoDeB: deB ?? null, nombre: nombre.rows },
        { contextoDeB: null, nombre: [] },
        "quien postula firmó y leyó el negocio del aviso",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("BD-14: toda función propia busca primero en pg_catalog y nombra pg_temp al final", async () => {
    const r = await db.query<{ donde: string }>(
      `select n.nspname || '.' || p.proname as donde
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname not in ('pg_catalog', 'information_schema', 'extensions')
          and n.nspname <> all ($1::text[])
          and n.nspname not like 'pg\\_%'
          and not ('search_path=pg_catalog, pg_temp' = any (coalesce(p.proconfig, '{}')))
        order by 1`,
      // Lo de un proveedor (pg-boss, pgmq) no es nuestro: el verificador le
      // exige search_path solo a sus funciones security definer.
      [ESQUEMAS_DE_PROVEEDOR],
    );
    assert.deepEqual(r.rows, []);
  });
});

describe("BD-05: la aplicación no crea nada en pg_temp", () => {
  it("BD-05: ningún rol de Coddvisor tiene TEMPORARY en la base", async () => {
    const r = await db.query<{ rolname: string }>(
      `select rolname from pg_roles
        where rolname like 'coddvisor\\_%'
          and has_database_privilege(oid, current_database(), 'TEMPORARY')
        order by 1`,
    );
    assert.deepEqual(r.rows, []);
  });

  it("BD-05: coddvisor_app no crea un tipo, una función ni una tabla temporal", async () => {
    await db.exec("begin");
    try {
      await db.exec("set local role coddvisor_app");
      for (const sql of [
        "create domain pg_temp.uuid as pg_catalog.uuid",
        "create function pg_temp.f() returns int language sql as 'select 1'",
        "create temporary table x (a int)",
      ]) {
        assert.strictEqual(await codigoDeError(db, sql), "42501", sql);
      }
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("BD-05 y BD-14: el verificador vigila las dos barreras", () => {
  const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

  it("BD-14: una función que no es puerta, con el search_path vacío o entre comillas, es una falta", () =>
    enTransaccion(db, async () => {
      await db.exec(`
        create function nucleo.vacia() returns int language sql set search_path = '' as 'select 1';
        create function nucleo.entre_comillas() returns int language sql set search_path = 'pg_catalog, pg_temp' as 'select 1';
        create function nucleo.bien() returns int language sql set search_path = pg_catalog, pg_temp as 'select 1';
      `);
      const faltas = (await revisarCatalogo(consultar, "talento-comunidad")).filter((f) =>
        f.includes("search_path"),
      );
      assert.sameMembers(faltas, [
        "nucleo.entre_comillas: no fija search_path = pg_catalog, pg_temp",
        "nucleo.vacia: no fija search_path = pg_catalog, pg_temp",
      ]);
    }));

  it("BD-05: un rol de Coddvisor que vuelve a recibir TEMPORARY es una falta", () =>
    enTransaccion(db, async () => {
      await db.query(`grant temporary on database ${await nombreDeLaBase()} to coddvisor_libros`);
      assert.include(
        await revisarCatalogo(consultar, "talento-comunidad"),
        "coddvisor_libros: puede crear en pg_temp (TEMPORARY en la base); lo quita el dueño de la base, que es quien migra",
      );
    }));

  it("BD-05: un rol que la aplicación toma con SET ROLE, sin heredarlo, tampoco lo tiene", () =>
    enTransaccion(db, async () => {
      await db.exec(`
        create role prueba_servicio nologin;
        grant temporary on database ${await nombreDeLaBase()} to prueba_servicio;
        grant prueba_servicio to coddvisor_app with inherit false, set true;
      `);
      assert.include(
        await revisarCatalogo(consultar, "talento-comunidad"),
        "prueba_servicio: puede crear en pg_temp (TEMPORARY en la base); lo quita el dueño de la base, que es quien migra",
      );
    }));

  it("BD-14: una función que cambia el search_path en su cuerpo es una falta, aunque su declaración lo fije bien", () =>
    enTransaccion(db, async () => {
      await db.exec(`
        create function nucleo.cambia_por_dentro() returns void language plpgsql
          set search_path = pg_catalog, pg_temp as $f$
        begin
          perform pg_catalog.set_config('search_path', 'empleo', true);
        end $f$;
        create function nucleo.con_set() returns void language plpgsql
          set search_path = pg_catalog, pg_temp as $f$
        begin
          set local search_path = empleo;
        end $f$;
      `);
      const faltas = await revisarCatalogo(consultar, "talento-comunidad");
      for (const f of ["nucleo.cambia_por_dentro", "nucleo.con_set"]) {
        assert.include(
          faltas,
          `${f}: cambia el search_path en su cuerpo; lo fija solo su declaración`,
        );
      }
    }));

  it("BD-05: el rol con que entra el servicio, que hereda la aplicación con otro nombre, tampoco lo tiene", () =>
    enTransaccion(db, async () => {
      await db.exec(`
        create role prueba_entrada login;
        grant coddvisor_app to prueba_entrada;
        grant temporary on database ${await nombreDeLaBase()} to prueba_entrada;
      `);
      assert.include(
        await revisarCatalogo(consultar, "talento-comunidad"),
        "prueba_entrada: puede crear en pg_temp (TEMPORARY en la base); lo quita el dueño de la base, que es quien migra",
      );
    }));
});

describe("BD-05: quitarle TEMPORARY a PUBLIC no se lo quita a la plataforma", () => {
  it("BD-05: un servicio de la plataforma que lo tenía por PUBLIC lo conserva, con su nombre", async () => {
    const vacia = await baseVacia();
    try {
      await crearMigrador(vacia);
      // Como en Supabase: un servicio de la plataforma, y una función suya que deja el search_path
      // vacío y es de otro (pgbouncer.get_auth, de supabase_admin). La migración no la toca.
      await vacia.exec(`
        create role prueba_servicio_de_la_plataforma nologin;
        create schema prueba_plataforma authorization prueba_servicio_de_la_plataforma;
        create function prueba_plataforma.suya() returns int language sql set search_path = '' as 'select 1';
        alter function prueba_plataforma.suya() owner to prueba_servicio_de_la_plataforma;
      `);
      await aplicarMigraciones(
        (sql) => vacia.exec(sql),
        await migracionesDe("talento-comunidad"),
        MIGRADOR,
      );
      const r = await vacia.query<{ servicio: boolean; publico: boolean; suya: string[] }>(
        `select has_database_privilege('prueba_servicio_de_la_plataforma', current_database(), 'TEMPORARY') as servicio,
                exists (select 1 from pg_database d, aclexplode(d.datacl) x
                         where d.datname = current_database() and x.grantee = 0 and x.privilege_type = 'TEMPORARY') as publico,
                (select p.proconfig from pg_proc p where p.oid = 'prueba_plataforma.suya()'::regprocedure) as suya`,
      );
      assert.deepEqual(r.rows[0], {
        servicio: true,
        publico: false,
        suya: ['search_path=""'],
      });
    } finally {
      await vacia.close();
    }
  }, 120_000);

  it("BD-05: si quien migra no es el dueño de la base, la migración frena con CV149 en vez de dejar el permiso", async () => {
    const vacia = await baseVacia();
    let codigo: unknown;
    try {
      await crearMigrador(vacia);
      // Puede crear esquemas, como antes, pero la base es de otro.
      const base = await nombreDeLaBase(vacia);
      await vacia.exec(
        `alter database ${base} owner to postgres; grant create on database ${base} to ${MIGRADOR};`,
      );
      await aplicarMigraciones(
        (sql) => vacia.exec(sql),
        await migracionesDe("talento-comunidad"),
        MIGRADOR,
      );
    } catch (e) {
      codigo = ((e as Error).cause as { code?: unknown } | undefined)?.code;
    } finally {
      await vacia.close();
    }
    assert.strictEqual(codigo, "CV149");
  }, 120_000);

  it("BD-05: si un rol que hereda la aplicación ya tenía TEMPORARY con su nombre, la migración frena con CV149", async () => {
    const vacia = await baseVacia();
    let codigo: unknown;
    try {
      await crearMigrador(vacia);
      const todas = await migracionesDe("talento-comunidad");
      const mia = "20261223090000_nada_antes_que_pg_catalog.sql";
      await aplicarMigraciones(
        (sql) => vacia.exec(sql),
        todas.filter((m) => m.nombre < mia),
        MIGRADOR,
      );
      await vacia.exec(`
        create role prueba_entrada login;
        grant coddvisor_app to prueba_entrada;
        grant temporary on database ${await nombreDeLaBase(vacia)} to prueba_entrada;
      `);
      await aplicarMigraciones(
        (sql) => vacia.exec(sql),
        todas.filter((m) => m.nombre >= mia),
        MIGRADOR,
      );
    } catch (e) {
      codigo = ((e as Error).cause as { code?: unknown } | undefined)?.code;
    } finally {
      await vacia.close();
    }
    assert.strictEqual(codigo, "CV149");
  }, 120_000);
});

async function nombreDeLaBase(base: PGlite = db): Promise<string> {
  const r = await base.query<{ n: string }>("select quote_ident(current_database()) as n");
  return r.rows[0]?.n as string;
}
