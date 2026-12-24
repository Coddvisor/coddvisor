// R50 de Talento (RF-TAL-06, RF-TAL-25): el portero firma qué partes del panel
// del equipo abrió. Con el código de la app, todas; con una entrada reciente con
// Google, solo las de control.entrada_sin_codigo, mientras esa regla rija. Corre
// con PGlite y la aplicación como coddvisor_app.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { type Equipo, enEquipo, equipo, LLAVE, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

/** Una puerta por parte del panel, como las llama el servidor. */
const PUERTAS = {
  cifras: "select empleo.equipo_ve('cifras')",
  cola: "select * from empleo.cola_del_equipo(10)",
  quienes: "select empleo.quienes_ven_el_panel()",
  anotado: "select empleo.lo_anotado(null, 10)",
} as const;
type Puerta = keyof typeof PUERTAS;

/** Qué puertas abren con lo que haya abierto en esta transacción; las demás dan CV052. */
async function abiertas(): Promise<Puerta[]> {
  const si: Puerta[] = [];
  for (const [puerta, sql] of Object.entries(PUERTAS) as [Puerta, string][]) {
    const codigo = await codigoDeError(db, sql);
    if (codigo === null) si.push(puerta);
    else assert.equal(codigo, "CV052", puerta);
  }
  return si;
}

const FIRMA = "coddvisor.equipo_partes";
const leerFirma = async () =>
  (await db.query<{ v: string }>("select current_setting($1, true) as v", [FIRMA])).rows[0]
    ?.v as string;
const escribirFirma = (v: string) => db.query("select set_config($1, $2, true)", [FIRMA, v]);

describe("RF-TAL-25: el portero firma las partes que abre", () => {
  let administra: Equipo;
  beforeAll(async () => {
    administra = await equipo(db, "administrador");
  });

  it("RF-TAL-25: con el código, quien administra abre todas las partes de su rol", async () => {
    assert.deepEqual(await enEquipo(db, administra, abiertas), [
      "cifras",
      "cola",
      "quienes",
      "anotado",
    ]);
  });

  it("RF-TAL-25: una firma cambiada a mano no abre ninguna parte", async () => {
    await enEquipo(db, administra, async () => {
      const buena = await leerFirma();
      const partes = buena.split("|");
      assert.equal(partes[0], administra.cuenta);
      const cambiadas = {
        "sin firma": "",
        "otras partes": buena.replace("|*|", "|cola|"),
        "otra cuenta": buena.replace(administra.cuenta, crypto.randomUUID()),
        "sin su final": partes.slice(0, -1).join("|"),
        "escrita a mano": `${administra.cuenta}|equipo_partes|*|yo|firma`,
      };
      for (const [cual, valor] of Object.entries(cambiadas)) {
        assert.notEqual(valor, buena, cual);
        await escribirFirma(valor);
        assert.deepEqual(await abiertas(), [], cual);
      }
      await escribirFirma(buena);
      assert.lengthOf(await abiertas(), 4, "la firma del portero volvió a su lugar");
    });
  });

  it("RF-TAL-25: la firma de una transacción no abre nada en otra", async () => {
    const vieja = await enEquipo(db, administra, leerFirma);
    await enEquipo(db, administra, async () => {
      await escribirFirma(vieja);
      assert.deepEqual(await abiertas(), []);
    });
  });

  it("RF-TAL-25: la firma de otra persona no abre nada, aunque sea de esta transacción", async () => {
    const otra = await equipo(db, "administrador");
    await enEquipo(db, otra, async () => {
      const ajena = await leerFirma();
      await db.query("select portero.abrir_equipo($1, $2, $3)", [
        LLAVE,
        administra.cuenta,
        administra.sesion,
      ]);
      await escribirFirma(ajena);
      assert.deepEqual(await abiertas(), []);
    });
  });

  it("BD-14: la aplicación no firma partes, ni pregunta qué abre una entrada", async () => {
    await enEquipo(db, administra, async () => {
      for (const sql of [
        "select nucleo.firmar_partes_del_equipo(gen_random_uuid(), true, '{}')",
        "select nucleo.partes_abiertas_del_equipo()",
        "select identidad.partes_de_la_entrada(gen_random_uuid(), gen_random_uuid(), 'talento')",
      ])
        assert.equal(await codigoDeError(db, sql), "42501", sql);
    });
  });
});
