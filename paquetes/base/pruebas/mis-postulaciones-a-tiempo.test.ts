// R30, T2 (RF-TAL-09): en la lista de sus postulaciones, sin abrir ninguna, la
// persona ve su entrevista vigente con su hora y su huso, si lo último lo
// escribió el negocio, y qué va primero.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import {
  aceptar,
  bloquear,
  type Caso,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  postulacionCon,
  proponer,
  responder,
  retirarAviso,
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

interface Fila {
  entrevista_situacion: string | null;
  entrevista_en: Date | null;
  entrevista_zona_horaria: string | null;
  ultimo_mensaje_de: string | null;
  lo_primero: string | null;
}
const fila = (c: Caso) =>
  enPersona(db, c.cuenta, async () => {
    const r = await db.query<Fila>(
      `select entrevista_situacion, entrevista_en, entrevista_zona_horaria, ultimo_mensaje_de, lo_primero
         from empleo.mis_postulaciones(null, 50) where id = $1`,
      [c.id],
    );
    assert.isDefined(r.rows[0], "la postulación no sale en su lista");
    return r.rows[0] as Fila;
  });
const NADA: Fila = {
  entrevista_situacion: null,
  entrevista_en: null,
  entrevista_zona_horaria: null,
  ultimo_mensaje_de: null,
  lo_primero: null,
};

const propuesta = (c: Caso, dias = 1) =>
  enNegocio(db, c.g, () => proponer(db, c.id, enDias(dias), "10:00"));
const escribeElNegocio = (c: Caso) =>
  enNegocio(db, c.g, () =>
    db.query("select empleo.escribir_mensaje_del_negocio($1, $2, 'Hola')", [op(), c.id]),
  );
const escribeLaPersona = (c: Caso) =>
  enPersona(db, c.cuenta, () =>
    db.query("select empleo.escribir_mi_mensaje($1, $2, 'Hola')", [op(), c.id]),
  );
const silenciar = (c: Caso, si: boolean) =>
  enPersona(db, c.cuenta, () =>
    db.query("select empleo.silenciar_conversacion($1, $2, $3)", [op(), c.id, si]),
  );
/** Corre la hora de la entrevista al pasado, sin pasar por una puerta. */
const yaPaso = (id: string) =>
  db.query(
    "update empleo.entrevista set inicia_en = now() - interval '1 hour', propuesta_en = now() - interval '2 days' where id = $1",
    [id],
  );

describe("RF-TAL-09: la entrevista en la lista de la persona", () => {
  it("RF-TAL-09: la propuesta y la aceptada se ven con su huso", async () => {
    const c = await postulacionCon(db, t);
    assert.deepEqual(await fila(c), NADA, "control: sin entrevista ni mensajes, nada");
    await db.query(
      "update nucleo.establecimiento set zona_horaria = 'America/Lima' where id = $1",
      [c.g.local],
    );
    const id = await propuesta(c);
    // Las 10:00 de Lima son las 15:00 UTC: la hora es la del local, no la del teléfono.
    const lista = await fila(c);
    assert.deepEqual(lista, {
      ...NADA,
      entrevista_situacion: "propuesta",
      entrevista_en: new Date(`${enDias(1)}T15:00:00Z`),
      entrevista_zona_horaria: "America/Lima",
      lo_primero: "responder_entrevista",
    });
    await enPersona(db, c.cuenta, () => aceptar(db, id));
    assert.deepEqual(await fila(c), {
      ...lista,
      entrevista_situacion: "aceptada",
      lo_primero: "ir_a_la_entrevista",
    });
  });

  it("RF-TAL-09: la cancelada por cualquiera de los dos lados y la de hora pasada no se marcan", async () => {
    const porElNegocio = await postulacionCon(db, t);
    const a = await propuesta(porElNegocio);
    await enNegocio(db, porElNegocio.g, () =>
      db.query("select empleo.cancelar_entrevista_del_negocio($1, $2, 1)", [op(), a]),
    );
    assert.deepEqual(await fila(porElNegocio), NADA);

    const porLaPersona = await postulacionCon(db, t);
    const b = await propuesta(porLaPersona);
    await enPersona(db, porLaPersona.cuenta, () =>
      db.query("select empleo.cancelar_mi_entrevista($1, $2, 1)", [op(), b]),
    );
    assert.deepEqual(await fila(porLaPersona), NADA);

    const pasada = await postulacionCon(db, t);
    await yaPaso(await propuesta(pasada));
    assert.deepEqual(await fila(pasada), NADA, "una propuesta pasada ya no se acepta");

    const aceptadaPasada = await postulacionCon(db, t);
    const d = await propuesta(aceptadaPasada);
    await enPersona(db, aceptadaPasada.cuenta, () => aceptar(db, d));
    await yaPaso(d);
    assert.deepEqual(await fila(aceptadaPasada), NADA, "una aceptada pasada ya se realizó");
  });

  it("RF-TAL-09: cancelada una y propuesta otra, se ve la nueva", async () => {
    const c = await postulacionCon(db, t);
    const a = await propuesta(c);
    await enPersona(db, c.cuenta, () =>
      db.query("select empleo.cancelar_mi_entrevista($1, $2, 1)", [op(), a]),
    );
    await propuesta(c, 2);
    const f = await fila(c);
    assert.strictEqual(f.entrevista_situacion, "propuesta");
    assert.deepEqual(f.entrevista_en?.toISOString().slice(0, 10), enDias(2));
  });
});

