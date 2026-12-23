// R41, T1 a T3 (RF-TAL-49, RF-TAL-21): quienes postulan a un aviso, agrupados por lo que el negocio ya
// les respondió. La etapa se calcula en un solo lugar, y de ahí salen la lista y las cantidades. Todo lo que
// entrega algo se llama con el rol de la aplicación y el negocio abierto por el portero, como el servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  aceptar,
  avisoVisible,
  type Equipo,
  enNegocio,
  enPersona,
  entrevista,
  equipo,
  leer,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  proponer,
  responder,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
}, 180_000);
afterAll(async () => {
  await db.close();
});

const op = () => crypto.randomUUID();

/** Un negocio con un aviso y tantas personas que postularon a él, de la más antigua a la más reciente. */
async function conPostulaciones(cuantas: number) {
  const g = await negocioNuevo(db);
  const aviso = await avisoVisible(db, g, t);
  const personas: { cuenta: string; id: string }[] = [];
  for (let i = 0; i < cuantas; i++) {
    const cuenta = await personaConPerfil(db);
    personas.push({ cuenta, id: await postularComo(db, cuenta, aviso) });
  }
  return { g, aviso, personas };
}
type ConPostulaciones = Awaited<ReturnType<typeof conPostulaciones>>;
const persona = (c: ConPostulaciones, i: number) => {
  const p = c.personas[i];
  assert.isDefined(p);
  return p as { cuenta: string; id: string };
};

/** El negocio abre la postulación y la responde. */
const daElToque = (g: Negocio, id: string, toque: string) =>
  enNegocio(db, g, async () => {
    await leer(db, [id]);
    await responder(db, id, toque, toque === "esta_vez_no" ? "otra_persona" : null);
  });
const propone = (g: Negocio, id: string) => enNegocio(db, g, () => proponer(db, id));
const cancela = async (g: Negocio, e: string) => {
  const { version } = await entrevista(db, e);
  await enNegocio(db, g, () =>
    db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [op(), e, version]),
  );
};
/** La hora de una entrevista aceptada ya pasó: se lee realizada. */
const yaPaso = (e: string) =>
  db.query(
    `update empleo.entrevista set propuesta_en = now() - interval '3 days', aceptada_en = now() - interval '2 days',
       inicia_en = now() - interval '1 hour' where id = $1`,
    [e],
  );

/** La etapa de cada postulación del aviso, leída sin puertas. */
async function etapas(c: ConPostulaciones): Promise<Record<string, string>> {
  const r = await db.query<{ id: string; etapa: string }>(
    "select id, etapa from empleo.postulaciones_con_etapa($1, $2, null, null, null, null)",
    [c.g.negocio, c.aviso],
  );
  return Object.fromEntries(r.rows.map((f) => [f.id, f.etapa]));
}

