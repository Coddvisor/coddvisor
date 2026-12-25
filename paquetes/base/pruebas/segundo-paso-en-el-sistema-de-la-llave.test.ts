// El segundo paso se da solo en una sesión del sistema de la llave (RNF-SEG-01,
// RF-NEG-12, RF-TAL-06). Lo halló la revisión de privacidad de
// 20261231120000_el_equipo_en_el_sistema_de_su_llave.sql.
//
// El portero ya no abre al equipo en un sistema que no es el de su llave. Pero
// identidad.dar_mi_segundo_paso (y dar_segundo_paso, que la llama) miraba que
// la sesión fuera de la cuenta, no de qué sistema era. Con la llave filtrada
// de un servidor se marcaba como dado el segundo paso en una sesión del otro
// sistema, sin ningún código. Después el servidor de ese otro sistema, con su
// propia llave, abría al equipo: con la del sistema y la sesión de alguien del
// equipo de Talento se entraba al panel de Talento. Cada prueba afirma lo
// seguro. Corre con PGlite y `set local role coddvisor_app`.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema, sesionDelSistema } from "./sistema.ts";
import { equipoSinAbrir, LLAVE, negocioNuevo, sembrarTalento } from "./talento.ts";

describe("RNF-SEG-01: el segundo paso se da solo en una sesión del sistema de la llave", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    await sembrarElSistema(db);
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('de_ensayo_sistema', 'identidad.roles_del_equipo.revisor', 9, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('de_ensayo_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
  }, 120_000);
  afterAll(async () => {
    await db?.close();
  });

  /** Ya usa su app de códigos (activa), y todavía no dio ningún código en ninguna sesión. */
  const conApp = (cuenta: string) =>
    db.query(
      "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso) values (gen_random_uuid(), $1, 'secreto-cifrado-de-prueba', 'activo', 1)",
      [cuenta],
    );

  /** Lo que hace el servidor dueño de esa llave: abrir al equipo. Devuelve si abrió y se deshace. */
  async function abreElPortero(sql: string, params: unknown[]): Promise<boolean | undefined> {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      return (await db.query<{ ok: boolean }>(sql, params)).rows[0]?.ok;
    } finally {
      await db.exec("rollback");
    }
  }

  /**
   * Con una llave, abre a la persona y da el segundo paso en la sesión dada,
   * como lo haría el servidor después de revisar un código. Confirma lo que
   * quede. Devuelve el código del error, o null.
   */
  async function darElPasoCon(llave: string, cuenta: string, sesion: string, puerta: string) {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      const r = await db.query<{ ok: boolean }>("select portero.abrir_persona($1, $2) as ok", [
        llave,
        cuenta,
      ]);
      assert.isTrue(r.rows[0]?.ok, "abrir_persona no abrió");
      const error = await codigoDeError(db, `select identidad.${puerta}($1, $2)`, [sesion, "2"]);
      await db.exec("commit");
      return error;
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
  }

  /** Alguien del equipo en «sistema» que trabaja en un negocio con el sistema: por eso tiene una sesión del sistema (CV142). */
  async function delEquipoDelSistema() {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    await db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'de_ensayo_sistema', now() - interval '1 hour', 'sistema', 'piso')",
      [g.cuenta],
    );
    await conApp(g.cuenta);
    return { cuenta: g.cuenta, sesion: await sesionDelSistema(db, g.cuenta) };
  }

  for (const puerta of ["dar_segundo_paso", "dar_mi_segundo_paso"] as const) {
    it(`RNF-SEG-01: con la llave de Talento no se da el segundo paso en una sesión del sistema (identidad.${puerta}), y el equipo no se abre allí`, async () => {
      const p = await delEquipoDelSistema();
      const abrirEnElSistema = () =>
        abreElPortero("select portero.abrir_equipo_de($1, $2, $3, 'sistema') as ok", [
          LLAVE_DEL_SISTEMA,
          p.cuenta,
          p.sesion,
        ]);
      assert.isFalse(await abrirEnElSistema(), "ya abría antes de la prueba");

      assert.equal(await darElPasoCon(LLAVE, p.cuenta, p.sesion, puerta), "CV052");
      assert.isFalse(await abrirEnElSistema(), "el portero del sistema abre al equipo sin código");
    });
  }

  it("RF-TAL-06: con la llave del sistema no se da el segundo paso en una sesión de Talento, y el panel de Talento no se abre", async () => {
    // Con una entrada de hace 13 horas: una reciente abre la revisión sin el código (RF-TAL-06).
    const t = await equipoSinAbrir(db);
    await conApp(t.cuenta);
    const abrirEnTalento = () =>
      abreElPortero("select portero.abrir_equipo($1, $2, $3) as ok", [LLAVE, t.cuenta, t.sesion]);
    assert.isFalse(await abrirEnTalento(), "ya abría antes de la prueba");

    assert.equal(
      await darElPasoCon(LLAVE_DEL_SISTEMA, t.cuenta, t.sesion, "dar_segundo_paso"),
      "CV052",
    );
    assert.isFalse(await abrirEnTalento(), "el panel de Talento se abre sin código");
  });

  it("RNF-SEG-01: con la llave de su sistema el segundo paso se da, y el portero de ese sistema abre al equipo", async () => {
    const p = await delEquipoDelSistema();
    assert.isNull(await darElPasoCon(LLAVE_DEL_SISTEMA, p.cuenta, p.sesion, "dar_mi_segundo_paso"));
    assert.isTrue(
      await abreElPortero("select portero.abrir_equipo_de($1, $2, $3, 'sistema') as ok", [
        LLAVE_DEL_SISTEMA,
        p.cuenta,
        p.sesion,
      ]),
    );
    const t = await equipoSinAbrir(db);
    await conApp(t.cuenta);
    assert.isNull(await darElPasoCon(LLAVE, t.cuenta, t.sesion, "dar_segundo_paso"));
    assert.isTrue(
      await abreElPortero("select portero.abrir_equipo($1, $2, $3) as ok", [
        LLAVE,
        t.cuenta,
        t.sesion,
      ]),
    );
  });
});
