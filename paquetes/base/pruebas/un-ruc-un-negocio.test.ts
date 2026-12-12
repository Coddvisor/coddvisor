// R10, solicitud 4 (T18): un RUC, un negocio (RF-TAL-02, RF-NEG-03). Con un
// identificador tributario que ya tiene un negocio activo en su país, otra
// cuenta no abre nada y recibe CV095. La base lo hace cumplir con un índice
// único, que no mira la seguridad por fila: de otro negocio solo se sabe que
// existe.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (texto: string) => createHash("sha256").update(texto).digest("hex");

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
});
afterAll(async () => {
  await db.close();
});

const ABRIR =
  "select identidad.abrir_negocio($1, 'Bodega', $2, $3, 'Local', 'Calle 1', 'Distrito', 'XA-01', 'UTC') as n";

/** Abre un negocio como una cuenta nueva y devuelve el código de error, o null. */
async function abrir(identificador: string, pais = "XA"): Promise<string | null> {
  const cuenta = await cuentaDePrueba(db);
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
    const codigo = await codigoDeError(db, ABRIR, [crypto.randomUUID(), identificador, pais]);
    await db.exec(codigo === null ? "commit" : "rollback");
    return codigo;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

const negociosCon = async (identificador: string) =>
  Number(
    (
      await db.query<{ n: string }>(
        "select count(*) as n from nucleo.empresa where identificador_tributario = $1",
        [identificador],
      )
    ).rows[0]?.n,
  );

describe("RF-TAL-02 y RF-NEG-03: un RUC, un negocio", () => {
  it("RF-NEG-03: con un RUC que ya tiene negocio activo en el país, otra cuenta no abre nada y recibe CV095", async () => {
    const ruc = `ruc-${crypto.randomUUID()}`;
    assert.isNull(await abrir(ruc));
    assert.equal(await abrir(ruc), "CV095");
    assert.equal(await negociosCon(ruc), 1);
  });

  it("RF-TAL-02: el mismo identificador en otro país sí abre", async () => {
    const ruc = `ruc-${crypto.randomUUID()}`;
    assert.isNull(await abrir(ruc));
    assert.isNull(await abrir(ruc, "XB"));
  });

  it("RF-TAL-02: si la empresa del primero ya no está activa, el RUC queda libre", async () => {
    const ruc = `ruc-${crypto.randomUUID()}`;
    assert.isNull(await abrir(ruc));
    await db.query(
      "update nucleo.empresa set estado = 'eliminado' where identificador_tributario = $1",
      [ruc],
    );
    assert.isNull(await abrir(ruc));
  });
});
