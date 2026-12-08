// La octava clase, persona (02, «Las siete clases»; cambio del 6-dic-2026):
// lo que es de una persona y no de un negocio. Su seguridad por fila está
// forzada por la cuenta que abre el portero; la aplicación solo la lee; la
// base pone sus sellos; su id no cambia y su cuenta solo se vacía; nada se borra.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  baseMigrada,
  codigoDeError,
  comoRol,
  comoSuperusuario,
  cuentaDePrueba,
  enTransaccion,
} from "./apoyo.ts";
import { LLAVE, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

/** Una tabla de la persona, creada como la crearía un módulo. */
async function tablaDeNotas(columnas = ""): Promise<void> {
  await db.exec(`
    create schema prueba;
    grant usage on schema prueba to coddvisor_app, coddvisor_libros;
    create table prueba.nota (
      id uuid not null,
      cuenta_id uuid,
      texto text,
      ${columnas}
      creado_en timestamptz not null,
      actualizado_en timestamptz not null,
      version integer not null,
      constraint nota_pkey primary key (id)
    );
    select nucleo.preparar_tabla('prueba.nota', 'persona');
  `);
}

const abrirPersona = (cuenta: string) =>
  db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);

describe("RF-TAL-09: la clase persona en el registro y en preparar_tabla", () => {
  it("RF-TAL-09: el registro acepta la clase persona, y las tablas de la persona de empleo la tienen", async () => {
    const r = await db.query<{ t: string }>(
      "select esquema || '.' || tabla as t from nucleo.tabla_registrada where clase = 'persona' order by 1",
    );
    assert.deepStrictEqual(
      r.rows.map((f) => f.t),
      [
        "empleo.bloqueo",
        "empleo.celular_visto",
        "empleo.entrevista",
        "empleo.mensaje",
        "empleo.operacion_de_persona",
        "empleo.perfil_postulante",
        "empleo.postulacion",
        "empleo.postulacion_evento",
        "empleo.silencio",
      ],
    );
  });

  it("RF-TAL-09: deja la seguridad por fila forzada, por la cuenta, y la aplicación solo lee", async () => {
    await enTransaccion(db, async () => {
      await tablaDeNotas();
      const r = await db.query<{
        rls: boolean;
        forzada: boolean;
        politicas: string[];
        app: string;
        libros: string;
      }>(
        `select c.relrowsecurity as rls, c.relforcerowsecurity as forzada,
                array(select polname::text from pg_policy where polrelid = c.oid) as politicas,
                array_to_string(array(select privilege_type from information_schema.role_table_grants
                  where table_schema = 'prueba' and table_name = 'nota' and grantee = 'coddvisor_app' order by 1), ',') as app,
                array_to_string(array(select privilege_type from information_schema.role_table_grants
                  where table_schema = 'prueba' and table_name = 'nota' and grantee = 'coddvisor_libros' order by 1), ',') as libros
         from pg_class c where c.oid = 'prueba.nota'::regclass`,
      );
      assert.deepStrictEqual(r.rows[0], {
        rls: true,
        forzada: true,
        politicas: ["aislamiento"],
        app: "SELECT",
        libros: "",
      });
    });
  });

  it("RF-TAL-09: una persona ve solo lo suyo; otra persona y un negocio abierto no ven nada", async () => {
    await enTransaccion(db, async () => {
      await tablaDeNotas();
      const a = await cuentaDePrueba(db);
      const b = await cuentaDePrueba(db);
      await db.query(
        "insert into prueba.nota (id, cuenta_id, texto) values (gen_random_uuid(), $1, 'de A'), (gen_random_uuid(), $2, 'de B')",
        [a, b],
      );
      await comoRol(db, "coddvisor_app");
      const ver = async () =>
        (await db.query<{ texto: string }>("select texto from prueba.nota order by 1")).rows.map(
          (f) => f.texto,
        );
      assert.deepStrictEqual(await ver(), [], "sin cuenta abierta se ve algo");
      await abrirPersona(a);
      assert.deepStrictEqual(await ver(), ["de A"]);
      await abrirPersona(b);
      assert.deepStrictEqual(await ver(), ["de B"]);
      assert.strictEqual(
        await codigoDeError(db, "update prueba.nota set texto = 'cambiado'"),
        "42501",
        "la aplicación escribe en una tabla de la persona",
      );
      assert.strictEqual(
        await codigoDeError(
          db,
          "insert into prueba.nota (id, cuenta_id, texto) values (gen_random_uuid(), $1, 'x')",
          [b],
        ),
        "42501",
      );
    });
  });

  it("RF-TAL-16: la base pone los sellos, el id no cambia, la cuenta solo se vacía y nada se borra", async () => {
    await enTransaccion(db, async () => {
      await tablaDeNotas();
      const a = await cuentaDePrueba(db);
      const id = crypto.randomUUID();
      await db.query(
        "insert into prueba.nota (id, cuenta_id, texto, version, creado_en) values ($1, $2, 'x', 40, '2000-01-01')",
        [id, a],
      );
      const antes = (
        await db.query<{ version: number; viejo: boolean }>(
          "select version, creado_en < '2001-01-01' as viejo from prueba.nota",
        )
      ).rows[0];
      assert.deepStrictEqual(antes, { version: 1, viejo: false });
      await db.exec("update prueba.nota set texto = 'y', version = 90");
      assert.strictEqual(
        (await db.query<{ v: number }>("select version as v from prueba.nota")).rows[0]?.v,
        2,
      );
      assert.strictEqual(
        await codigoDeError(db, "update prueba.nota set id = gen_random_uuid()"),
        "CV001",
      );
      assert.strictEqual(
        await codigoDeError(db, "update prueba.nota set cuenta_id = $1", [
          await cuentaDePrueba(db),
        ]),
        "CV001",
        "la fila pasó a otra cuenta",
      );
      assert.strictEqual(await codigoDeError(db, "update prueba.nota set cuenta_id = null"), null);
      assert.strictEqual(
        await codigoDeError(db, "update prueba.nota set cuenta_id = $1", [a]),
        "CV001",
        "una fila vaciada volvió a tener cuenta",
      );
      assert.strictEqual(await codigoDeError(db, "delete from prueba.nota"), "CV033");
      assert.strictEqual(await codigoDeError(db, "truncate prueba.nota"), "CV033");
    });
  });

  it("RF-TAL-09: frena una tabla de la persona con tenant_id, con otra clave o sin sus columnas", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.con_negocio (tenant_id uuid not null, id uuid not null, cuenta_id uuid,
          creado_en timestamptz not null, actualizado_en timestamptz not null, version integer not null,
          constraint con_negocio_pkey primary key (tenant_id, id));
        create table prueba.otra_clave (id uuid not null, cuenta_id uuid not null,
          creado_en timestamptz not null, actualizado_en timestamptz not null, version integer not null,
          constraint otra_clave_pkey primary key (cuenta_id, id));
        create table prueba.sin_cuenta (id uuid not null,
          creado_en timestamptz not null, actualizado_en timestamptz not null, version integer not null,
          constraint sin_cuenta_pkey primary key (id));
        create table prueba.sin_sellos (id uuid not null, cuenta_id uuid,
          constraint sin_sellos_pkey primary key (id));
      `);
      const preparar = (t: string) =>
        codigoDeError(db, `select nucleo.preparar_tabla('prueba.${t}', 'persona')`);
      assert.strictEqual(await preparar("con_negocio"), "CV029");
      assert.strictEqual(await preparar("otra_clave"), "CV030");
      assert.strictEqual(await preparar("sin_cuenta"), "CV031");
      assert.strictEqual(await preparar("sin_sellos"), "CV031");
    });
  });

  it("RF-TAL-09: las demás clases siguen como estaban", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`
        create schema prueba;
        create table prueba.cosa (tenant_id uuid not null, id uuid not null,
          creado_en timestamptz not null, creado_por uuid, actualizado_en timestamptz not null,
          actualizado_por uuid, version integer not null, constraint cosa_pkey primary key (tenant_id, id));
      `);
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_tabla('prueba.cosa', 'negocio')"),
        null,
      );
      await comoSuperusuario(db);
      const r = await db.query<{ q: string }>(
        "select pg_get_expr(polqual, polrelid) as q from pg_policy where polrelid = 'prueba.cosa'::regclass",
      );
      assert.strictEqual(
        r.rows[0]?.q,
        "(tenant_id = ( SELECT nucleo.tenant_actual() AS tenant_actual))",
      );
    });
  });
});