describe("RF-TAL-49: cada postulación está en una sola etapa", () => {
  it("RF-TAL-49 y RF-TAL-21: toda situación que el negocio puede ver tiene su etapa, y lo que no ve, ninguna", async () => {
    // Las situaciones salen de la regla de la tabla: una nueva sin etapa falla aquí, no esconde a nadie.
    const regla = await db.query<{ d: string }>(
      `select pg_get_constraintdef(oid) as d from pg_constraint
        where conrelid = 'empleo.postulacion'::regclass and conname = 'postulacion_situacion_valida'`,
    );
    const situaciones = [...(regla.rows[0]?.d ?? "").matchAll(/'([a-z_]+)'::text/g)].map(
      (m) => m[1],
    );
    assert.isAbove(situaciones.length, 5);
    const r = await db.query<{ s: string; e: string | null }>(
      "select s, empleo.etapa_de_postulacion(s, null) as e from unnest($1::text[]) s",
      [situaciones],
    );
    assert.deepEqual(Object.fromEntries(r.rows.map((f) => [f.s, f.e])), {
      enviada: "nuevos",
      me_interesa: "me_interesan",
      para_la_proxima: "para_la_proxima",
      esta_vez_no: "esta_vez_no",
      aviso_cerrado: "cerradas",
      aviso_vencido: "cerradas",
      retirada: null,
      olvidada: null,
    });
    const codigo = await enTransaccion(db, () =>
      codigoDeError(db, "select empleo.etapa_de_postulacion('una_nueva', null)"),
    );
    assert.strictEqual(codigo, "20000");
  });

  it("RF-TAL-49: cada respuesta del negocio lleva a su etapa, y sin respuesta es nueva aunque ya la abriera", async () => {
    const c = await conPostulaciones(5);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await daElToque(c.g, persona(c, 1).id, "para_la_proxima");
    await daElToque(c.g, persona(c, 2).id, "esta_vez_no");
    await enNegocio(db, c.g, () => leer(db, [persona(c, 3).id]));
    assert.deepEqual(await etapas(c), {
      [persona(c, 0).id]: "me_interesan",
      [persona(c, 1).id]: "para_la_proxima",
      [persona(c, 2).id]: "esta_vez_no",
      [persona(c, 3).id]: "nuevos",
      [persona(c, 4).id]: "nuevos",
    });
  });

  it("RF-TAL-49 y RF-TAL-14: con la entrevista propuesta, aceptada o realizada está en Entrevista; cancelada, vuelve a Me interesan", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    const etapa = async () => (await etapas(c))[p.id];
    await daElToque(c.g, p.id, "me_interesa");
    const primera = await propone(c.g, p.id);
    assert.strictEqual(await etapa(), "entrevista", "propuesta");
    await enPersona(db, p.cuenta, () => aceptar(db, primera));
    assert.strictEqual(await etapa(), "entrevista", "aceptada");
    await yaPaso(primera);
    assert.strictEqual(await etapa(), "entrevista", "realizada");
    // Manda la última: otra que se cancela la devuelve, aunque la primera se haya realizado.
    const segunda = await propone(c.g, p.id);
    assert.strictEqual(await etapa(), "entrevista", "otra propuesta");
    await cancela(c.g, segunda);
    assert.strictEqual(await etapa(), "me_interesan", "la última, cancelada");
  });

  it("RF-TAL-49 y RF-TAL-12: quien recibió otra respuesta sale de Entrevista", async () => {
    const c = await conPostulaciones(1);
    const p = persona(c, 0);
    await daElToque(c.g, p.id, "me_interesa");
    await propone(c.g, p.id);
    await daElToque(c.g, p.id, "para_la_proxima");
    assert.strictEqual((await etapas(c))[p.id], "para_la_proxima");
  });

  it("RF-TAL-49 y RF-TAL-23: al vencer el aviso, quien esperaba pasa a Cerradas sin ningún trabajo, y los demás siguen donde estaban", async () => {
    const c = await conPostulaciones(3);
    await daElToque(c.g, persona(c, 0).id, "me_interesa");
    await daElToque(c.g, persona(c, 1).id, "para_la_proxima");
    await db.query(
      "update empleo.aviso_publicado set publicado_en = now() - interval '40 days', vence_en = now() - interval '1 minute' where id = $1",
      [c.aviso],
    );
    assert.deepEqual(await etapas(c), {
      [persona(c, 0).id]: "me_interesan",
      [persona(c, 1).id]: "para_la_proxima",
      [persona(c, 2).id]: "cerradas",
    });
  });

  it("RF-TAL-49 y RF-TAL-23: con el aviso en corrección sigue en Nuevos; pasado el plazo, está en Cerradas", async () => {
    const c = await conPostulaciones(1);
    const corregirHasta = (cuando: string) =>
      db.query(
        `update empleo.aviso_publicado set situacion = 'cerrado', publicado_en = now() - interval '2 days',
           corregir_hasta = now() + $2::interval where id = $1`,
        [c.aviso, cuando],
      );
    await corregirHasta("1 day");
    assert.strictEqual((await etapas(c))[persona(c, 0).id], "nuevos");
    await corregirHasta("-1 minute");
    assert.strictEqual((await etapas(c))[persona(c, 0).id], "cerradas");
  });
});
