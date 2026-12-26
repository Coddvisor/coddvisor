// Lo que probó otra revisión adversaria de «Estrenar el segundo paso», sobre
// otra versión de la misma solicitud (RF-NEG-15), y que aquí faltaba: quien
// responde a su pedido con la app en espera, el instante en que la espera
// termina, y más formas de escribir un acceso sin mirar la app. Lo demás que
// probó está en app-*.test.ts y puertas-que-dan-acceso.test.ts.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarPuertasQueDanAcceso } from "../verificador.ts";
import { pedidoDePrueba } from "./acceso.ts";
import {
  appQueVale,
  baseMigrada,
  codigoDeError,
  comoRol,
  cuentaDePrueba,
  enTransaccion,
} from "./apoyo.ts";
import { appEn, fallaEnPersona, ponerEnEspera, quitarSuApp, sesionDe } from "./app-apoyo.ts";
import { llaveDe, sembrarElSistema } from "./sistema.ts";
import {
  type Equipo,
  enNegocio,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
  await db.exec(`
    insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
      ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
    insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
      ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
}, 180_000);
afterAll(async () => {
  await db?.close();
});

const op = () => crypto.randomUUID();

/** El código de error de decidir ese pedido, con el equipo de Talento abierto, o null si pasó. */
async function decidir(t: Equipo, pedido: string, acepta: boolean): Promise<string | null> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>(
      "select portero.abrir_equipo_de($1, $2, $3, 'talento') as ok",
      [llaveDe("talento"), t.cuenta, t.sesion],
    );
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió al equipo");
    return await codigoDeError(db, "select identidad.decidir_pedido($1, $2, $3, $4)", [
      op(),
      pedido,
      acepta,
      acepta ? "revisor" : null,
    ]);
  } finally {
    await db.exec("commit").catch(() => db.exec("rollback"));
  }
}

describe("RF-NEG-15, RF-NEG-12: los pedidos de acceso y la app en espera", () => {
  it("RF-NEG-15, RF-NEG-12: quien responde a su pedido puede aceptar aunque su app todavía espere", async () => {
    const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
    await ponerEnEspera(db, persona.cuenta);
    const { id } = await pedidoDePrueba(db, {
      cuenta: persona.cuenta,
      situacion: "pendiente_persona",
    });
    assert.isNull(
      await fallaEnPersona(
        db,
        persona.cuenta,
        "select identidad.responder_pedido($1, $2, true, $3, null)",
        [op(), id, persona.sesion],
      ),
    );
    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from control.equipo_coddvisor where cuenta_id = $1 and sistema = 'talento' and estado = 'activo'",
      [persona.cuenta],
    );
    assert.strictEqual(r.rows[0]?.n, 1, "aceptó y no entró");
  });

  it("RF-NEG-15, RF-NEG-12: sin ninguna app no se acepta el pedido de otra persona (CV360); rechazarlo sí", async () => {
    const decide = await equipo(db, "administrador", true, "talento");
    const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
    const { id } = await pedidoDePrueba(db, { cuenta: persona.cuenta });
    await quitarSuApp(db, decide.cuenta);
    assert.strictEqual(await decidir(decide, id, true), "CV360");
    assert.isNull(await decidir(decide, id, false));
  });
});

describe("RF-NEG-15: dar un acceso en el instante en que termina la espera", () => {
  const INVITAR =
    "select token from identidad.invitar($1, $2, 'ana@example.com', 'contador', null)";

  /** Una tienda con plan para invitar y una sesión de su dueña, con o sin su código dado. */
  async function tienda(conCodigo: boolean): Promise<{ g: Negocio; sesion: string }> {
    const g = await negocioNuevo(db);
    await db.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute')",
      [g.negocio],
    );
    const sesion = await sesionDe(db, g.cuenta);
    if (conCodigo)
      await db.query(
        "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
        [g.cuenta, sesion],
      );
    return { g, sesion };
  }

  it("RF-NEG-15: antes de la hora no se invita, y pasada la hora la misma app sí", async () => {
    const { g, sesion } = await tienda(true);
    await appEn(db, g.cuenta, "espera");
    const invitar = () => enNegocio(db, g, () => codigoDeError(db, INVITAR, [op(), sesion]));
    assert.strictEqual(await invitar(), "CV361");
    // Pasa el tiempo: la misma app, con sus fechas ya atrás.
    await db.exec(appQueVale(g.cuenta));
    assert.isNull(await invitar());
  });

  /** Invitar dentro de una transacción ya abierta. */
  async function invitarAdentro(g: Negocio, sesion: string): Promise<string | null> {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_negocio($1, $2, $3)", [
      llaveDe("talento"),
      g.cuenta,
      g.negocio,
    ]);
    return codigoDeError(db, INVITAR, [op(), sesion]);
  }

  it("RF-NEG-15: si la espera termina entre las dos miradas al reloj, sin el código de la sesión no se invita", async () => {
    const { g, sesion } = await tienda(false);
    await enTransaccion(db, async () => {
      // La primera mirada la ve esperando; desde la segunda ya vale. La hora cae
      // en medio de la operación, como en la vida real.
      await db.exec(`create or replace function identidad.app_de(p_cuenta uuid, out app_id uuid, out situacion text,
          out confirmada_en timestamptz, out vale_desde timestamptz, out aviso_hasta timestamptz, out bloqueada boolean)
        returns record language plpgsql set search_path = pg_catalog, pg_temp as $f$ begin
          situacion := case when coalesce(current_setting('prueba.ya', true), '') = '' then 'espera' else 'vale' end;
          vale_desde := pg_catalog.now() + interval '1 microsecond';
          perform set_config('prueba.ya', 'si', true); end $f$`);
      assert.strictEqual(await invitarAdentro(g, sesion), "CV361");
    });
  });
});

describe("RF-NEG-15: la clave de una app no se cambia", () => {
  it("RF-NEG-15: no se puede cambiar la clave de una app que ya vale: sería otra app con la fecha de antes (23514)", async () => {
    await enTransaccion(db, async () => {
      const app = await appEn(db, await cuentaDePrueba(db));
      assert.strictEqual(
        await codigoDeError(
          db,
          "update control.segundo_paso set secreto_cifrado = 'otra' where id = $1",
          [app],
        ),
        "23514",
      );
      const r = await db.query<{ clave: string }>(
        "select secreto_cifrado as clave from control.segundo_paso where id = $1",
        [app],
      );
      assert.strictEqual(r.rows[0]?.clave, "cifrado");
    });
  });
});

describe("RF-NEG-15, RF-NEG-05: una puerta que escribe un acceso de otra forma", () => {
  const consultar = async <T>(sql: string) => (await db.query<T>(sql)).rows;
  const CABEZA = "set search_path = pg_catalog, pg_temp as $f$";
  it.each([
    [
      "un comentario en medio",
      `(p uuid) returns void language sql ${CABEZA}
         update /* el rol */ identidad.asignacion set rol_codigo = 'dueno' where id = p $f$`,
    ],
    [
      "un alias",
      `(p uuid) returns void language sql ${CABEZA}
         update identidad.asignacion as a set rol_codigo = 'dueno' where a.id = p $f$`,
    ],
    [
      "merge que inserta",
      `(p uuid) returns void language sql ${CABEZA}
         merge into identidad.asignacion a using (select p as id) n on a.id = n.id
         when not matched then insert (tenant_id, id, membresia_id, rol_codigo) values (p, p, p, 'dueno') $f$`,
    ],
    [
      "un disparador",
      `() returns trigger language plpgsql ${CABEZA}
         begin update identidad.asignacion set rol_codigo = 'dueno' where id = new.id; return new; end $f$`,
    ],
  ])("RF-NEG-05: con %s, la revisión la ve", async (_como, resto) => {
    await enTransaccion(db, async () => {
      await db.exec(`create function identidad.colar${resto}`);
      const faltas = await revisarPuertasQueDanAcceso(consultar);
      assert.lengthOf(faltas, 1);
      assert.include(faltas[0], "identidad.colar");
    });
  });
});
