// Controles de la prueba de salida de olvidar (RF-TAL-16): las revisiones de
// salida-olvidar.test.ts (restosDe, en salida.ts) encuentran un resto que
// olvidar dejara por un error. Cada caso olvida a una persona, comprueba que
// no queda nada, deja a propósito un resto dentro de una transacción que se
// deshace y exige que las revisiones lo hallen.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, beforeEach, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  conPlan,
  hastaLaEntrevista,
  huellaDeInvitacion,
  invitar,
  marcasDe,
  type Postulante,
  postulante,
  restosDe,
  sha256,
} from "./salida.ts";
import {
  avisoVisible,
  type Equipo,
  enPersona,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 120_000);
afterAll(async () => {
  await db.close();
});

let p: Postulante;
let marcas: string[];
let invitador: Negocio;
beforeEach(async () => {
  p = await postulante(db);
  const a = await negocioNuevo(db);
  const avisoA = await avisoVisible(db, a, t);
  const conA = await hastaLaEntrevista(db, a, avisoA, p);
  invitador = await negocioNuevo(db);
  await conPlan(db, invitador);
  await invitar(db, invitador, p.correo);
  marcas = [
    ...marcasDe(p, conA.mensaje),
    sha256(p.correo),
    sha256(conA.mensaje),
    await huellaDeInvitacion(db, p.correo, invitador),
  ];
  await enPersona(db, p.cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
  // Olvidar de verdad no deja nada: el punto de partida es limpio.
  assert.deepEqual(await restosDe(db, p.cuenta, marcas), []);
}, 120_000);

/** Deja el resto con sql dentro de una transacción, corre las revisiones y lo deshace. */
async function conResto(sql: string, params: unknown[]): Promise<string[]> {
  await db.exec("begin");
  try {
    const q = await db.query(sql, params);
    assert.lengthOf(q.rows, 1, "el resto quedó puesto");
    return await restosDe(db, p.cuenta, marcas);
  } finally {
    await db.exec("rollback");
  }
}

describe("RF-TAL-16: las revisiones de olvidar hallan un resto puesto a propósito", () => {
  it("RF-TAL-16: un resumen sin sal de su correo en control.olvido.resumen es resto: esa columna guarda solo el de su cuenta", async () => {
    const restos = await conResto(
      "insert into control.olvido (id, tipo, resumen, olvidado_en) values (gen_random_uuid(), 'cuenta', $1, now()) returning 1",
      [sha256(p.correo)],
    );
    assert.include(restos, `control.olvido.resumen: ${sha256(p.correo)}`);
  });

  it("RF-TAL-16: la huella de la invitación firmada todavía con su correo es resto", async () => {
    const huella = await huellaDeInvitacion(db, p.correo, invitador);
    const restos = await conResto(
      `update identidad.operacion o set huella = $2
        where o.tenant_id = $1 and o.tipo = 'invitar' returning 1`,
      [invitador.negocio, huella],
    );
    assert.include(restos, `identidad.operacion.huella: ${huella}`);
  });
});
