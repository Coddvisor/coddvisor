// Un paso de la línea de tiempo nombra una entrevista de su misma postulación
// (RNF-SEG-01, RF-TAL-14), nunca la de otra persona ni la de otro negocio.
// Lo encontró la revisión adversaria de R11, y ya pasaba antes: entrevista_id
// tenía solo la clave simple. Ahora la clave es (entrevista_id,
// postulacion_id).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { hastaLaEntrevista, postulante } from "./salida.ts";
import { avisoVisible, equipo, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let a: Negocio;
let b: Negocio;
let deA: { id: string; entrevista: string };
let otraDeA: { id: string; entrevista: string };
let deB: { id: string; entrevista: string };

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t = await equipo(db);
  a = await negocioNuevo(db);
  b = await negocioNuevo(db);
  const avisoA = await avisoVisible(db, a, t);
  const avisoB = await avisoVisible(db, b, t);
  deA = await hastaLaEntrevista(db, a, avisoA, await postulante(db));
  otraDeA = await hastaLaEntrevista(db, a, avisoA, await postulante(db));
  deB = await hastaLaEntrevista(db, b, avisoB, await postulante(db));
}, 180_000);
afterAll(async () => {
  await db.close();
});

/** Un paso de entrevista de la postulación, que la base deja con su negocio y su cuenta. */
const PASO = `insert into empleo.postulacion_evento (id, postulacion_id, hacia, quien, ocurrido_en, entrevista_id)
              values (gen_random_uuid(), $1, 'entrevista_cancelada', 'negocio', now(), $2)`;

describe("RNF-SEG-01: la entrevista de un paso es la de su postulación", () => {
  it("control: un paso con la entrevista de su propia postulación entra", async () => {
    const codigo = await enTransaccion(db, () => codigoDeError(db, PASO, [deA.id, deA.entrevista]));
    assert.isNull(codigo);
  });

  it("RNF-SEG-01: la base rechaza un paso de una postulación a A que nombra una entrevista de B", async () => {
    const codigo = await enTransaccion(db, () => codigoDeError(db, PASO, [deA.id, deB.entrevista]));
    assert.isNotNull(codigo, "la línea de tiempo de A nombra una entrevista de B");
  });

  it("RNF-SEG-01: la base rechaza un paso que nombra la entrevista de otra persona del mismo negocio", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(db, PASO, [deA.id, otraDeA.entrevista]),
    );
    assert.isNotNull(codigo, "la línea de tiempo de una persona nombra la entrevista de otra");
  });
});
