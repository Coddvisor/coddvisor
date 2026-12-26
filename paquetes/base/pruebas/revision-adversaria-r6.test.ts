// Lo que encontró la revisión adversaria de Talento R6 (RF-TAL-18, RF-TAL-20,
// RF-NEG-04 y RF-NEG-05) en la base: el correo de una invitación que queda
// guardado, la huella que lo confirma, la invitación de quien ya no puede dar
// acceso y lo que la aplicación lee directo. Cada prueba falló antes de su
// corrección. Lo que pasa a la vez va en las carreras del servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import {
  conAppQueVale,
  enNegocio,
  enPersona,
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

/** Una sesión de la cuenta con su app de códigos, que ya vale, y su segundo paso dado y vigente. */
async function sesionConSegundoPaso(cuenta: string): Promise<string> {
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
    [sesion, cuenta, resumen(sesion)],
  );
  await db.query(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [cuenta, sesion],
  );
  await conAppQueVale(db, cuenta);
  return sesion;
}

async function conPlan(g: Negocio, plan = "varias_sedes"): Promise<void> {
  await db.query(
    "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), $2, now() - interval '1 minute')",
    [g.negocio, plan],
  );
}

interface Invitacion {
  id: string;
  token: string;
}

/** La cuenta invita un correo con un rol, con su segundo paso; devuelve el id y el token del enlace. */
async function invitarComo(
  g: Negocio,
  cuenta: string,
  correo: string,
  rol: string,
  local: string | null,
  op: string = crypto.randomUUID(),
): Promise<Invitacion> {
  const sesion = await sesionConSegundoPaso(cuenta);
  const r = await enNegocio(
    db,
    g,
    () =>
      db.query<Invitacion>("select id, token from identidad.invitar($1, $2, $3, $4, $5)", [
        op,
        sesion,
        correo,
        rol,
        local,
      ]),
    cuenta,
  );
  return r.rows[0] as Invitacion;
}

/** El código de error de aceptar la invitación, o null si se aceptó. */
const aceptar = (cuenta: string, g: Negocio, token: string) =>
  enPersona(db, cuenta, () =>
    codigoDeError(db, "select identidad.aceptar_invitacion($1, $2)", [g.negocio, resumen(token)]),
  );

const cancelar = (g: Negocio, id: string, cuenta = g.cuenta) =>
  enNegocio(
    db,
    g,
    () =>
      codigoDeError(db, "select identidad.cancelar_invitacion($1, $2)", [crypto.randomUUID(), id]),
    cuenta,
  );

const correoDe = async (cuenta: string) =>
  (await db.query<{ c: string }>("select correo as c from control.cuenta where id = $1", [cuenta]))
    .rows[0]?.c as string;

const membresiaDe = async (g: Negocio, cuenta: string) =>
  (
    await db.query<{ id: string; version: number; situacion: string }>(
      "select id, version, situacion from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, cuenta],
    )
  ).rows[0] as { id: string; version: number; situacion: string };

/** Cambia la situación de otra membresía como cuenta (el principal, si no se dice). */
async function cambiarSituacion(
  g: Negocio,
  cuentaDeLaMembresia: string,
  hacia: string,
  cuenta = g.cuenta,
) {
  const m = await membresiaDe(g, cuentaDeLaMembresia);
  const sesion = await sesionConSegundoPaso(cuenta);
  return enNegocio(
    db,
    g,
    () =>
      codigoDeError(db, "select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, $4)", [
        sesion,
        m.id,
        m.version,
        hacia,
      ]),
    cuenta,
  );
}

const invitacion = async (id: string) =>
  (
    await db.query<{ situacion: string; correo: string | null }>(
      "select situacion, correo from identidad.invitacion where id = $1",
      [id],
    )
  ).rows[0];

/** Cuántas altas permitidas guardan todavía ese correo. */
const altasCon = async (correo: string) =>
  (
    await db.query<{ n: number }>(
      "select count(*)::int as n from control.alta_permitida where correo = $1",
      [correo],
    )
  ).rows[0]?.n;

