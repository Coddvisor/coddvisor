// Lo que leyó y decidió el equipo de Coddvisor (R13 de Talento, RF-TAL-25 y
// RF-TAL-06): cada decisión queda anotada con quién, cuándo y qué, y nadie la
// cambia ni la borra; mirar las cifras no anota nada; y pasados los años de la
// política, lo anotado y el caso dicen qué y cuándo, sin quién. Plan:
// arquitectura/talento/rondas/r13-el-panel-del-equipo. La lista de negocios,
// que también se anota, se prueba con su puerta (T19).
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  equipo,
  LLAVE,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let lucia: Equipo;
let g: Negocio;
let caso: string;

/** El caso de la cola del primer aviso de un negocio. */
async function casoDelAviso(aviso: string): Promise<string> {
  const r = await db.query<{ id: string }>(
    "select id from control.revision_del_equipo where aviso_id = $1",
    [aviso],
  );
  return r.rows[0]?.id as string;
}

/** Corre el trabajo que vacía lo vencido hasta que no quede nada, con el rol de los trabajos. */
async function vaciarLoVencido(): Promise<void> {
  let cursor: string | null = null;
  for (let i = 0; i < 20; i++) {
    await db.exec("begin");
    try {
      await db.exec("set local role coddvisor_trabajos");
      const v = (
        await db.query<{ r: Record<string, number | string | null> }>(
          "select empleo.trabajo_anonimizar_vencidos(500, $1) as r",
          [cursor],
        )
      ).rows[0]?.r as Record<string, number | string | null>;
      await db.exec("commit");
      cursor = (v.cursor as string | null) ?? null;
      const hecho = Object.entries(v)
        .filter(([k]) => k !== "cursor")
        .every(([, n]) => n === 0);
      if (hecho && !cursor) return;
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
  }
}

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  lucia = await equipo(db);
  g = await negocioNuevo(db);
  // El primer aviso entra a la cola y Lucía lo aprueba (avisoVisible lo resuelve).
  const aviso = await avisoVisible(db, g, lucia);
  caso = await casoDelAviso(aviso);
});

afterAll(async () => {
  await db?.close();
});

describe("lo que leyó y decidió el equipo", () => {
  it("RF-TAL-25: aprobar deja quién, cuándo y qué, y nadie lo cambia ni lo borra", async () => {
    const r = await db.query<{ id: string; cuenta_id: string; creado_en: Date }>(
      "select id, cuenta_id, creado_en from control.lectura_del_equipo where revision_id = $1 and puerta = 'decision'",
      [caso],
    );
    assert.lengthOf(r.rows, 1, "la decisión no quedó anotada");
    const fila = r.rows[0];
    assert.equal(fila?.cuenta_id, lucia.cuenta);
    assert.instanceOf(fila?.creado_en, Date);
    await db.exec("begin");
    try {
      assert.isNotNull(
        await codigoDeError(
          db,
          "update control.lectura_del_equipo set puerta = 'cola' where id = $1",
          [fila?.id],
        ),
        "lo anotado cambió",
      );
      assert.isNotNull(
        await codigoDeError(
          db,
          "update control.lectura_del_equipo set cuenta_id = gen_random_uuid() where id = $1",
          [fila?.id],
        ),
        "lo anotado cambió de persona",
      );
      assert.isNotNull(
        await codigoDeError(db, "delete from control.lectura_del_equipo where id = $1", [fila?.id]),
        "lo anotado se borró",
      );
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-06: abrir un caso queda anotado", async () => {
    const antes = await db.query<{ n: number }>(
      "select count(*)::int as n from control.lectura_del_equipo where revision_id = $1 and puerta = 'caso'",
      [caso],
    );
    await enEquipo(db, lucia, () => db.query("select empleo.leer_caso($1)", [caso]));
    const despues = await db.query<{ n: number }>(
      "select count(*)::int as n from control.lectura_del_equipo where revision_id = $1 and puerta = 'caso'",
      [caso],
    );
    assert.equal(despues.rows[0]?.n, (antes.rows[0]?.n ?? 0) + 1);
  });

  it("RF-TAL-25: mirar las cifras no anota nada", async () => {
    const contar = async () =>
      (await db.query<{ n: number }>("select count(*)::int as n from control.lectura_del_equipo"))
        .rows[0]?.n;
    const antes = await contar();
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_equipo($1, $2, $3)", [
        LLAVE,
        lucia.cuenta,
        lucia.sesion,
      ]);
      await comoSuperusuario(db);
      await db.query("select identidad.equipo_puede('cifras')");
    } finally {
      await db.exec("rollback");
    }
    assert.equal(await contar(), antes);
  });

  it("RF-TAL-25: pasados los años de la política, lo anotado y el caso dicen qué y cuándo, sin quién", async () => {
    const filas = async () =>
      (
        await db.query<{ n: number; con_nombre: number }>(
          "select count(*)::int as n, count(cuenta_id)::int as con_nombre from control.lectura_del_equipo",
        )
      ).rows[0];
    const antes = await filas();
    // Con la política en 0 años, todo lo anotado ya pasó su plazo.
    await db.query(
      "insert into empleo.politica (id, pais_codigo, clave, vigente_desde, valor, fuente) values (gen_random_uuid(), null, 'talento.anios_con_nombre_en_lo_anotado', current_date, 0, 'prueba')",
    );
    await vaciarLoVencido();
    const despues = await filas();
    assert.equal(despues?.n, antes?.n, "una anotación se borró");
    assert.equal(despues?.con_nombre, 0, "lo anotado sigue diciendo quién");
    const sellos = await db.query<{ n: number }>(
      "select count(*)::int as n from control.lectura_del_equipo where creado_por is not null or actualizado_por is not null",
    );
    assert.equal(sellos.rows[0]?.n, 0, "un sello de lo anotado repite quién");
    const r = await db.query<{
      situacion: string;
      resuelto_por: string | null;
      resuelto_en: Date | null;
      actualizado_por: string | null;
    }>(
      "select situacion, resuelto_por, resuelto_en, actualizado_por from control.revision_del_equipo where id = $1",
      [caso],
    );
    assert.equal(r.rows[0]?.situacion, "aprobada");
    assert.isNull(r.rows[0]?.resuelto_por, "el caso sigue diciendo quién lo resolvió");
    assert.instanceOf(r.rows[0]?.resuelto_en, Date, "el caso perdió cuándo se resolvió");
    assert.notEqual(
      r.rows[0]?.actualizado_por,
      lucia.cuenta,
      "el sello del caso sigue diciendo quién",
    );
    // Una segunda corrida no encuentra nada más que vaciar.
    await vaciarLoVencido();
    assert.equal((await filas())?.n, antes?.n);
  });

  it("RF-TAL-25: un caso que perdió quién lo resolvió no lo recupera", async () => {
    await db.exec("begin");
    try {
      assert.equal(
        await codigoDeError(
          db,
          "update control.revision_del_equipo set resuelto_por = $1 where id = $2",
          [lucia.cuenta, caso],
        ),
        "CV002",
      );
    } finally {
      await db.exec("rollback");
    }
  });
});