const anotarRuc = (c: Caso, situacion: string) =>
  enNegocio(db, c.g, () =>
    db.query(
      `select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e
         where e.tenant_id = nucleo.tenant_actual()), $1, false, 'prueba', clock_timestamp())`,
      [situacion],
    ),
  );

describe("RF-TAL-09 y RF-TAL-04: con el proceso detenido, no se pide responder", () => {
  it("RF-TAL-09 y RF-TAL-11: con el RUC no habido, de baja o que no existe no dice que responda, y al volver sí", async () => {
    // Un negocio aparte: su RUC detenido no alcanza a los demás casos.
    const c = await postulacionCon(db, await equipo(db));
    await propuesta(c);
    for (const situacion of ["no_habido", "de_baja", "no_existe"]) {
      await anotarRuc(c, situacion);
      const f = await fila(c);
      assert.strictEqual(f.entrevista_situacion, "propuesta", "control: sigue propuesta");
      assert.isNull(f.lo_primero, `pide responder con el RUC ${situacion}`);
    }
    await anotarRuc(c, "activo_y_habido");
    assert.strictEqual((await fila(c)).lo_primero, "responder_entrevista");
  });

  it("RF-TAL-09 y RF-TAL-11: detenido y con un mensaje del negocio, lo primero es leerlo", async () => {
    const c = await postulacionCon(db, await equipo(db));
    await escribeElNegocio(c);
    await propuesta(c);
    await anotarRuc(c, "no_habido");
    assert.strictEqual((await fila(c)).lo_primero, "leer_mensaje");
  });
});

describe("RF-TAL-09: el último mensaje en la lista de la persona", () => {
  it("RF-TAL-09: dice quién escribió lo último, y solo lo del negocio va primero", async () => {
    const c = await postulacionCon(db, t);
    await escribeElNegocio(c);
    assert.deepEqual(await fila(c), {
      ...NADA,
      ultimo_mensaje_de: "negocio",
      lo_primero: "leer_mensaje",
    });
    await escribeLaPersona(c);
    assert.deepEqual(await fila(c), { ...NADA, ultimo_mensaje_de: "persona" });
  });

  it("RF-TAL-09 y RF-TAL-13: silenciada, no marca mensajes y sí la entrevista; con las notificaciones de vuelta, los marca", async () => {
    const c = await postulacionCon(db, t);
    await escribeElNegocio(c);
    await silenciar(c, true);
    assert.deepEqual(await fila(c), NADA);
    await propuesta(c);
    const f = await fila(c);
    assert.strictEqual(f.lo_primero, "responder_entrevista");
    assert.isNull(f.ultimo_mensaje_de);
    await silenciar(c, false);
    assert.strictEqual((await fila(c)).ultimo_mensaje_de, "negocio");
  });

  it("RF-TAL-09, RF-TAL-13 y RF-TAL-17: con el negocio bloqueado o el aviso retirado por el equipo, nada que responder", async () => {
    const bloqueado = await postulacionCon(db, t);
    await escribeElNegocio(bloqueado);
    await propuesta(bloqueado);
    await bloquear(db, bloqueado.cuenta, bloqueado.id);
    assert.deepEqual(await fila(bloqueado), NADA);

    const retirado = await postulacionCon(db, t);
    await escribeElNegocio(retirado);
    await propuesta(retirado);
    await retirarAviso(db, t, retirado.aviso);
    assert.deepEqual(await fila(retirado), NADA, "ya no puede responder ese mensaje");
  });

  it("RF-TAL-09 y RF-TAL-13: cerrada la conversación con otra respuesta, no marca el mensaje", async () => {
    const c = await postulacionCon(db, t);
    await escribeElNegocio(c);
    await enNegocio(db, c.g, () => responder(db, c.id, "para_la_proxima"));
    assert.deepEqual(await fila(c), NADA);
  });
});

describe("RF-TAL-09: qué dice primero", () => {
  it("RF-TAL-09: con entrevista y mensaje, dice la entrevista; aceptada, el mensaje del negocio va antes", async () => {
    const c = await postulacionCon(db, t);
    await escribeElNegocio(c);
    const id = await propuesta(c);
    const f = await fila(c);
    assert.deepEqual([f.ultimo_mensaje_de, f.lo_primero], ["negocio", "responder_entrevista"]);
    await enPersona(db, c.cuenta, () => aceptar(db, id));
    assert.strictEqual((await fila(c)).lo_primero, "leer_mensaje");
    await escribeLaPersona(c);
    assert.strictEqual((await fila(c)).lo_primero, "ir_a_la_entrevista");
  });

  it("RF-TAL-09 y RNF-SEG-01: leer la zona del local no deja abierto al negocio, y cada una ve lo suyo", async () => {
    const mio = await postulacionCon(db, t);
    await propuesta(mio);
    const ajeno = await postulacionCon(db, t);
    await propuesta(ajeno);
    await enPersona(db, mio.cuenta, async () => {
      const lista = await db.query<{ id: string }>(
        "select id from empleo.mis_postulaciones(null, 50)",
      );
      assert.deepEqual(
        lista.rows.map((f) => f.id),
        [mio.id],
      );
      const r = await db.query<{ n: string | null; c: string }>(
        "select nucleo.tenant_actual() as n, nucleo.cuenta_actual() as c",
      );
      assert.deepEqual(r.rows[0], { n: null, c: mio.cuenta });
      assert.lengthOf((await db.query("select 1 from empleo.aviso")).rows, 0);
    });
  });
});
