// Un bloqueo hecho desde una postulación dice el negocio y la cuenta de esa
// postulación (RNF-SEG-01, RF-TAL-13). Lo encontró la revisión adversaria de
// R11: la puerta del negocio lee bloqueo por su negocio_id, y nada lo ataba a
// la postulación. Ahora una clave ata el negocio, un disparador rechaza otra
// cuenta (23514) y la postulación de un bloqueo solo cambia a vacía (CV001).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, enTransaccion, MIGRADOR } from "./apoyo.ts";
import { comoNegocio, postulante } from "./salida.ts";
import {
  avisoVisible,
  enPersona,
  equipo,
  type Negocio,
  negocioNuevo,
  postularComo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let a: Negocio;
let b: Negocio;
/** Una persona que postuló solo a B. */
let deB: { cuenta: string; id: string };
/** Una persona que postuló a A y bloqueó a A desde esa postulación. */
let bloqueoDeA: { cuenta: string; id: string; bloqueo: string };

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  const t = await equipo(db);
  a = await negocioNuevo(db);
  b = await negocioNuevo(db);
  const avisoA = await avisoVisible(db, a, t);
  const avisoB = await avisoVisible(db, b, t);
  const z = await postulante(db);
  deB = { cuenta: z.cuenta, id: await postularComo(db, z.cuenta, avisoB) };
  const w = await postulante(db);
  const idW = await postularComo(db, w.cuenta, avisoA);
  await enPersona(db, w.cuenta, () =>
    db.query("select empleo.bloquear_negocio(gen_random_uuid(), $1)", [idW]),
  );
  const bloqueo = (
    await db.query<{ id: string }>("select id from empleo.bloqueo where postulacion_id = $1", [idW])
  ).rows[0]?.id as string;
  bloqueoDeA = { cuenta: w.cuenta, id: idW, bloqueo };

  // Una puerta de prueba como las de verdad (dueño coddvisor_puertas_empleo):
  // abre la puerta del negocio firmado y anota un bloqueo de su negocio.
  await db.exec(`set role ${MIGRADOR}`);
  try {
    await db.exec(`
      create function empleo.prueba_anotar_bloqueo(p_cuenta uuid, p_postulacion uuid) returns uuid
      language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
      declare
        v_id uuid := nucleo.uuid_nuevo();
      begin
        perform nucleo.abrir_puerta('empleo.prueba_anotar_bloqueo');
        insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
          values (v_id, p_cuenta, nucleo.tenant_actual(), p_postulacion, pg_catalog.now());
        perform nucleo.cerrar_puerta();
        return v_id;
      end $$`);
    await db.query("select nucleo.preparar_puerta($1::regprocedure)", [
      "empleo.prueba_anotar_bloqueo(uuid,uuid)",
    ]);
  } finally {
    await db.exec("reset role");
  }
  await db.exec(
    "grant execute on function empleo.prueba_anotar_bloqueo(uuid,uuid) to coddvisor_app",
  );
}, 180_000);
afterAll(async () => {
  await db.close();
});

describe("RNF-SEG-01: un bloqueo dice el negocio y la cuenta de su postulación", () => {
  it("control: el bloqueo que deja bloquear_negocio dice el negocio de su postulación", async () => {
    const f = await db.query<{ negocio_id: string }>(
      "select negocio_id from empleo.bloqueo where id = $1",
      [bloqueoDeA.bloqueo],
    );
    assert.strictEqual(f.rows[0]?.negocio_id, a.negocio);
  });

  it("RNF-SEG-01: la base rechaza un bloqueo de A que cuelga de una postulación a B", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(
        db,
        `insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
           values (gen_random_uuid(), $1, $2, $3, now())`,
        [deB.cuenta, a.negocio, deB.id],
      ),
    );
    assert.isNotNull(codigo, "la base aceptó un bloqueo de A colgado de una postulación a B");
  });

  it("RNF-SEG-01: la base rechaza mover un bloqueo de A a una postulación a B", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(db, "update empleo.bloqueo set postulacion_id = $2 where id = $1", [
        bloqueoDeA.bloqueo,
        deB.id,
      ]),
    );
    assert.isNotNull(codigo, "la base dejó un bloqueo de A colgado de una postulación a B");
  });

  it("RNF-SEG-01: la base rechaza un bloqueo con otra cuenta que la de su postulación", async () => {
    const codigo = await enTransaccion(db, () =>
      codigoDeError(
        db,
        `insert into empleo.bloqueo (id, cuenta_id, negocio_id, postulacion_id, bloqueado_en)
           values (gen_random_uuid(), $1, $2, $3, now())`,
        [bloqueoDeA.cuenta, b.negocio, deB.id],
      ),
    );
    assert.isNotNull(
      codigo,
      "la base aceptó un bloqueo de una persona colgado de la postulación de otra",
    );
  });

  it("RNF-SEG-01: la puerta de A no puede anotar un bloqueo de A colgado de una postulación a B, que después ve", async () => {
    const r = await comoNegocio(db, a, async () => {
      const codigo = await codigoDeError(db, "select empleo.prueba_anotar_bloqueo($1, $2)", [
        deB.cuenta,
        deB.id,
      ]);
      await db.exec("reset role");
      const filas = await db.query<{ negocio_id: string; postulacion_id: string }>(
        "select negocio_id, postulacion_id from empleo.bloqueo where postulacion_id = $1",
        [deB.id],
      );
      return { codigo, filas: filas.rows };
    });
    assert.isNotNull(
      r.codigo,
      `la puerta de A anotó ${JSON.stringify(r.filas)}: un bloqueo de A sobre la postulación ${deB.id}, que es de B`,
    );
  });
});
