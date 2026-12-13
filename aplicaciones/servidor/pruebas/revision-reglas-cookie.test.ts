// Revisión de las reglas del proyecto sobre «Entrar con Google», solicitud 1
// (03, «Nada fijo»). El tope de cada rol es un dato del catálogo
// identidad.sesion_de_rol, que «lo cambia una migración que aprueba un
// administrador del repositorio». La cookie del sistema dura 31 días, escritos
// en src/sistema.ts como «30 días de tope del vendedor y uno de más»: copia el
// dato en el código. Si una migración sube el tope, la sesión sigue viva en la
// base y la cookie ya se borró en el navegador.

import { baseMigrada } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entradaDelSistema } from "../src/sistema.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
}, 120_000);
afterAll(async () => {
  await db?.close();
});

/** Lo más que puede vivir una sesión del sistema según el catálogo: el tope más largo y el día de más. */
async function minutosDeLaSesionMasLarga(): Promise<number> {
  const r = await db.query<{ m: number }>(
    `select (max(minutos_de_tope) + identidad.regla_de('identidad.minutos_de_mas_al_tope'))::int as m
       from identidad.sesion_de_rol where estado = 'activo'`,
  );
  return r.rows[0]?.m ?? 0;
}

const minutosDeLaCookie = () =>
  (entradaDelSistema({
    GESTION_ORIGEN: "https://sistema.example",
    GESTION_ORIGENES_DE_CONFIANZA: undefined,
  }).diasDeLaCookie ?? 0) *
  24 *
  60;

describe("RF-NEG-13: la cookie del sistema sigue al catálogo de tiempos", () => {
  it("RF-NEG-13: hoy alcanza justo para la sesión más larga del catálogo", async () => {
    expect(minutosDeLaCookie()).toBeGreaterThanOrEqual(await minutosDeLaSesionMasLarga());
  });

  it("RF-NEG-13: si una migración sube el tope del vendedor a 60 días, la cookie lo sigue sin tocar el programa", async () => {
    // Lo que haría la migración que el comentario de la tabla anuncia.
    await db.query(
      "update identidad.sesion_de_rol set minutos_de_tope = 60 * 24 * 60 where rol_codigo = 'vendedor'",
    );
    expect(minutosDeLaCookie()).toBeGreaterThanOrEqual(await minutosDeLaSesionMasLarga());
  });
});