/** Vence la invitación y su alta (el reloj, como el dueño de la base) y corre y confirma una vuelta de anonimizar_vencidos. */
async function vencerYCorrerElTrabajo(id: string) {
  await db.exec("begin");
  try {
    await db.query(
      "update identidad.invitacion set vence_en = now() - interval '1 day' where id = $1",
      [id],
    );
    await db.query(
      `update control.alta_permitida set vigente_desde = now() - interval '8 days',
         vigente_hasta = now() - interval '1 day' where invitacion_id = $1`,
      [id],
    );
    await db.exec("set local role coddvisor_trabajos");
    await db.query("select empleo.trabajo_anonimizar_vencidos(500, null)");
    await db.exec("commit");
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

describe("RF-TAL-20: el correo de una invitación que no está pendiente no queda guardado", () => {
  it("RF-TAL-20: cancelar cambia el correo de su alta permitida por un marcador, y el trabajo no lo devuelve", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const correo = `cancelada-${crypto.randomUUID()}@ejemplo.pe`;
    const inv = await invitarComo(g, g.cuenta, correo, "vendedor", g.local);
    assert.isNull(await cancelar(g, inv.id));
    assert.strictEqual(
      await altasCon(correo),
      0,
      "la invitación cancelada guarda el correo en su alta",
    );
    const alta = await db.query<{ correo: string; estado: string }>(
      "select correo, estado from control.alta_permitida where invitacion_id = $1",
      [inv.id],
    );
    assert.match(alta.rows[0]?.correo ?? "", /^cancelada:/);
    assert.strictEqual(alta.rows[0]?.estado, "inactivo");
    await vencerYCorrerElTrabajo(inv.id);
    assert.deepStrictEqual(await invitacion(inv.id), { situacion: "cancelada", correo: null });
    assert.strictEqual(await altasCon(correo), 0);
  });

  it("RF-TAL-20: aceptar cambia el correo del alta de la invitación por un marcador", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const persona = await cuentaDePrueba(db);
    const correo = await correoDe(persona);
    const inv = await invitarComo(g, g.cuenta, correo, "vendedor", g.local);
    assert.isNull(await aceptar(persona, g, inv.token));
    const alta = await db.query<{ correo: string; estado: string }>(
      "select correo, estado from control.alta_permitida where invitacion_id = $1",
      [inv.id],
    );
    assert.match(alta.rows[0]?.correo ?? "", /^aceptada:/);
    assert.strictEqual(alta.rows[0]?.estado, "inactivo");
  });

  it("RF-TAL-16: olvidar a la persona vacía y vence su invitación pendiente, y su alta no guarda el correo", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const correo = `olvidada-${crypto.randomUUID()}@ejemplo.pe`;
    const persona = await cuentaDePrueba(db, correo);
    const inv = await invitarComo(g, g.cuenta, correo, "vendedor", g.local);
    await enPersona(db, persona, () =>
      db.query("select empleo.olvidar_persona(gen_random_uuid())"),
    );
    assert.deepStrictEqual(await invitacion(inv.id), { situacion: "vencida", correo: null });
    assert.strictEqual(await altasCon(correo), 0);
    await vencerYCorrerElTrabajo(inv.id);
    assert.deepStrictEqual(await invitacion(inv.id), { situacion: "vencida", correo: null });
    assert.strictEqual(await altasCon(correo), 0);
  });

  it("RF-TAL-20: el trabajo vence también la invitación pendiente cuya alta ya no está activa", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const correo = `sin-alta-${crypto.randomUUID()}@ejemplo.pe`;
    const inv = await invitarComo(g, g.cuenta, correo, "vendedor", g.local);
    // Como el dueño de la base: el alta quedó inactiva con el correo, y la invitación, pendiente.
    await db.query(
      "update control.alta_permitida set estado = 'inactivo' where invitacion_id = $1",
      [inv.id],
    );
    await vencerYCorrerElTrabajo(inv.id);
    assert.deepStrictEqual(await invitacion(inv.id), { situacion: "vencida", correo: null });
    assert.strictEqual(await altasCon(correo), 0);
  });

  it("RNF-PRI-01: la huella de invitar no confirma el correo, ni con SHA-256 sin sal ni después de vaciar la invitación", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const correo = `huella-${crypto.randomUUID()}@ejemplo.pe`;
    const inv = await invitarComo(g, g.cuenta, correo, "encargado", g.local);
    const pedido = "jsonb_build_object('correo', $2::text, 'rol', 'encargado', 'local', $3::uuid)";
    const sinSal = await db.query<{ n: number }>(
      `select count(*)::int as n from identidad.operacion o where o.tenant_id = $1
         and o.huella = encode(sha256(convert_to(${pedido}::text, 'UTF8')), 'hex')`,
      [g.negocio, correo, g.local],
    );
    assert.strictEqual(sinSal.rows[0]?.n, 0, "la huella es el SHA-256 sin sal del correo");
    assert.isNull(await cancelar(g, inv.id));
    const conLaBase = await db.query<{ n: number }>(
      `select count(*)::int as n from identidad.operacion o where o.tenant_id = $1
         and o.huella = identidad.huella(${pedido})`,
      [g.negocio, correo, g.local],
    );
    assert.strictEqual(
      conLaBase.rows[0]?.n,
      0,
      "la huella sigue confirmando el correo de la invitación vaciada",
    );
  });
});

