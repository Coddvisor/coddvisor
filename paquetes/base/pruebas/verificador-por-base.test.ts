// Un verificador por base (plan del paso 7, D8). Sus listas cerradas
// (APERTURAS_SIN_NEGOCIO, CONTROL_QUE_APUNTA_FUERA y la del plano de control)
// se exigen solo en la base donde la lista de destinos dice que existe lo que
// nombran. Sin eso, la base del ERP da 7 faltas falsas: las puertas y las
// claves de Talento, que ella no tiene.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { NOMBRES_DE_BASES } from "../bases.ts";
import { revisarCatalogo } from "../verificador.ts";
import { baseMigrada, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";

for (const base of NOMBRES_DE_BASES) {
  describe(`BD-16: el verificador en la base ${base} (D8)`, () => {
    let db: PGlite;
    beforeAll(async () => {
      db = await baseMigrada(base);
    });
    afterAll(async () => {
      await db?.close();
    });

    it("da cero faltas", async () => {
      assert.deepStrictEqual(
        await revisarCatalogo(async (sql) => (await db.query(sql)).rows as never[], base),
        [],
      );
    });
  });
}

describe("BD-16: en la base pública se siguen exigiendo sus listas (D8)", () => {
  let db: PGlite;
  const consultar = async <T>(sql: string) => (await db.query<T>(sql)).rows;
  beforeAll(async () => {
    db = await baseMigrada("talento-comunidad");
  });
  afterAll(async () => {
    await db?.close();
  });

  it("una clave de la lista que ya no existe es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "alter table control.postulacion_vista drop constraint postulacion_vista_postulacion_fkey",
      );
      assert.include(
        await revisarCatalogo(consultar, "talento-comunidad"),
        "control.postulacion_vista.postulacion_vista_postulacion_fkey: está en CONTROL_QUE_APUNTA_FUERA del verificador y la clave ya no existe; se quita de la lista",
      );
    });
  });

  it("una puerta de la lista que ya no abre sin negocio es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec("drop function empleo.cifras_de_talento");
      assert.include(
        await revisarCatalogo(consultar, "talento-comunidad"),
        "empleo.cifras_de_talento: está en APERTURAS_SIN_NEGOCIO del verificador y ya no abre la puerta sin negocio; se quita de la lista",
      );
    });
  });
});

describe("BD-16: en la base del ERP, lo de Talento no está en la lista cerrada (D8)", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada("gestion");
  });
  afterAll(async () => {
    await db?.close();
  });

  it("una tabla de control con el nombre de una de Talento es una falta", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, MIGRADOR);
      await db.exec(`
        create table control.lectura_del_equipo (
          id uuid not null,
          creado_en timestamptz not null default pg_catalog.now(),
          constraint lectura_del_equipo_pkey primary key (id)
        );
        comment on table control.lectura_del_equipo is 'Prueba.';
        comment on column control.lectura_del_equipo.id is 'Prueba.';
        comment on column control.lectura_del_equipo.creado_en is 'Prueba.';
        select nucleo.preparar_tabla('control.lectura_del_equipo', 'control');`);
      const faltas = await revisarCatalogo(
        async (sql) => (await db.query(sql)).rows as never[],
        "gestion",
      );
      assert.include(
        faltas,
        "control.lectura_del_equipo: es de clase control y no figura en la lista cerrada del plano de control (BD-16)",
      );
    });
  });
});
