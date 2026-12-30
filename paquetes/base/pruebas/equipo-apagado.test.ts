// R44, T3 (RF-TAL-52): los valores de la lista del equipo son datos, qué roles
// se ofrecen al invitar también, y todo nace apagado: ningún rol suma a nadie
// hasta la solicitud que lo enciende.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import type { Base } from "../publico.ts";
import { baseMigrada } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

describe("R44: lo que viene de fábrica", () => {
  it("RF-TAL-52, RNF-CFG-01: los días que vale, el tope del día y las filas de cada lista están en identidad.regla", async () => {
    const { rows } = await db.query(
      "select clave, valor from identidad.regla where clave like '%al_equipo%' or clave like '%del_equipo' and clave like 'identidad.filas%' order by clave",
    );
    assert.deepStrictEqual(rows, [
      { clave: "identidad.dias_de_la_invitacion_al_equipo", valor: 7 },
      { clave: "identidad.filas_de_las_listas_del_equipo", valor: 10 },
      { clave: "identidad.filas_del_historial_del_equipo", valor: 20 },
      { clave: "identidad.invitaciones_al_equipo_por_dia", valor: 10 },
    ]);
  });

  it("RF-TAL-52: se ofrecen los tres roles de Talento: cada uno tiene ya una pantalla que ver", async () => {
    const { rows } = await db.query(
      "select codigo from control.rol_del_equipo where es_ofrecible_al_invitar order by orden",
    );
    assert.deepStrictEqual(rows, [
      { codigo: "solo_cifras" },
      { codigo: "revisor" },
      { codigo: "administrador" },
    ]);
  });

  it.each(["talento-comunidad", "gestion"] satisfies Base[])(
    "RF-TAL-52: nace apagada: ningún rol tiene sumar_al_equipo, en la base %s",
    async (base) => {
      const suya = base === "talento-comunidad" ? db : await baseMigrada(base);
      try {
        const { rows } = await suya.query(
          "select rol_codigo from control.parte_del_rol_del_equipo where parte = 'sumar_al_equipo'",
        );
        assert.deepStrictEqual(rows, []);
        const dice = await suya.query<{ c: string }>(
          "select pg_catalog.col_description('control.parte_del_rol_del_equipo'::regclass, 2) as c",
        );
        assert.include(dice.rows[0]?.c, "sumar_al_equipo", "el catálogo dice qué parte es");
      } finally {
        if (suya !== db) await suya.close();
      }
    },
  );
});
