// R47 de Talento, T7 a T12 (RF-TAL-55, RNF-PRI-06): entrar con el correo y un
// código, en la base. La tabla guarda huellas y nunca el correo, el código ni la
// dirección de internet; las puertas piden, comprueban y resuelven un código, y lo
// que ya no hace falta se vacía. Los números salen de identidad.regla. Las carreras
// de verdad están en aplicaciones/servidor/pruebas/carreras/codigos-a-la-vez.test.ts.
import { createHash, createHmac } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const correoNuevo = () => `rosa-${crypto.randomUUID()}@example.com`;
const conexionNueva = () => sha(crypto.randomUUID());
const LLAVE_DEL_CODIGO = crypto.randomUUID();
/** El resumen de un código como lo hace el servidor: con su llave y el id de la fila. */
const resumenDe = (id: string, codigo: string) =>
  createHmac("sha256", LLAVE_DEL_CODIGO).update(`${id}|${codigo}`).digest("hex");
const BIEN = "482913";
const MAL = "111111";

/** Una sola fila, como el dueño de la base. */
const una = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0] as T;

/** Las columnas de la tabla, con su comentario. */
const columnas = async () =>
  (
    await db.query<{ c: string; dice: string }>(
      `select a.attname as c, coalesce(col_description(a.attrelid, a.attnum), '') as dice
         from pg_attribute a where a.attrelid = 'control.codigo_de_entrada'::regclass
          and a.attnum > 0 and not a.attisdropped order by a.attname`,
    )
  ).rows;

describe("RF-TAL-55, RNF-PRI-06: lo que guarda un código", () => {
  it("RF-TAL-55: no tiene dónde guardar el correo, el código ni la dirección", async () => {
    assert.deepEqual(
      (await columnas()).map((x) => x.c),
      [
        "acertado_en",
        "acertado_vence_en",
        "actualizado_en",
        "actualizado_por",
        "creado_en",
        "creado_por",
        "entrada_op_id",
        "envio",
        "estado",
        "huella_de_la_conexion",
        "huella_del_correo",
        "id",
        "intentos_fallidos",
        "op_id",
        "para",
        "pedido_en",
        "resumen_del_codigo",
        "sesion_id",
        "situacion",
        "ultimo_error_op_id",
        "vaciado_en",
        "vence_en",
        "version",
      ],
    );
    // Donde va una huella no entra otra cosa.
    const id = crypto.randomUUID();
    const valores = {
      correo: sha("correo"),
      conexion: sha("conexion"),
      codigo: resumenDe(id, BIEN),
    };
    const anotar = (v: typeof valores) =>
      codigoDeError(
        db,
        `insert into control.codigo_de_entrada (id, op_id, huella_del_correo, huella_de_la_conexion, resumen_del_codigo, pedido_en, vence_en)
          values ($1, gen_random_uuid(), $2, $3, $4, now(), now() + interval '10 minutes')`,
        [id, v.correo, v.conexion, v.codigo],
      );
    await enTransaccion(db, async () => {
      assert.equal(await anotar({ ...valores, correo: "rosa@example.com" }), "23514");
      assert.equal(await anotar({ ...valores, conexion: "190.12.34.56" }), "23514");
      assert.equal(await anotar({ ...valores, codigo: BIEN }), "23514");
      assert.isNull(await anotar(valores));
    });
  });

  it("RNF-PRI-06: las dos huellas y el resumen están marcados, sin resúmenes de la base", async () => {
    const marcas = Object.fromEntries((await columnas()).map((x) => [x.c, x.dice]));
    assert.match(marcas.huella_del_correo ?? "", /^\[personal\]/);
    assert.match(marcas.huella_de_la_conexion ?? "", /^\[personal\]/);
    assert.match(marcas.resumen_del_codigo ?? "", /^\[sensible\]/);
  });

  it("RF-TAL-55: la aplicación no la lee ni la escribe, y Better Auth y los trabajos tampoco", async () => {
    for (const rol of ["coddvisor_app", "coddvisor_autenticacion", "coddvisor_trabajos"])
      await enTransaccion(db, async () => {
        await db.exec(`set local role ${rol}`);
        for (const sql of [
          "select 1 from control.codigo_de_entrada",
          "insert into control.codigo_de_entrada (id) values (gen_random_uuid())",
          "update control.codigo_de_entrada set estado = 'eliminado'",
        ])
          assert.equal(await codigoDeError(db, sql), "42501", `${rol}: ${sql}`);
      });
  });

  it("RF-TAL-55: sus números son datos de identidad.regla", async () => {
    const r = await db.query<{ clave: string; valor: number }>(
      "select clave, valor from identidad.regla where clave like '%codigo%' or clave = 'identidad.minutos_para_decir_el_nombre' order by clave",
    );
    assert.deepEqual(Object.fromEntries(r.rows.map((x) => [x.clave, x.valor])), {
      "identidad.cifras_del_codigo": 6,
      "identidad.codigos_por_conexion_al_dia": 500,
      "identidad.codigos_por_conexion_por_hora": 100,
      "identidad.codigos_por_correo_al_dia": 10,
      "identidad.codigos_por_correo_por_hora": 5,
      "identidad.dias_para_vaciar_un_codigo": 30,
      "identidad.intentos_del_codigo": 5,
      "identidad.minutos_del_codigo": 10,
      "identidad.minutos_para_decir_el_nombre": 10,
      "identidad.segundos_entre_codigos": 60,
    });
  });
});
