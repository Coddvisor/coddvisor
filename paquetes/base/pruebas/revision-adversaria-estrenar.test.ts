// Lo que halló la revisión adversaria de «Estrenar el segundo paso», solicitud 1
// (RF-NEG-15): estados imposibles, privacidad y la base. Cada caso falló antes
// de corregirse.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { revisarPuertasQueDanAcceso } from "../verificador.ts";
import { pedidoDePrueba } from "./acceso.ts";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { appEn, fallaEnPersona, sesionDe } from "./app-apoyo.ts";
import {
  darElSistema,
  LLAVE_DEL_SISTEMA,
  llaveDe,
  sembrarElSistema,
  sesionDelSistema,
} from "./sistema.ts";
import { type Equipo, enNegocio, equipo, LLAVE, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
  await db.exec(`
    insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
      ('admin_de_sistema', 'identidad.roles_del_equipo.administrador', 20, timestamptz '2026-12-01 00:00:00+00', 'sistema', false),
      ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
    insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
      ('admin_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
      ('admin_de_sistema', 'accesos', timestamptz '2026-12-01 00:00:00+00'),
      ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
}, 180_000);
afterAll(async () => {
  await db?.close();
});

const op = () => crypto.randomUUID();
const quitarLaDe = (cuenta: string) =>
  db.query(
    "update control.segundo_paso set estado = 'eliminado', secreto_cifrado = null, quitada_en = now(), quitada_como = 'administrador' where cuenta_id = $1 and estado = 'activo'",
    [cuenta],
  );

/** Corre fn como la aplicación, con el equipo abierto en ese sistema, y confirma. */
async function comoEquipo<T>(t: Equipo, sistema: string, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>(
      "select portero.abrir_equipo_de($1, $2, $3, $4) as ok",
      [llaveDe(sistema), t.cuenta, t.sesion, sistema],
    );
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió al equipo");
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Como el servidor dueño de esa llave, con la persona abierta y sin negocio. Confirma lo que quede. */
async function conLaLlave<T>(llave: string, cuenta: string, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>("select portero.abrir_persona($1, $2) as ok", [
      llave,
      cuenta,
    ]);
    assert.isTrue(r.rows[0]?.ok, "abrir_persona no abrió");
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Anota su app con la ruta de hoy. */
const anotar = (llave: string, cuenta: string) =>
  conLaLlave(llave, cuenta, () =>
    codigoDeError(db, "select identidad.anotar_mi_segundo_paso('cifrado')", []),
  );

describe("RF-NEG-15, RF-NEG-12: un pedido de acceso hecho o decidido con una app que se quitó", () => {
  async function escena() {
    const pide = await equipo(db, "admin_de_sistema", true, "sistema");
    const decide = await equipo(db, "administrador", true, "talento");
    const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
    return { pide, decide, persona };
  }
  const accesosEnTalento = async (cuenta: string) =>
    (
      await db.query<{ n: number }>(
        "select count(*)::int as n from control.equipo_coddvisor where cuenta_id = $1 and sistema = 'talento' and estado = 'activo'",
        [cuenta],
      )
    ).rows[0]?.n;

  it.each(["pide", "decide"] as const)(
    "RF-NEG-15, RF-NEG-12: quitada la app de quien %s, ese pedido ya no da acceso",
    async (quien) => {
      const { pide, decide, persona } = await escena();
      const pedido = await comoEquipo(
        pide,
        "sistema",
        async () =>
          (
            await db.query<{ id: string }>(
              "select identidad.pedir_acceso($1, $2, 'talento') as id",
              [op(), persona.cuenta],
            )
          ).rows[0]?.id as string,
      );
      if (quien === "pide") await quitarLaDe(pide.cuenta);
      const decision = await comoEquipo(decide, "talento", () =>
        codigoDeError(db, "select identidad.decidir_pedido($1, $2, true, 'revisor')", [
          op(),
          pedido,
        ]),
      );
      if (quien === "decide") {
        assert.isNull(decision);
        await quitarLaDe(decide.cuenta);
      }
      await fallaEnPersona(
        db,
        persona.cuenta,
        "select identidad.responder_pedido($1, $2, true, $3, null)",
        [op(), pedido, persona.sesion],
      );
      assert.strictEqual(await accesosEnTalento(persona.cuenta), 0, "entró al equipo de Talento");
    },
  );
});

describe("RF-NEG-15, RF-NEG-12: los pedidos de acceso y la app en espera", () => {
  /** Cambia la app de la persona por una en esa situación, o la deja sin ninguna. */
  async function conSuApp(cuenta: string, situacion: "espera" | "ninguna") {
    await quitarLaDe(cuenta);
    if (situacion === "espera") await appEn(db, cuenta, "espera");
  }
  const pedir = (t: Equipo, cuenta: string) =>
    comoEquipo(t, "sistema", () =>
      codigoDeError(db, "select identidad.pedir_acceso($1, $2, 'talento')", [op(), cuenta]),
    );
  const decidir = (t: Equipo, pedido: string, acepta: boolean) =>
    comoEquipo(t, "talento", () =>
      codigoDeError(db, "select identidad.decidir_pedido($1, $2, $3, $4)", [
        op(),
        pedido,
        acepta,
        acepta ? "revisor" : null,
      ]),
    );

  it.each([
    ["espera", "CV361"],
    ["ninguna", "CV360"],
  ] as const)(
    "RF-NEG-15, RF-NEG-12: con la app en «%s» no se pide ni se acepta un acceso (%s); rechazar sí",
    async (situacion, codigo) => {
      const pide = await equipo(db, "admin_de_sistema", true, "sistema");
      const decide = await equipo(db, "administrador", true, "talento");
      const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
      await conSuApp(pide.cuenta, situacion);
      assert.strictEqual(await pedir(pide, persona.cuenta), codigo);

      const { id } = await pedidoDePrueba(db, { cuenta: persona.cuenta });
      await conSuApp(decide.cuenta, situacion);
      assert.strictEqual(await decidir(decide, id, true), codigo);
      assert.isNull(await decidir(decide, id, false));
    },
  );

  it("RF-NEG-15, RF-NEG-12: quien responde a su pedido acepta aunque su app todavía espere", async () => {
    const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
    await conSuApp(persona.cuenta, "espera");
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
  });
});

describe("RF-NEG-15: dar un acceso en el instante en que termina la espera", () => {
  it("RF-NEG-15: quien empezó antes de esa hora todavía espera: no sale una invitación que nadie podría aceptar", async () => {
    const g = await negocioNuevo(db);
    await db.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute')",
      [g.negocio],
    );
    const s = await sesionDe(db, g.cuenta);
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [g.cuenta, s],
    );
    await db.query(
      `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, confirmada_en, vale_desde)
         values (gen_random_uuid(), $1, 'cifrado', 'activo', now() - interval '48 hours', clock_timestamp() + interval '1 second')`,
      [g.cuenta],
    );
    const falla = await enNegocio(db, g, async () => {
      // El pedido empezó antes de la hora y esperó su turno (otra operación de la tienda).
      await db.query("select pg_sleep(1.5)");
      return codigoDeError(
        db,
        "select token from identidad.invitar($1, $2, 'ana@example.com', 'contador', null)",
        [op(), s],
      );
    });
    assert.strictEqual(falla, "CV361");
  });

  it("RF-NEG-15: antes de la hora no se invita, y pasada la hora la misma app sí", async () => {
    const g = await negocioNuevo(db);
    await db.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute')",
      [g.negocio],
    );
    const s = await sesionDe(db, g.cuenta);
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [g.cuenta, s],
    );
    await db.query(
      `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, confirmada_en, vale_desde)
         values (gen_random_uuid(), $1, 'cifrado', 'activo', now() - interval '48 hours', clock_timestamp() + interval '2 seconds')`,
      [g.cuenta],
    );
    const invitar = () =>
      enNegocio(db, g, () =>
        codigoDeError(
          db,
          "select token from identidad.invitar($1, $2, 'ana@example.com', 'contador', null)",
          [op(), s],
        ),
      );
    assert.strictEqual(await invitar(), "CV361");
    await db.query("select pg_sleep(2.1)");
    assert.isNull(await invitar());
  });

  it("RF-NEG-15: si la espera termina entre las dos miradas al reloj, el código de la sesión se pide igual", async () => {
    const g = await negocioNuevo(db);
    const sinCodigo = await sesionDe(db, g.cuenta);
    await enTransaccion(db, async () => {
      // La primera vez espera; desde la segunda ya vale.
      await db.exec(`create or replace function identidad.app_de(p_cuenta uuid, out app_id uuid, out situacion text,
          out confirmada_en timestamptz, out vale_desde timestamptz, out aviso_hasta timestamptz, out bloqueada boolean)
        returns record language plpgsql set search_path = pg_catalog, pg_temp as $f$ begin
          situacion := case when coalesce(current_setting('prueba.ya', true), '') = '' then 'espera' else 'vale' end;
          perform set_config('prueba.ya', 'si', true); end $f$`);
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, g.cuenta, g.negocio]);
      assert.strictEqual(
        await codigoDeError(
          db,
          "select token from identidad.invitar($1, $2, 'ana@example.com', 'contador', null)",
          [op(), sinCodigo],
        ),
        "CV088",
      );
    });
  });
});

describe("RF-NEG-15: dar el código con la llave de un sistema que pide acceso", () => {
  it("RF-NEG-15, RNF-SEG-01: quien trabaja además en un negocio sin el sistema da su primer código igual", async () => {
    // Su negocio sin el sistema, donde es dueña; y una tienda con el sistema, donde vende.
    const propio = await negocioNuevo(db);
    const tienda = await negocioNuevo(db);
    await darElSistema(db, tienda.negocio);
    const m = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
      [tienda.negocio, m, propio.cuenta],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'vendedor')",
      [tienda.negocio, m],
    );
    const sesion = await sesionDelSistema(db, propio.cuenta);
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, propio.cuenta]);
      await db.query("select identidad.anotar_mi_segundo_paso('cifrado')");
      assert.isNull(
        await codigoDeError(db, "select identidad.dar_mi_segundo_paso($1, 1)", [sesion]),
      );
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("BD-09: los sellos de la app de códigos, siempre encendidos", () => {
  it.each(["control.segundo_paso", "control.prueba_de_quien_es"])(
    "RF-NEG-15: el sello de %s es «enable always»",
    async (tabla) => {
      const r = await db.query<{ como: string }>(
        "select tgenabled as como from pg_trigger where tgrelid = $1::regclass and tgname = 'sello'",
        [tabla],
      );
      assert.strictEqual(r.rows[0]?.como, "A");
    },
  );
});

describe("RF-NEG-15, RF-NEG-05: una puerta que escribe un acceso de otra forma", () => {
  const consultar = async <T>(sql: string) => (await db.query<T>(sql)).rows;
  const CABEZA = "set search_path = pg_catalog, pg_temp as $f$";
  it.each([
    [
      "merge",
      `create function identidad.colar(p uuid) returns void language sql ${CABEZA}
         merge into identidad.asignacion a using (select p as id) n on a.id = n.id
         when not matched then insert (tenant_id, id, membresia_id, rol_codigo) values (p, p, p, 'dueno') $f$`,
    ],
    [
      "execute",
      `create function identidad.colar(p uuid) returns void language plpgsql ${CABEZA}
         begin execute pg_catalog.format('insert into %I.%I (tenant_id, id, membresia_id, rol_codigo) values ($1, $1, $1, ''dueno'')', 'identidad', 'asignacion') using p; end $f$`,
    ],
    [
      "update only",
      `create function identidad.colar(p uuid) returns void language sql ${CABEZA}
         update only identidad.asignacion set rol_codigo = 'dueno' where id = p $f$`,
    ],
    [
      "nombre entre comillas",
      `create function identidad.colar(p uuid) returns void language sql ${CABEZA}
         update "identidad"."asignacion" set rol_codigo = 'dueno' where id = p $f$`,
    ],
    [
      "un comentario en medio",
      `create function identidad.colar(p uuid) returns void language sql ${CABEZA}
         update /* el rol */ identidad.asignacion set rol_codigo = 'dueno' where id = p $f$`,
    ],
    [
      "cuerpo de SQL estándar (prosrc vacío)",
      `create function identidad.colar(p uuid) returns void language sql set search_path = pg_catalog, pg_temp
         begin atomic update identidad.asignacion set rol_codigo = 'dueno' where id = p; end`,
    ],
    [
      "control: con alias",
      `create function identidad.colar(p uuid) returns void language sql ${CABEZA}
         update identidad.asignacion as a set rol_codigo = 'dueno' where a.id = p $f$`,
    ],
    [
      "control: un disparador",
      `create function identidad.colar() returns trigger language plpgsql ${CABEZA}
         begin update identidad.asignacion set rol_codigo = 'dueno' where id = new.id; return new; end $f$`,
    ],
  ])("RF-NEG-05: %s: la revisión la ve", async (_como, sql) => {
    await enTransaccion(db, async () => {
      await db.exec(sql);
      const faltas = await revisarPuertasQueDanAcceso(consultar);
      assert.include(faltas.join("\n"), "identidad.colar");
    });
  });

  it("RF-NEG-15: pedir el permiso diciendo que no se da un acceso no es mirar la app", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`create or replace function identidad.invitar(p_op_id uuid, p_sesion uuid, p_correo text, p_rol text, p_local uuid)
        returns table(id uuid, vence_en timestamptz, token text) language plpgsql security definer ${CABEZA}
        begin perform identidad.exigir_permiso('identidad.invitar', p_local, true, p_sesion, false);
          insert into identidad.invitacion (tenant_id) values (null); end $f$`);
      assert.lengthOf(await revisarPuertasQueDanAcceso(consultar), 1);
    });
  });

  it("RF-NEG-15: nombrar la revisión en un comentario no es mirarla", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`create or replace function identidad.invitar(p_op_id uuid, p_sesion uuid, p_correo text, p_rol text, p_local uuid)
        returns table(id uuid, vence_en timestamptz, token text) language plpgsql security definer ${CABEZA}
        begin -- pendiente: identidad.exigir_permiso()
          insert into identidad.invitacion (tenant_id) values (null); end $f$`);
      assert.lengthOf(await revisarPuertasQueDanAcceso(consultar), 1);
    });
  });
});

describe("RF-NEG-15, RNF-SEG-01: la sesión que se cierra es la de su sistema", () => {
  it("RNF-SEG-01: con la llave de Talento no se cierra una sesión del sistema", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const sesion = await sesionDelSistema(db, g.cuenta);
    assert.isNull(await anotar(LLAVE, g.cuenta));
    for (let i = 0; i < 5; i++)
      await conLaLlave(LLAVE, g.cuenta, () =>
        db.query("select identidad.mi_codigo_equivocado($1)", [sesion]),
      );
    const r = await db.query<{ estado: string }>(
      "select estado from control.sesion where id = $1",
      [sesion],
    );
    assert.strictEqual(r.rows[0]?.estado, "activo");
  });
});

describe("BD-14: de control, un rol de puertas recibe solo las columnas que usa", () => {
  it("BD-14, RF-NEG-15: las puertas de identidad no cambian de quién es una prueba, de qué sesión ni hasta cuándo vale", async () => {
    const r = await db.query<{ columna: string }>(
      `select a.attname as columna from pg_attribute a
        where a.attrelid = 'control.prueba_de_quien_es'::regclass and a.attnum > 0 and not a.attisdropped
          and has_column_privilege('coddvisor_puertas_identidad', a.attrelid, a.attnum, 'update')
        order by 1`,
    );
    assert.deepStrictEqual(
      r.rows.map((f) => f.columna),
      ["app_id", "gastada_en"],
    );
  });
});

describe("RF-NEG-15: la clave de una app no se cambia", () => {
  it("RF-NEG-15: otra clave en una app que ya vale sería otra app con la fecha de antes (23514)", async () => {
    const cuenta = await cuentaDePrueba(db);
    const app = await appEn(db, cuenta);
    await enTransaccion(db, async () =>
      assert.strictEqual(
        await codigoDeError(
          db,
          "update control.segundo_paso set secreto_cifrado = 'otra' where id = $1",
          [app],
        ),
        "23514",
      ),
    );
  });
});
