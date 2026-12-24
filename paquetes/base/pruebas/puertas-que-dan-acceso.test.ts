// Las puertas que dan acceso miran la app de códigos (RF-NEG-15; T10 y T12):
// con una que espera no se da ninguno, y quitarlo nunca espera.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { PUERTAS_QUE_DAN_ACCESO, revisarPuertasQueDanAcceso } from "../verificador.ts";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { appEn, fallaEnPersona, sesionDe } from "./app-apoyo.ts";
import {
  avisoVisible,
  enNegocio,
  equipo,
  integrante,
  type Negocio,
  negocioNuevo,
  resumen,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

type Situacion = "vale" | "espera" | "sin_fecha" | "ninguna";

/** Un negocio con plan para tres, su dueña con la app en esa situación y su código dado en la sesión. */
async function tienda(app: Situacion): Promise<{ g: Negocio; sesion: string }> {
  const g = await negocioNuevo(db);
  await db.query(
    "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute')",
    [g.negocio],
  );
  if (app !== "ninguna") await appEn(db, g.cuenta, app);
  const sesion = await sesionDe(db, g.cuenta);
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [g.cuenta, sesion],
  );
  return { g, sesion };
}

const enTienda = (g: Negocio, sql: string, p: unknown[]) =>
  enNegocio(db, g, () => codigoDeError(db, sql, p));
const op = () => crypto.randomUUID();
const INVITAR = "select * from identidad.invitar($1, $2, $3, 'contador', null)";

const membresia = async (cuenta: string) =>
  (
    await db.query<{ id: string; version: number }>(
      "select id, version from identidad.membresia where cuenta_id = $1",
      [cuenta],
    )
  ).rows[0] as { id: string; version: number };

describe("RF-NEG-15, RF-NEG-05: dar un acceso pide una app que valga", () => {
  it.each([
    ["espera", "CV361"],
    ["sin_fecha", "CV361"],
    ["ninguna", "CV360"],
  ] as const)(
    "RF-NEG-15, RF-TAL-18: con la app en «%s», aun con el código dado, no se invita, no se cambia un rol ni se reactiva; sí se suspende",
    async (situacion, codigo) => {
      const { g, sesion } = await tienda(situacion);
      const vendedor = await integrante(db, g, "vendedor");
      assert.strictEqual(await enTienda(g, INVITAR, [op(), sesion, "ana@example.com"]), codigo);
      let m = await membresia(vendedor);
      assert.strictEqual(
        await enTienda(g, "select identidad.cambiar_rol($1, $2, $3, $4, 'encargado', $5)", [
          op(),
          sesion,
          m.id,
          m.version,
          g.local,
        ]),
        codigo,
      );
      const situacionA = (hacia: string) =>
        enTienda(g, "select identidad.cambiar_situacion($1, $2, $3, $4, $5)", [
          op(),
          sesion,
          m.id,
          m.version,
          hacia,
        ]);
      assert.isNull(await situacionA("suspendida"), "quitar un acceso no espera");
      m = await membresia(vendedor);
      assert.strictEqual(await situacionA("activa"), codigo, "reactivar sí");
      assert.isNull(await situacionA("de_baja"));
    },
  );

  it("RF-NEG-15: con la app que vale se invita, y sin el código de la sesión se pide", async () => {
    const { g, sesion } = await tienda("vale");
    assert.isNull(await enTienda(g, INVITAR, [op(), sesion, "ana@example.com"]));
    const sinCodigo = await sesionDe(db, g.cuenta);
    assert.strictEqual(await enTienda(g, INVITAR, [op(), sinCodigo, "eva@example.com"]), "CV088");
  });

  it("RF-NEG-15: sin código y con la app en espera se dice la espera, no se pide un código que no sirve", async () => {
    const { g } = await tienda("espera");
    const sinCodigo = await sesionDe(db, g.cuenta);
    assert.strictEqual(await enTienda(g, INVITAR, [op(), sinCodigo, "ana@example.com"]), "CV361");
  });

  it("RF-NEG-15: si la espera termina a mitad de la operación, todavía no se da: la invitación nacería sin valer", async () => {
    const { g, sesion } = await tienda("ninguna");
    const app = await appEn(db, g.cuenta, "sin_fecha");
    await db.query(
      "update control.segundo_paso set vale_desde = clock_timestamp() + interval '300 milliseconds' where id = $1",
      [app],
    );
    const falla = await enNegocio(db, g, async () => {
      await db.query("select pg_sleep(0.6)");
      return codigoDeError(db, INVITAR, [op(), sesion, "a-mitad@example.com"]);
    });
    assert.strictEqual(falla, "CV361");
  });

  it("RF-NEG-15: mientras espera, la tienda sigue: publica sus avisos", async () => {
    const { g } = await tienda("espera");
    assert.isString(await avisoVisible(db, g, await equipo(db)));
  });
});