describe("02 BD-01: la aplicación no lee directo las invitaciones ni las operaciones de identidad", () => {
  it("RF-TAL-18: ni la vendedora ni la dueña leen identidad.invitacion ni identidad.operacion con un select", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    await invitarComo(
      g,
      g.cuenta,
      `pendiente-${crypto.randomUUID()}@ejemplo.pe`,
      "vendedor",
      g.local,
    );
    const vendedora = await integrante(db, g, "vendedor");
    for (const cuenta of [vendedora, g.cuenta]) {
      for (const sql of [
        "select correo, token_resumen from identidad.invitacion",
        "select huella, resultado from identidad.operacion",
      ]) {
        assert.strictEqual(
          await enNegocio(db, g, () => codigoDeError(db, sql), cuenta),
          "42501",
          `${sql} se lee directo`,
        );
      }
    }
  });
});

describe("RF-NEG-05: el acceso lo da quien todavía puede darlo", () => {
  it("RF-NEG-04: dar de baja a un dueño cancela sus invitaciones pendientes, y su enlace ya no se acepta", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const persona = await cuentaDePrueba(db);
    const inv = await invitarComo(g, socio, await correoDe(persona), "encargado", g.local);
    assert.isNull(await cambiarSituacion(g, socio, "de_baja"));
    assert.deepStrictEqual(await invitacion(inv.id), { situacion: "cancelada", correo: null });
    assert.strictEqual(await altasCon(await correoDe(persona)), 1, "solo la propia de la cuenta");
    assert.strictEqual(await aceptar(persona, g, inv.token), "CV085");
    assert.isUndefined(await membresiaDe(g, persona));
  });

  it("RF-TAL-18: suspender cancela también sus invitaciones pendientes", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const correo = `de-un-suspendido-${crypto.randomUUID()}@ejemplo.pe`;
    const inv = await invitarComo(g, socio, correo, "vendedor", g.local);
    assert.isNull(await cambiarSituacion(g, socio, "suspendida"));
    assert.deepStrictEqual(await invitacion(inv.id), { situacion: "cancelada", correo: null });
    assert.strictEqual(await altasCon(correo), 0);
  });

  it("RF-NEG-05: aceptar exige que quien invitó todavía pueda dar ese rol", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const persona = await cuentaDePrueba(db);
    const inv = await invitarComo(g, socio, await correoDe(persona), "encargado", g.local);
    // Como el dueño de la base: el socio ya no tiene un rol que dé encargados.
    await db.query(
      "update identidad.asignacion set rol_codigo = 'contador' where tenant_id = $1 and membresia_id = $2",
      [g.negocio, (await membresiaDe(g, socio)).id],
    );
    assert.strictEqual(await aceptar(persona, g, inv.token), "CV085");
    assert.isUndefined(await membresiaDe(g, persona));
  });

  it("RF-NEG-04: una invitación con el rol de dueño la cancela solo el principal (CV089)", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const inv = await invitarComo(
      g,
      g.cuenta,
      `otro-dueno-${crypto.randomUUID()}@ejemplo.pe`,
      "dueno",
      null,
    );
    assert.strictEqual(await cancelar(g, inv.id, socio), "CV089");
    assert.strictEqual((await invitacion(inv.id))?.situacion, "pendiente");
    assert.isNull(await cancelar(g, inv.id));
  });

  it("RF-TAL-18: aceptar revisa otra vez el tope del plan (CV084)", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g, "contrata_seguido");
    const persona = await cuentaDePrueba(db);
    const inv = await invitarComo(g, g.cuenta, await correoDe(persona), "vendedor", g.local);
    // Después de invitar, el negocio pasó al plan gratis: solo la dueña (lo hace quien cobra).
    await db.query(
      "update configuracion.plan_del_negocio set vigente_hasta = now() where tenant_id = $1 and vigente_hasta is null",
      [g.negocio],
    );
    await db.query(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'gratis', now())",
      [g.negocio],
    );
    assert.strictEqual(await aceptar(persona, g, inv.token), "CV084");
    assert.isUndefined(await membresiaDe(g, persona));
  });
});

