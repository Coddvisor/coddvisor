// La foto del esquema (BD-15): un archivo por esquema dice cómo queda la base
// después de todas las migraciones, cada tabla con sus reglas y cada función
// en su versión vigente. La escribe `pnpm foto`. Esta prueba falla si alguien
// la edita a mano o si una migración cambia la base y nadie la rehízo.

import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { diferencias, type Foto, fotografiar, leerFoto } from "../foto.ts";
import { ESQUEMAS_DE_PROVEEDOR } from "../verificador.ts";
import { baseMigrada, MIGRADOR } from "./apoyo.ts";

describe("BD-15: la foto del esquema", () => {
  let db: PGlite;
  let actual: Foto;
  beforeAll(async () => {
    db = await baseMigrada();
    actual = await fotografiar(async (sql) => (await db.query(sql)).rows as never[], MIGRADOR);
  });

  it("BD-15: la foto del esquema dice lo mismo que las migraciones", async () => {
    expect(diferencias(await leerFoto(), actual)).toEqual([]);
  });

  it("BD-15: una línea editada a mano en la foto se nota, con su esquema y su línea", () => {
    const [esquema, texto] = [...actual].find(([, t]) => t.includes("\n")) ?? ["", ""];
    const editada = new Map(actual).set(
      esquema,
      texto.replace("\n", "\n-- una línea escrita a mano\n"),
    );
    const lista = diferencias(editada, actual);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toContain(esquema);
    expect(lista[0]).toContain("línea 2");
  });

  it("BD-15: un esquema que falta o que sobra en la foto se nota", () => {
    const [primero] = [...actual.keys()];
    const sinUno = new Map(actual);
    sinUno.delete(primero ?? "");
    const conOtro = new Map(actual).set("inventado", "-- nada\n");
    expect(diferencias(sinUno, actual).join("\n")).toContain(`${primero}: falta en la foto`);
    expect(diferencias(conOtro, actual).join("\n")).toContain("inventado: sobra en la foto");
  });

  it("BD-15: la foto no nombra al rol que migra en las pruebas, ni lleva esquemas de proveedor", () => {
    const todo = [...actual.values()].join("\n");
    expect(todo).not.toContain(MIGRADOR);
    for (const esquema of ESQUEMAS_DE_PROVEEDOR) expect([...actual.keys()]).not.toContain(esquema);
  });
});