describe("RF-NEG-15: una invitación vale lo que vale la app con que se mandó", () => {
  /** La dueña invita a una cuenta nueva; devuelve con qué se acepta. */
  async function invitada(): Promise<{ g: Negocio; cuenta: string; token: string }> {
    const { g, sesion } = await tienda("vale");
    const cuenta = await cuentaDePrueba(db);
    const correo = (
      await db.query<{ c: string }>("select correo as c from control.cuenta where id = $1", [
        cuenta,
      ])
    ).rows[0]?.c;
    const token = await enNegocio(
      db,
      g,
      async () =>
        (
          await db.query<{ token: string }>(
            "select token from identidad.invitar($1, $2, $3, 'contador', null)",
            [op(), sesion, correo],
          )
        ).rows[0]?.token as string,
    );
    return { g, cuenta, token };
  }
  const ACEPTAR = "select identidad.aceptar_invitacion($1, $2)";
  const VER = "select * from identidad.ver_invitacion($1, $2)";
  const quitarLaDe = (cuenta: string) =>
    db.query(
      "update control.segundo_paso set estado = 'eliminado', secreto_cifrado = null, quitada_en = now(), quitada_como = 'administrador' where cuenta_id = $1 and estado = 'activo'",
      [cuenta],
    );

  it("RF-NEG-15: con la app de quien invitó en su lugar, se acepta", async () => {
    const { g, cuenta, token } = await invitada();
    assert.isNull(await fallaEnPersona(db, cuenta, ACEPTAR, [g.negocio, resumen(token)]));
  });

  it("RF-NEG-15: quitada esa app, la invitación ya no da acceso, tampoco cuando quien invitó anota otra", async () => {
    const { g, cuenta, token } = await invitada();
    await quitarLaDe(g.cuenta);
    for (const sql of [VER, ACEPTAR])
      assert.strictEqual(
        await fallaEnPersona(db, cuenta, sql, [g.negocio, resumen(token)]),
        "CV085",
      );
    // La nueva ya vale, pero desde después de la invitación.
    await db.query(
      `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, confirmada_en, vale_desde)
         values (gen_random_uuid(), $1, 'cifrado', 'activo', clock_timestamp(), clock_timestamp())`,
      [g.cuenta],
    );
    assert.strictEqual(
      await fallaEnPersona(db, cuenta, ACEPTAR, [g.negocio, resumen(token)]),
      "CV085",
    );
    const r = await db.query<{ n: number }>(
      "select count(*)::int as n from identidad.membresia where cuenta_id = $1",
      [cuenta],
    );
    assert.strictEqual(r.rows[0]?.n, 0, "no entró");
  });
});

