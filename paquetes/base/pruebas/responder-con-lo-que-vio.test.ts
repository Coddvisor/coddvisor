// RF-TAL-14: desde Me interesa, responder cancela la entrevista vigente. Quien
// responde manda la entrevista que vio, con su versión, o que no vio ninguna:
// si cambió desde entonces (otra persona del equipo la propuso, la persona la
// aceptó o la canceló), no se responde ni se cancela nada (CV076).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  aceptar,
  type Caso,
  type EntrevistaVista,
  type Equipo,
  enNegocio,
  enPersona,
  entrevista,
  entrevistaALaVista,
  equipo,
  leer,
  postulacionCon,
  proponer,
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

const RESPONDER = "select empleo.responder($1, $2, 'esta_vez_no', 'otra_persona', $3, $4, $5)";

/** La versión de la postulación y la entrevista que ve quien abre la ficha ahora. */
const abrir = (c: Caso) =>
  enNegocio(db, c.g, async () => ({
    version: (await leer(db, [c.id]))[0]?.version,
    vista: await entrevistaALaVista(db, c.id),
  }));

const responderCon = (
  c: Caso,
  version: number | undefined,
  vista: EntrevistaVista | null,
  op: string = crypto.randomUUID(),
) =>
  enNegocio(db, c.g, () =>
    codigoDeError(db, RESPONDER, [op, c.id, version, vista?.id ?? null, vista?.version ?? null]),
  );

const situacionDe = async (id: string) =>
  (
    await db.query<{ s: string }>("select situacion as s from empleo.postulacion where id = $1", [
      id,
    ])
  ).rows[0]?.s;

const cancelar = (c: Caso, e: string, version: number) =>
  enNegocio(db, c.g, () =>
    db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, $3)", [
      crypto.randomUUID(),
      e,
      version,
    ]),
  );

describe("RF-TAL-14: responder no cancela una entrevista que quien responde no vio", () => {
  it("RF-TAL-14: si otra persona del equipo la propuso después, no se responde y la entrevista sigue (CV076)", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    const antes = await abrir(c);
    assert.isNull(antes.vista);
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const op = crypto.randomUUID();
    assert.strictEqual(await responderCon(c, antes.version, null, op), "CV076");
    assert.strictEqual((await entrevista(db, e)).situacion, "propuesta");
    assert.strictEqual(await situacionDe(c.id), "me_interesa");

    // Vista la entrevista, el mismo op_id sirve: el rechazo no dejó nada anotado.
    const ahora = await abrir(c);
    assert.isNull(await responderCon(c, ahora.version, ahora.vista, op));
    assert.strictEqual((await entrevista(db, e)).situacion, "cancelada");
    assert.strictEqual(await situacionDe(c.id), "esta_vez_no");
  });

  it("RF-TAL-14: si la persona la aceptó después de verla propuesta, no se responde ni cuenta como cancelación (CV076)", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const antes = await abrir(c);
    await enPersona(db, c.cuenta, () => aceptar(db, e));
    assert.strictEqual(await responderCon(c, antes.version, antes.vista), "CV076");
    assert.strictEqual((await entrevista(db, e)).situacion, "aceptada");
    const contadas = await db.query<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where entrevista_id = $1",
      [e],
    );
    assert.strictEqual(contadas.rows[0]?.n, 0);
  });

  it("RF-TAL-14: si la persona la canceló después de verla, no se responde (CV076)", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const antes = await abrir(c);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.cancelar_mi_entrevista($1, $2, $3)", [
        crypto.randomUUID(),
        e,
        antes.vista?.version,
      ]),
    );
    assert.strictEqual(await responderCon(c, antes.version, antes.vista), "CV076");
    assert.strictEqual(await situacionDe(c.id), "me_interesa");
  });

  it("RF-TAL-14: con otra entrevista en lugar de la que vio, no se responde (CV076)", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    const antes = await abrir(c);
    await cancelar(c, e, antes.vista?.version ?? 0);
    assert.strictEqual(await responderCon(c, antes.version, antes.vista), "CV076", "ya no hay");
    const otra = await enNegocio(db, c.g, () => proponer(db, c.id));
    assert.strictEqual(await responderCon(c, antes.version, antes.vista), "CV076", "es otra");
    assert.strictEqual((await entrevista(db, otra)).situacion, "propuesta");
    assert.strictEqual(await situacionDe(c.id), "me_interesa");
  });

  it("RF-TAL-12: repetida con el mismo op_id, responde lo de la primera vez aunque la entrevista ya no esté", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    await enNegocio(db, c.g, () => proponer(db, c.id));
    const { version, vista } = await abrir(c);
    const op = crypto.randomUUID();
    assert.isNull(await responderCon(c, version, vista, op));
    assert.isNull(await responderCon(c, version, vista, op));
    assert.strictEqual(await situacionDe(c.id), "esta_vez_no");
  });
});
