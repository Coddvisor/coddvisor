// R9, T23 (RF-TAL-04): quién llega al padrón. Las tablas no las lee nadie de la
// aplicación; preguntar por un RUC lo hacen la aplicación y los trabajos, por
// una función; y el rol de la carga, coddvisor_padron, solo carga.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarCatalogo } from "../publico.ts";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { cargar, sembrarPaisDePrueba, situacion } from "./padron-apoyo.ts";

const CARGA = [
  "empleo.padron_publicar_razones_sociales",
  "nucleo.padron_anotar_carga",
  "nucleo.padron_anotar_razones_sociales",
  "nucleo.padron_huellas",
  "nucleo.padron_identificadores_con_negocio",
  "nucleo.padron_subir",
  "nucleo.padron_tomar_la_carga",
];
const TABLAS = ["control.padron_bloque", "control.padron_carga"];

describe("RF-TAL-04: los permisos del padrón", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarPaisDePrueba(db);
  });
  afterAll(async () => {
    await db.close();
  });

  function como<T>(rol: string, fn: () => Promise<T>): Promise<T> {
    return enTransaccion(db, async () => {
      await db.exec(`set local role ${rol}`);
      return fn();
    });
  }

  it.each(["coddvisor_app", "coddvisor_libros", "coddvisor_trabajos", "coddvisor_padron"])(
    "%s no toca las tablas del padrón",
    (rol) =>
      como(rol, async () => {
        for (const tabla of TABLAS) {
          assert.strictEqual(await codigoDeError(db, `select * from ${tabla}`), "42501", tabla);
          assert.strictEqual(
            await codigoDeError(db, `update ${tabla} set estado = 'inactivo'`),
            "42501",
            tabla,
          );
        }
      }),
  );

  it.each(["coddvisor_app", "coddvisor_trabajos"])("%s pregunta por un RUC y no carga", (rol) =>
    como(rol, async () => {
      assert.isNull(await situacion(db, "20", 1));
      assert.strictEqual(
        await codigoDeError(db, "select * from nucleo.padron_tomar_la_carga('XA')"),
        "42501",
      );
      assert.strictEqual(
        await codigoDeError(
          db,
          "select nucleo.padron_subir('XA', array['20'], array[0], ''::bytea)",
        ),
        "42501",
      );
    }),
  );

  it("coddvisor_libros no pregunta por un RUC", () =>
    como("coddvisor_libros", async () => {
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.situacion_en_padron('XA', '20', 1)"),
        "42501",
      );
    }));

  it("coddvisor_padron ejecuta las funciones de la carga y ninguna otra", async () => {
    const r = await db.query<{ f: string }>(
      `select n.nspname || '.' || p.proname as f
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname not in ('pg_catalog', 'information_schema', 'extensions')
          and has_schema_privilege('coddvisor_padron', n.oid, 'USAGE')
          and has_function_privilege('coddvisor_padron', p.oid, 'EXECUTE')
        order by 1`,
    );
    assert.deepStrictEqual(
      r.rows.map((x) => x.f),
      CARGA,
    );
  });

  it("coddvisor_padron no tiene permiso sobre ninguna tabla", async () => {
    const r = await db.query<{ t: string }>(
      `select n.nspname || '.' || c.relname as t
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where c.relkind in ('r', 'p', 'v', 'm')
          and n.nspname not in ('pg_catalog', 'information_schema', 'extensions')
          and has_schema_privilege('coddvisor_padron', n.oid, 'USAGE')
          and has_table_privilege('coddvisor_padron', c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')`,
    );
    assert.deepStrictEqual(r.rows, []);
  });

  it("lo que carga coddvisor_padron lo lee la aplicación", () =>
    enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_padron");
      await cargar(db, [["20", 7, 1]]);
      await db.exec("set local role coddvisor_app");
      assert.strictEqual(await situacion(db, "20", 7), 1);
    }));

  it.each([
    "grant coddvisor_padron to coddvisor_app",
    "grant coddvisor_app to coddvisor_padron",
    "grant coddvisor_padron to coddvisor_libros",
    "grant coddvisor_padron to coddvisor_trabajos",
    "grant select, update on control.padron_bloque to coddvisor_padron",
  ])("el verificador señala «%s»", (sql) =>
    enTransaccion(db, async () => {
      const consultar = async <F>(q: string) => (await db.query<F>(q)).rows;
      assert.deepStrictEqual(
        await revisarCatalogo(consultar, "talento-comunidad"),
        [],
        "antes del cambio",
      );
      await db.exec(sql);
      assert.isNotEmpty(await revisarCatalogo(consultar, "talento-comunidad"));
    }),
  );
});