describe("RF-NEG-15, RF-NEG-05: la lista cerrada de las puertas que dan acceso", () => {
  const consultar = async <T>(sql: string) => (await db.query<T>(sql)).rows;

  it("RF-NEG-15: toda función que escribe un acceso está en la lista, y las que lo dan miran la app", async () => {
    assert.deepStrictEqual(await revisarPuertasQueDanAcceso(consultar), []);
    assert.include(Object.keys(PUERTAS_QUE_DAN_ACCESO), "identidad.invitar");
  });

  it("RF-NEG-05: una puerta inventada que suma a alguien hace fallar la revisión", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`create function identidad.sumar_sin_mirar(p uuid) returns void language sql
        set search_path = pg_catalog, pg_temp
        as $f$ insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values (p, p, p, 'dueno') $f$`);
      const faltas = await revisarPuertasQueDanAcceso(consultar);
      assert.lengthOf(faltas, 1);
      assert.include(faltas[0], "identidad.sumar_sin_mirar");
    });
  });

  it.each([
    [
      "update only",
      "language sql set search_path = pg_catalog, pg_temp as $f$ update only identidad.asignacion set rol_codigo = 'dueno' where id = p $f$",
    ],
    [
      "merge",
      "language sql set search_path = pg_catalog, pg_temp as $f$ merge into identidad.asignacion a using (select p as x) q on a.id = q.x when matched then update set rol_codigo = 'dueno' $f$",
    ],
    [
      "el nombre entre comillas",
      `language sql set search_path = pg_catalog, pg_temp as $f$ update "identidad"."asignacion" set rol_codigo = 'dueno' where id = p $f$`,
    ],
    [
      "una orden armada en el momento",
      "language plpgsql set search_path = pg_catalog, pg_temp as $f$ begin execute format('update %I.%I set rol_codigo = ''dueno''', 'identidad', 'asignacion'); end $f$",
    ],
    [
      "begin atomic",
      "language sql set search_path = pg_catalog, pg_temp begin atomic update identidad.asignacion set rol_codigo = 'dueno' where id = p; end",
    ],
  ])("RF-NEG-15: ve también la que escribe con %s", async (_, cuerpo) => {
    await enTransaccion(db, async () => {
      await db.exec(`create function identidad.sumar_sin_mirar(p uuid) returns void ${cuerpo}`);
      const faltas = await revisarPuertasQueDanAcceso(consultar);
      assert.lengthOf(faltas, 1);
      assert.include(faltas[0], "identidad.sumar_sin_mirar");
    });
  });

  it.each([
    [
      "identidad.invitar",
      "pide el permiso sin decir que da un acceso",
      "p_local is null, p_sesion, true)",
      "p_local is null, p_sesion, false)",
    ],
    [
      "identidad.decidir_pedido",
      "solo la nombra en un comentario",
      "perform identidad.exigir_app_que_vale(v_actor);",
      "-- identidad.exigir_app_que_vale(v_actor)",
    ],
    [
      "identidad.exigir_permiso",
      "vuelve a la versión de antes",
      "perform identidad.exigir_app_que_vale(v_cuenta);",
      "",
    ],
  ])("RF-NEG-15: ve que %s ya no mira la app si %s", async (funcion, _, de, a) => {
    await enTransaccion(db, async () => {
      const [f] = await consultar<{ d: string }>(
        `select pg_get_functiondef('${funcion}'::regproc) as d`,
      );
      const nueva = (f?.d ?? "").replace(de, a);
      assert.notStrictEqual(nueva, f?.d, "la prueba no cambió nada");
      await db.exec(nueva);
      const faltas = await revisarPuertasQueDanAcceso(consultar);
      assert.lengthOf(faltas, 1);
      assert.include(faltas[0], funcion);
    });
  });

  it("RF-NEG-15: una puerta de la lista que deja de mirar la app también", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`create or replace function identidad.invitar(p_op_id uuid, p_sesion uuid, p_correo text, p_rol text, p_local uuid)
        returns table(id uuid, vence_en timestamptz, token text) language plpgsql security definer
        set search_path = pg_catalog, pg_temp
        as $f$ begin insert into identidad.invitacion (tenant_id) values (null); end $f$`);
      const faltas = await revisarPuertasQueDanAcceso(consultar);
      assert.lengthOf(faltas, 1);
      assert.include(faltas[0], "identidad.invitar");
    });
  });
});