describe("RF-TAL-18: a quien está de baja se lo vuelve a invitar", () => {
  it("RF-TAL-18: reactivar a quien está de baja no se hace (CV092), ni el principal ni otro dueño", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const otroDueno = await integrante(db, g, "dueno");
    assert.isNull(await cambiarSituacion(g, otroDueno, "de_baja"));
    assert.strictEqual(await cambiarSituacion(g, otroDueno, "activa", socio), "CV092");
    assert.strictEqual(await cambiarSituacion(g, otroDueno, "activa"), "CV092");
    assert.strictEqual((await membresiaDe(g, otroDueno)).situacion, "de_baja");
  });

  it("RF-TAL-18: repetir aceptar_invitacion después de la baja da error y no deja el negocio abierto", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const persona = await cuentaDePrueba(db);
    const inv = await invitarComo(g, g.cuenta, await correoDe(persona), "vendedor", g.local);
    assert.isNull(await aceptar(persona, g, inv.token));
    assert.isNull(await cambiarSituacion(g, persona, "de_baja"));
    const visibles = await enPersona(db, persona, async () => {
      const codigo = await codigoDeError(db, "select identidad.aceptar_invitacion($1, $2)", [
        g.negocio,
        resumen(inv.token),
      ]);
      assert.strictEqual(codigo, "CV085");
      return (
        await db.query<{ n: number }>("select count(*)::int as n from nucleo.establecimiento")
      ).rows[0]?.n;
    });
    assert.strictEqual(visibles, 0, "quien está de baja ve las filas del negocio");
  });
});

