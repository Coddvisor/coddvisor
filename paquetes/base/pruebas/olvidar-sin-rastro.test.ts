// RF-TAL-16: olvidar a la persona no deja rastro de ella: ni su correo en el
// alta permitida, ni su cuenta en los sellos de las vistas, ni su olvido a la
// vista de un negocio que repite una respuesta (revisión adversaria de R3).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  enPersona,
  equipo,
  guardarPerfil,
  leer,
  negocioNuevo,
  postularComo,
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

describe("RF-TAL-16: olvidar sin rastro", () => {
  it("RF-TAL-16: la aplicación no abre la puerta ni el negocio de un aviso por su cuenta", async () => {
    const cuenta = await cuentaDePrueba(db);
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    const a = await codigoDeError(db, "select nucleo.abrir_puerta('empleo.x')");
    const b = await codigoDeError(db, "select empleo.zona_del_aviso($1, $1, $1, null)", [cuenta]);
    await db.exec("rollback");
    assert.equal(a, "42501");
    assert.equal(b, "42501");
  });

  it("RF-TAL-16: después de olvidarme, el correo no queda en control.alta_permitida", async () => {
    const correo = `rosa-${crypto.randomUUID()}@example.com`;
    const cuenta = await cuentaDePrueba(db, correo);
    await enPersona(db, cuenta, () => guardarPerfil(db));
    await enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
    const c = await db.query<{ correo: string }>(
      "select correo from control.cuenta where id = $1",
      [cuenta],
    );
    assert.notEqual(c.rows[0]?.correo, correo, "la cuenta sí se vació");
    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from control.alta_permitida where correo = $1",
      [correo],
    );
    assert.equal(r.rows[0]?.n, 0, "el correo de la persona olvidada sigue guardado");
  });

  it("RF-TAL-12: repetir el op_id de responder no le dice al negocio que la persona pidió olvidarse", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await cuentaDePrueba(db);
    await enPersona(db, cuenta, () => guardarPerfil(db));
    const id = await postularComo(db, cuenta, aviso);
    const op = crypto.randomUUID();
    await enNegocio(db, g, async () => {
      const v = (await leer(db, [id]))[0]?.version;
      await db.query("select empleo.responder($1, $2, 'me_interesa', null, $3)", [op, id, v]);
    });
    await enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
    const s = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ s: string }>(
            "select empleo.responder($1, $2, 'me_interesa', null, 1) as s",
            [op, id],
          )
        ).rows[0]?.s,
    );
    assert.notEqual(s, "olvidada", "el negocio distingue a quien se olvidó de quien se retiró");
  });
  it("RF-TAL-16: olvidarme no deja su cuenta en control.postulacion_vista.actualizado_por", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await cuentaDePrueba(db);
    await enPersona(db, cuenta, () => guardarPerfil(db));
    const id = await postularComo(db, cuenta, aviso);
    await enNegocio(db, g, () => leer(db, [id]));
    await enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
    const r = await db.query<{ negocio_id: string }>(
      "select negocio_id from control.postulacion_vista where actualizado_por = $1",
      [cuenta],
    );
    assert.deepEqual(r.rows, [], "la vista del negocio quedó sellada con la cuenta olvidada");
  });
});
