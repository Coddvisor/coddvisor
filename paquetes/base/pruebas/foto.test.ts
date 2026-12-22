// La foto del esquema (BD-15): un archivo por esquema dice cómo queda la base
// después de todas las migraciones, cada tabla con sus reglas y cada función
// en su versión vigente. La escribe `pnpm foto`. Esta prueba falla si alguien
// la edita a mano o si una migración cambia la base y nadie la rehízo.

import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { BASES, NOMBRES_DE_BASES } from "../bases.ts";
import {
  carpetaDeLaFoto,
  diferencias,
  escribirFoto,
  type Foto,
  fotografiar,
  leerFoto,
} from "../foto.ts";
import { ESQUEMAS_DE_PROVEEDOR } from "../verificador.ts";
import { baseMigrada, MIGRADOR } from "./apoyo.ts";

// Una foto por base (plan del paso 7, D6): foto/ la de la base pública,
// foto-gestion/ la del ERP. `pnpm foto` escribe las dos.
for (const base of NOMBRES_DE_BASES) {
  describe(`BD-15: la foto de la base ${base}`, () => {
    let db: PGlite;
    beforeAll(async () => {
      db = await baseMigrada(base);
    });
    afterAll(async () => {
      await db?.close();
    });

    it(`BD-15: ${BASES[base].foto}/ dice lo mismo que las migraciones de la base`, async () => {
      const actual = await fotografiar(
        async (sql) => (await db.query(sql)).rows as never[],
        MIGRADOR,
      );
      expect(diferencias(await leerFoto(carpetaDeLaFoto(base)), actual)).toEqual([]);
    });
  });
}

describe("BD-15: cada foto escribe solo en su carpeta (D6)", () => {
  let raiz: string;
  beforeAll(async () => {
    raiz = `${await mkdtemp(join(tmpdir(), "coddvisor-fotos-"))}/`;
  });
  afterAll(async () => {
    await rm(raiz, { recursive: true, force: true });
  });

  it("escribir la foto de una base no toca la de la otra", async () => {
    const publica: Foto = new Map([
      ["empleo", "-- de Talento\n"],
      ["nucleo", "-- pública\n"],
    ]);
    const erp: Foto = new Map([["nucleo", "-- del ERP\n"]]);
    await escribirFoto(publica, carpetaDeLaFoto("talento-comunidad", raiz));
    await escribirFoto(erp, carpetaDeLaFoto("gestion", raiz));
    // Escribir la del ERP otra vez, que no tiene empleo, no borra el empleo de la pública.
    await escribirFoto(erp, carpetaDeLaFoto("gestion", raiz));
    expect(await leerFoto(carpetaDeLaFoto("talento-comunidad", raiz))).toEqual(publica);
    expect(await leerFoto(carpetaDeLaFoto("gestion", raiz))).toEqual(erp);
    expect((await readdir(raiz)).sort()).toEqual(NOMBRES_DE_BASES.map((b) => BASES[b].foto).sort());
  });
});

describe("BD-15: la foto del esquema", () => {
  let db: PGlite;
  let actual: Foto;
  beforeAll(async () => {
    db = await baseMigrada();
    actual = await fotografiar(async (sql) => (await db.query(sql)).rows as never[], MIGRADOR);
  });
  afterAll(async () => {
    await db?.close();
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