describe("02 crecimiento: olvidar busca las altas de su correo por un índice", () => {
  it("RF-TAL-16: la consulta de olvidar_cuenta sobre control.alta_permitida usa un índice por correo", async () => {
    await db.exec("begin");
    try {
      await db.exec("set local enable_seqscan = off");
      const plan = (
        await db.query<{ "QUERY PLAN": string }>(
          `explain select a.invitacion_id, a.negocio_id from control.alta_permitida a
             where a.correo = pg_catalog.lower('x@ejemplo.pe') and a.invitacion_id is not null
             order by a.negocio_id, a.invitacion_id`,
        )
      ).rows
        .map((r) => r["QUERY PLAN"])
        .join("\n");
      assert.match(
        plan,
        /Index Cond: \(correo =/,
        `olvidar recorre todas las altas de invitación del sistema:\n${plan}`,
      );
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("principio 7: el mismo op_id después de vaciar la invitación", () => {
  it("RF-TAL-18: repetir invitar con el op_id de una invitación cancelada y otro correo devuelve la original y no invita a nadie nuevo", async () => {
    // Conducta aceptada: al vaciarse la invitación, su huella deja de llevar el
    // correo (RNF-PRI-01) y la repetición ya no puede revisar que sea el mismo.
    const g = await negocioNuevo(db);
    await conPlan(g);
    const op = crypto.randomUUID();
    const primera = await invitarComo(
      g,
      g.cuenta,
      `a-${crypto.randomUUID()}@ejemplo.pe`,
      "vendedor",
      g.local,
      op,
    );
    assert.isNull(await cancelar(g, primera.id));
    const otro = `b-${crypto.randomUUID()}@ejemplo.pe`;
    const repetida = await invitarComo(g, g.cuenta, otro, "vendedor", g.local, op);
    assert.deepStrictEqual(repetida, primera, "la invitación original, con su mismo enlace");
    const n = await db.query<{ n: number }>(
      "select count(*)::int as n from identidad.invitacion where tenant_id = $1",
      [g.negocio],
    );
    assert.strictEqual(n.rows[0]?.n, 1, "no nace otra invitación");
    assert.strictEqual(await altasCon(otro), 0, "el otro correo no recibe un alta");
  });
});

describe("RF-NEG-05: aceptar revisa que quien invitó todavía pueda invitar en ese local", () => {
  /** Un rol de prueba del catálogo (como el dueño de la base), con lo que da y su permiso de invitar. */
  async function rolDePrueba(codigo: string, alcance: string, invitaSoloEnSuLocal: boolean | null) {
    await db.query(
      "insert into identidad.rol (codigo, clave_de_texto, orden, alcance) values ($1, $1, 99, $2) on conflict do nothing",
      [codigo, alcance],
    );
    await db.query(
      "insert into identidad.rol_que_se_da (rol_codigo, rol_dado) values ($1, 'encargado'), ($1, 'vendedor') on conflict do nothing",
      [codigo],
    );
    if (invitaSoloEnSuLocal !== null) {
      await db.query(
        "insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo, es_solo_de_su_local) values ($1, 'identidad.invitar', $2) on conflict do nothing",
        [codigo, invitaSoloEnSuLocal],
      );
    }
  }

  async function otroLocal(g: Negocio): Promise<string> {
    const id = crypto.randomUUID();
    await db.query(
      `insert into nucleo.establecimiento (tenant_id, id, empresa_id, nombre, direccion, distrito, zona_horaria)
         select tenant_id, $2, empresa_id, 'Segundo local', 'Calle 2', 'Distrito 2', 'UTC'
         from nucleo.establecimiento where tenant_id = $1 and id = $3`,
      [g.negocio, id, g.local],
    );
    return id;
  }

  it("RF-NEG-05: quien invitó ya no tiene identidad.invitar, aunque su rol todavía dé ese rol: CV085", async () => {
    await rolDePrueba("prueba_da_sin_invitar", "negocio", null);
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const persona = await cuentaDePrueba(db);
    const inv = await invitarComo(g, socio, await correoDe(persona), "encargado", g.local);
    await db.query(
      "update identidad.asignacion set rol_codigo = 'prueba_da_sin_invitar' where tenant_id = $1 and membresia_id = $2",
      [g.negocio, (await membresiaDe(g, socio)).id],
    );
    assert.strictEqual(await aceptar(persona, g, inv.token), "CV085");
    assert.isUndefined(await membresiaDe(g, persona));
  });

  it("RF-NEG-05: quien invitó solo invita ahora en otro local: CV085", async () => {
    await rolDePrueba("prueba_invita_en_su_local", "local", true);
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const persona = await cuentaDePrueba(db);
    const inv = await invitarComo(g, socio, await correoDe(persona), "vendedor", g.local);
    await db.query(
      "update identidad.asignacion set rol_codigo = 'prueba_invita_en_su_local', establecimiento_id = $3 where tenant_id = $1 and membresia_id = $2",
      [g.negocio, (await membresiaDe(g, socio)).id, await otroLocal(g)],
    );
    assert.strictEqual(await aceptar(persona, g, inv.token), "CV085");
    assert.isUndefined(await membresiaDe(g, persona));
  });

  it("RF-NEG-05: quien invita solo en su local sigue dando acceso en ese local", async () => {
    await rolDePrueba("prueba_invita_en_su_local", "local", true);
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const persona = await cuentaDePrueba(db);
    const inv = await invitarComo(g, socio, await correoDe(persona), "vendedor", g.local);
    await db.query(
      "update identidad.asignacion set rol_codigo = 'prueba_invita_en_su_local', establecimiento_id = $3 where tenant_id = $1 and membresia_id = $2",
      [g.negocio, (await membresiaDe(g, socio)).id, g.local],
    );
    assert.isNull(await aceptar(persona, g, inv.token));
    assert.strictEqual((await membresiaDe(g, persona)).situacion, "activa");
  });
});
