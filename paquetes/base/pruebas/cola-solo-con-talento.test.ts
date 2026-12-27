// Acceso entre sistemas, T13 (RF-TAL-06): la cola de Talento exige un acceso
// vigente a Talento. empleo.revisar_equipo() pide, además de la parte «cola»,
// que la persona del equipo se haya abierto en el sistema Talento. Un rol de
// otro sistema con la parte «cola» ya no llega a la cola ni a los casos de
// Talento. Corre con PGlite y siempre como coddvisor_app.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba } from "./apoyo.ts";
import { llaveDe, sembrarElSistema } from "./sistema.ts";
import { enNegocio, equipo, LLAVE, negocioNuevo, resumen, sembrarTalento } from "./talento.ts";

describe("RF-TAL-06: la cola de Talento exige un acceso vigente a Talento", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
    await sembrarElSistema(db);
    // Un rol del sistema «sistema» que lleva la parte «cola», como el que daría una migración de piso.
    await db.exec(`
      insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
        values ('revisor_de_sistema', 'identidad.roles_del_equipo.revisor', 11, timestamptz '2026-12-01 00:00:00+00', 'sistema');
      insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
        values ('revisor_de_sistema', 'cola', timestamptz '2026-12-01 00:00:00+00');`);
  });
  afterAll(async () => {
    await db.close();
  });

  /** Un aviso que queda en revisión (sin resolver) de un negocio con nombre reconocible. */
  async function casoPendiente(): Promise<string> {
    const g = await negocioNuevo(db, {
      nombre: "NEGOCIO-SECRETO-DE-TALENTO",
      ruc: `ruc-${crypto.randomUUID()}`,
      direccion: "Calle Secreta 123",
    });
    const id = crypto.randomUUID();
    const opciones = JSON.stringify([
      { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
    ]);
    await enNegocio(db, g, async () => {
      await db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', now())",
      );
      await db.query(
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', true, $4::jsonb, null)",
        [crypto.randomUUID(), id, g.local, opciones],
      );
      await db.query(
        "select empleo.publicar_aviso($1, $2, (select a.situacion from empleo.aviso a where a.id = $2))",
        [crypto.randomUUID(), id],
      );
    });
    const rev = (
      await db.query<{ id: string }>(
        "select id from control.revision_del_equipo where aviso_id = $1 and situacion = 'pendiente'",
        [id],
      )
    ).rows[0]?.id;
    assert.isDefined(rev, "el aviso no quedó en revisión");
    return rev as string;
  }

  /** Abre al equipo en el sistema dado, con la llave de ese sistema, y corre fn como coddvisor_app. */
  async function abiertoEn<T>(
    t: { cuenta: string; sesion: string },
    sistema: string,
    fn: () => Promise<T>,
  ): Promise<T> {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      const r = await db.query<{ ok: boolean }>(
        "select portero.abrir_equipo_de($1, $2, $3, $4) as ok",
        [llaveDe(sistema), t.cuenta, t.sesion, sistema],
      );
      assert.isTrue(r.rows[0]?.ok, "el portero no abrió");
      return await fn();
    } finally {
      await db.exec("rollback");
    }
  }

  it("RF-TAL-06: otro sistema no abre la cola: con un rol de allí que lleva «cola», la cola de Talento no se entrega", async () => {
    const rev = await casoPendiente();
    const e = await equipo(db, "revisor_de_sistema", true, "sistema");
    await abiertoEn(e, "sistema", async () => {
      assert.equal(await codigoDeError(db, "select * from empleo.cola_del_equipo(100)"), "CV052");
    });
    // Y quien sí es de Talento la recibe, con el mismo caso.
    const talento = await equipo(db, "revisor", true, "talento");
    await abiertoEn(talento, "talento", async () => {
      const r = await db.query<{ revision_id: string }>(
        "select * from empleo.cola_del_equipo(100)",
      );
      assert.include(
        r.rows.map((x) => x.revision_id),
        rev,
      );
    });
  });

  it("RF-TAL-06: otro sistema no lee un caso ni lo resuelve (CV052)", async () => {
    const rev = await casoPendiente();
    const e = await equipo(db, "revisor_de_sistema", true, "sistema");
    await abiertoEn(e, "sistema", async () => {
      assert.equal(await codigoDeError(db, "select * from empleo.leer_caso($1)", [rev]), "CV052");
      assert.equal(
        await codigoDeError(db, "select empleo.resolver_revision($1, true, null)", [rev]),
        "CV052",
      );
    });
  });

  it("RF-TAL-06: un acceso a Talento por pedido aceptado, con segundo paso, lee la cola y la lectura queda anotada", async () => {
    await casoPendiente();
    // La persona entra a Talento por un pedido aceptado, no por el piso.
    const cuenta = await cuentaDePrueba(db);
    await pedidoDePrueba(db, { cuenta, situacion: "aceptado", rol: "revisor" });
    const sesion = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
      [sesion, cuenta, resumen(sesion)],
    );
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
    const antes = (
      await db.query<{ n: number }>(
        "select count(*)::int as n from control.lectura_del_equipo where cuenta_id = $1",
        [cuenta],
      )
    ).rows[0]?.n;
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      const ok = await db.query<{ ok: boolean }>("select portero.abrir_equipo($1, $2, $3) as ok", [
        LLAVE,
        cuenta,
        sesion,
      ]);
      assert.isTrue(ok.rows[0]?.ok, "el portero no abrió a quien entró por pedido");
      const r = await db.query("select * from empleo.cola_del_equipo(10)");
      assert.isAbove(r.rows.length, 0);
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
    const despues = (
      await db.query<{ n: number }>(
        "select count(*)::int as n from control.lectura_del_equipo where cuenta_id = $1",
        [cuenta],
      )
    ).rows[0]?.n;
    assert.equal((despues ?? 0) - (antes ?? 0), 1, "la lectura de la cola no quedó anotada");
  });
});
