// RF-TAL-64 (R57, T3 a T5): cómo se sale de Mi gente. Retirarse, bloquear, pedir que la
// olviden, que el equipo retire el aviso o que se borre el local la sacan en la misma
// transacción, sin su nombre y sin decir por qué.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { aceptarla, comoEsta, guardarEnMiGente, llamar, NOMBRE, preguntar } from "./mi-gente.ts";
import {
  avisoVisible,
  bloquear,
  type Caso,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  postulacionCon,
  postularComo,
  responder,
  resumen,
  retirarAviso,
  retirarse,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

const FUERA = { situacion: "fuera", nombre: null, cuenta: true, postulacion: true };
const olvidar = (cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
/** Una vuelta del trabajo de cada noche, con su rol, sin recorrer los perfiles. */
async function vuelta(): Promise<Record<string, number>> {
  await db.exec("begin");
  try {
    await db.exec("set local role coddvisor_trabajos");
    const { rows } = await db.query<{ v: Record<string, number> }>(
      "select empleo.trabajo_anonimizar_vencidos(100, null, false) as v",
    );
    await db.exec("commit");
    return rows[0]?.v as Record<string, number>;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Una persona en la lista, con un llamado a otro aviso del mismo local. */
async function enLaLista(): Promise<Caso & { gente: string; otro: string }> {
  const c = await postulacionCon(db, t, "para_la_proxima");
  const otro = await avisoVisible(db, c.g, t);
  const gente = await guardarEnMiGente(db, c);
  await llamar(db, gente, otro);
  return { ...c, gente, otro };
}

describe("RF-TAL-64: salir de Mi gente", () => {
  it("RF-TAL-64, RF-TAL-13: retirarse, bloquear y que el equipo retire el aviso la dejan igual: fuera y sin nombre", async () => {
    const [a, b, c] = [await enLaLista(), await enLaLista(), await enLaLista()];
    assert.deepStrictEqual(await comoEsta(db, a.gente), {
      situacion: "guardada",
      nombre: NOMBRE,
      cuenta: true,
      postulacion: true,
      llamados: ["pendiente"],
    });
    await retirarse(db, a.cuenta, a.id);
    await bloquear(db, b.cuenta, b.id);
    await retirarAviso(db, t, c.aviso);
    for (const x of [a, b, c])
      assert.deepStrictEqual(await comoEsta(db, x.gente), { ...FUERA, llamados: ["fuera"] });
    // Cada salida se anota una vez, sin decir cuál fue.
    const { rows } = await db.query(
      "select resumen, tipo, como_quedo from control.acceso_retirado where tipo = 'mi_gente' order by resumen",
    );
    assert.sameDeepMembers(
      rows,
      [a, b, c].map((x) => ({ resumen: resumen(x.gente), tipo: "mi_gente", como_quedo: "fuera" })),
    );
  });

  it("RF-TAL-64: también a quien todavía no respondió", async () => {
    const c = await postulacionCon(db, t, "para_la_proxima");
    const id = await preguntar(db, c);
    await retirarse(db, c.cuenta, c.id);
    assert.deepStrictEqual(await comoEsta(db, id), { ...FUERA, llamados: [] });
  });

  it("RF-TAL-64: retirar otra postulación al mismo negocio no la saca; bloquear desde cualquiera, sí", async () => {
    const a = await enLaLista();
    const suya = await postularComo(db, a.cuenta, a.otro);
    await retirarse(db, a.cuenta, suya);
    assert.deepInclude(await comoEsta(db, a.gente), { situacion: "guardada", nombre: NOMBRE });
    const tercero = await avisoVisible(db, a.g, t);
    await bloquear(db, a.cuenta, await postularComo(db, a.cuenta, tercero));
    assert.deepInclude(await comoEsta(db, a.gente), FUERA);
  });

  it("RF-TAL-64, RF-TAL-13: bloquear la saca de los dos locales de ese negocio", async () => {
    const a = await enLaLista();
    const [local] = (
      await db.query<{ id: string }>(
        `insert into nucleo.establecimiento
           select (jsonb_populate_record(e, jsonb_build_object('id', nucleo.uuid_nuevo(), 'nombre', 'Otro local', 'codigo', 'X2'))).*
             from nucleo.establecimiento e where e.id = $1 returning id`,
        [a.g.local],
      )
    ).rows;
    const enElOtro = { ...a.g, local: local?.id as string };
    const aviso = await avisoVisible(db, enElOtro, t);
    const suya = await postularComo(db, a.cuenta, aviso);
    const otra = await guardarEnMiGente(db, { g: enElOtro, id: suya });
    await bloquear(db, a.cuenta, a.id);
    for (const id of [a.gente, otra]) assert.deepInclude(await comoEsta(db, id), FUERA);
  });

  it("RF-TAL-64, RF-TAL-09: quitar de su lista una postulación que ya se leía cerrada también la saca", async () => {
    const c = await postulacionCon(db, t, null);
    const id = await guardarEnMiGente(db, c);
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '10 days' where id = $1",
      [c.aviso],
    );
    await retirarse(db, c.cuenta, c.id);
    assert.deepInclude(await comoEsta(db, id), FUERA);
  });

  it("RF-TAL-64: retirar el aviso saca solo a quien llegó por él", async () => {
    const a = await enLaLista();
    const otra = await postulacionCon(db, t, "para_la_proxima");
    const suya = await guardarEnMiGente(db, otra);
    // Retiran el aviso al que la invitaron, no el suyo: sigue en la lista.
    await retirarAviso(db, t, a.otro);
    assert.deepInclude(await comoEsta(db, a.gente), { situacion: "guardada" });
    await retirarAviso(db, t, a.aviso);
    assert.deepInclude(await comoEsta(db, a.gente), FUERA);
    assert.deepInclude(await comoEsta(db, suya), { situacion: "guardada" });
  });

  it("RF-TAL-64, RF-TAL-16: olvidarla no deja su cuenta ni su nombre", async () => {
    const a = await enLaLista();
    await olvidar(a.cuenta);
    assert.deepInclude(await comoEsta(db, a.gente), {
      situacion: "olvidada",
      nombre: null,
      cuenta: false,
      postulacion: false,
      llamados: [],
    });
    const { rows } = await db.query(
      `select 1 from empleo.mi_gente where cuenta_id = $1 union all select 1 from empleo.llamado where cuenta_id = $1`,
      [a.cuenta],
    );
    assert.deepStrictEqual(rows, []);
  });

  it("RF-TAL-64, RF-TAL-16: al borrar la dirección, la lista del local se va con él", async () => {
    const a = await enLaLista();
    await olvidar(a.g.cuenta);
    await enNegocio(db, a.g, () =>
      db.query("select identidad.olvidar_locales(gen_random_uuid()) as n"),
    );
    assert.deepInclude(await comoEsta(db, a.gente), { ...FUERA, llamados: ["fuera"] });
  });
});

describe("RF-TAL-20, RF-TAL-64: el trabajo de cada noche", () => {
  it("RF-TAL-20, RF-TAL-64: vence la pregunta y el permiso a su fecha, y otra vuelta no cambia nada", async () => {
    const [sinResponder, vencida, alDia] = [
      await postulacionCon(db, t, "para_la_proxima"),
      await postulacionCon(db, t, "para_la_proxima"),
      await postulacionCon(db, t, "para_la_proxima"),
    ];
    const ids = [
      await preguntar(db, sinResponder, 31),
      await preguntar(db, vencida, 400),
      await guardarEnMiGente(db, alDia),
    ] as const;
    await aceptarla(db, ids[1], 13);
    assert.strictEqual((await vuelta()).gente, 2);
    assert.deepInclude(await comoEsta(db, ids[0]), { situacion: "vencida", nombre: null });
    assert.deepInclude(await comoEsta(db, ids[1]), { situacion: "vencida", nombre: null });
    assert.deepInclude(await comoEsta(db, ids[2]), { situacion: "guardada", nombre: NOMBRE });
    assert.strictEqual((await vuelta()).gente, 0);
  });

  it("RF-TAL-20, RF-TAL-64: vaciada su postulación, quien renovó sigue con su nombre, y a quien salió no le queda la cuenta", async () => {
    const [sigue, salio] = [await enLaLista(), await enLaLista()];
    // Salió de la lista sin retirar su postulación.
    await db.query("select empleo.sacar_de_mi_gente(array[$1::uuid])", [salio.gente]);
    for (const x of [sigue, salio])
      await db.query(
        "update empleo.aviso_publicado set publicado_en = now() - interval '900 days', vence_en = now() - interval '800 days' where id = $1",
        [x.aviso],
      );
    assert.isAtLeast((await vuelta()).postulaciones as number, 2);
    assert.deepStrictEqual(await comoEsta(db, sigue.gente), {
      situacion: "guardada",
      nombre: NOMBRE,
      cuenta: true,
      postulacion: false,
      llamados: ["pendiente"],
    });
    assert.deepInclude(await comoEsta(db, salio.gente), { situacion: "olvidada", cuenta: false });
    // Cuando también sale, no queda nada que la ligue a ese negocio.
    await db.query("select empleo.sacar_de_mi_gente(array[$1::uuid])", [sigue.gente]);
    assert.strictEqual((await vuelta()).gente, 1);
    assert.deepInclude(await comoEsta(db, sigue.gente), { situacion: "olvidada", cuenta: false });
  });

  it("RF-TAL-20, RF-TAL-64: a quién se invitó a un aviso se vacía con ese aviso", async () => {
    const a = await enLaLista();
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '900 days', vence_en = now() - interval '800 days' where id = $1",
      [a.otro],
    );
    await vuelta();
    assert.deepStrictEqual(await comoEsta(db, a.gente), {
      situacion: "guardada",
      nombre: NOMBRE,
      cuenta: true,
      postulacion: true,
      llamados: [],
    });
  });

  it("RF-TAL-64: responder no toca la lista de otra persona", async () => {
    const a = await enLaLista();
    const otra = await postulacionCon(db, t, null);
    await enNegocio(db, otra.g, () => responder(db, otra.id, "me_interesa"));
    assert.deepInclude(await comoEsta(db, a.gente), { situacion: "guardada" });
  });
});
