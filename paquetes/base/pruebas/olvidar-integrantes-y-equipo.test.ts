// RF-TAL-08 y RF-TAL-16: olvidar a quien es o fue integrante de un negocio, o
// es del equipo de Coddvisor, y lo que queda de sus sesiones (revisión de R3).
// Lo que se decidió (arquitectura/modulos/empleo.md, «Olvidarme»): olvidar
// vacía todo lo de Talento, pero quien es o fue integrante conserva el nombre y
// el correo de su cuenta, porque los libros del negocio la nombran; postular
// solo se le niega (CV071) a un integrante activo del negocio; y una cuenta del
// equipo de Coddvisor vigente no se olvida (CV072) hasta cerrar su rol.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enPersona,
  equipo,
  guardarPerfil,
  integrante,
  negocioNuevo,
  personaConPerfil,
  postular,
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

const olvidar = (cuenta: string) =>
  enPersona(db, cuenta, () => db.query("select empleo.olvidar_persona(gen_random_uuid())"));
const cuentaDe = async (id: string) =>
  (
    await db.query<{ nombre: string; correo: string; estado: string }>(
      "select nombre, correo, estado from control.cuenta where id = $1",
      [id],
    )
  ).rows[0];

describe("RF-TAL-16: olvidar a quien es o fue integrante, o es del equipo", () => {
  it("RF-TAL-08: una ex integrante (de baja) postula a un aviso del negocio sin CV071", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, gen_random_uuid(), $2, false, 'de_baja')",
      [g.negocio, cuenta],
    );
    const id = await enPersona(db, cuenta, () => postular(db, aviso));
    assert.isString(id);
  });

  it("RF-TAL-16: olvidar a una ex integrante vacía lo de Talento y conserva su nombre y su correo", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const cuenta = await personaConPerfil(db);
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, gen_random_uuid(), $2, false, 'de_baja')",
      [g.negocio, cuenta],
    );
    const id = await enPersona(db, cuenta, () => postular(db, aviso));
    const antes = await cuentaDe(cuenta);
    await olvidar(cuenta);

    const p = (
      await db.query<{ cuenta_id: string | null; copia: unknown; situacion: string }>(
        "select cuenta_id, copia, situacion from empleo.postulacion where id = $1",
        [id],
      )
    ).rows[0];
    assert.deepStrictEqual(p, { cuenta_id: null, copia: null, situacion: "olvidada" });
    const perfiles = await db.query<{ n: number }>(
      "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
      [cuenta],
    );
    assert.strictEqual(perfiles.rows[0]?.n, 0, "su perfil sigue con su cuenta");
    assert.deepStrictEqual(
      await cuentaDe(cuenta),
      antes,
      "se olvidó la identidad de quien fue integrante",
    );
  });

  it("RF-TAL-16: un integrante activo conserva su cuenta al olvidar lo de Talento", async () => {
    const g = await negocioNuevo(db);
    const cuenta = await integrante(db, g, "dueno");
    const antes = await cuentaDe(cuenta);
    await olvidar(cuenta);
    assert.deepStrictEqual(await cuentaDe(cuenta), antes);
  });

  it("RF-TAL-16: una cuenta del equipo de Coddvisor vigente no se olvida (CV072) y no se toca nada", async () => {
    const e = await equipo(db);
    await enPersona(db, e.cuenta, () => guardarPerfil(db));
    const antes = await cuentaDe(e.cuenta);
    const perfilesAntes = (
      await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
        [e.cuenta],
      )
    ).rows[0]?.n;
    const codigo = await enPersona(db, e.cuenta, () =>
      codigoDeError(db, "select empleo.olvidar_persona(gen_random_uuid())"),
    );
    assert.strictEqual(codigo, "CV072");
    assert.deepStrictEqual(await cuentaDe(e.cuenta), antes, "se tocó la cuenta del equipo");
    const perfilesDespues = (
      await db.query<{ n: number }>(
        "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
        [e.cuenta],
      )
    ).rows[0]?.n;
    assert.strictEqual(perfilesAntes, 1, "control de la prueba: guardó su perfil");
    assert.strictEqual(perfilesDespues, perfilesAntes, "se tocó su perfil");
    const olvidos = await db.query<{ n: number }>(
      "select count(*)::int as n from control.olvido where resumen = encode(sha256(convert_to($1::text, 'UTF8')), 'hex')",
      [e.cuenta],
    );
    assert.strictEqual(olvidos.rows[0]?.n, 0, "quedó anotada como olvidada");
  });

  it("RF-TAL-16: cerrado su rol en el equipo, la cuenta se olvida", async () => {
    const e = await equipo(db);
    await db.query(
      "update control.equipo_coddvisor set vigente_hasta = now() - interval '1 second', vigente_desde = now() - interval '2 hours' where cuenta_id = $1",
      [e.cuenta],
    );
    await olvidar(e.cuenta);
    assert.strictEqual((await cuentaDe(e.cuenta))?.nombre, "");
  });

  for (const [caso, deUnNegocio] of [
    ["sin membresías", false],
    ["integrante de un negocio", true],
  ] as const) {
    it(`RF-TAL-16: olvidar no deja el navegador de sus sesiones (${caso})`, async () => {
      let cuenta = await personaConPerfil(db);
      if (deUnNegocio) cuenta = await integrante(db, await negocioNuevo(db), "dueno");
      await db.query(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, agente) values (gen_random_uuid(), $1, encode(sha256(gen_random_uuid()::text::bytea), 'hex'), now() + interval '1 hour', 'Mozilla/5.0 (Linux; Android 14; SM-A146M)')",
        [cuenta],
      );
      await olvidar(cuenta);
      const r = await db.query<{ n: number }>(
        "select count(*)::int as n from control.sesion where cuenta_id = $1 and agente is not null",
        [cuenta],
      );
      assert.strictEqual(r.rows[0]?.n, 0, "la sesión guarda el navegador de la persona olvidada");
    });
  }
});
