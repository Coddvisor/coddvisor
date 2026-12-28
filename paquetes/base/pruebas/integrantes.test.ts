// Talento R6: integrantes que publican y revisan (RF-TAL-18, RF-NEG-05 y
// RF-NEG-04). Los permisos de fábrica, la membresía vigente en cada puerta de
// empleo, los locales donde vale un permiso, invitar y aceptar, cambiar el rol,
// suspender, reactivar y dar de baja, y la postulación propia de quien después
// se suma al negocio. Lo que pasa a la vez va en las carreras del servidor.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { comoElFlujo } from "./restaurar.ts";
import {
  avisoVisible,
  conAppQueVale,
  type Equipo,
  enDias,
  enNegocio,
  enPersona,
  equipo,
  integrante,
  LLAVE,
  type Negocio,
  negocioNuevo,
  personaConPerfil,
  postulacionCon,
  postularComo,
  proponer,
  resumen,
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

/** Una sesión de la cuenta, con su segundo paso dado y vigente. */
async function sesionConSegundoPaso(cuenta: string, dado = true): Promise<string> {
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values ($1, $2, $3, now() + interval '1 hour', 'google')",
    [sesion, cuenta, resumen(sesion)],
  );
  if (dado) {
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
    await conAppQueVale(db, cuenta);
  }
  return sesion;
}

/** El negocio pasa al plan intermedio: tres integrantes. */
async function conPlan(g: Negocio, plan = "contrata_seguido"): Promise<void> {
  await db.query(
    "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), $2, now() - interval '1 minute')",
    [g.negocio, plan],
  );
}

/** Un segundo local del negocio, escrito como el dueño de la base. */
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

interface Invitacion {
  id: string;
  token: string;
}

/** El dueño invita un correo con un rol; devuelve el id y el token del enlace, que da la base. */
async function invitar(
  g: Negocio,
  sesion: string,
  correo: string,
  rol: string,
  local: string | null = null,
  op: string = crypto.randomUUID(),
): Promise<Invitacion> {
  const r = await enNegocio(db, g, () =>
    db.query<Invitacion>("select id, token from identidad.invitar($1, $2, $3, $4, $5)", [
      op,
      sesion,
      correo,
      rol,
      local,
    ]),
  );
  return r.rows[0] as Invitacion;
}

/** La cuenta acepta la invitación con su token, como persona abierta. */
function aceptar(cuenta: string, g: Negocio, token: string): Promise<string> {
  return enPersona(db, cuenta, async () => {
    const r = await db.query<{ m: string }>("select identidad.aceptar_invitacion($1, $2) as m", [
      g.negocio,
      resumen(token),
    ]);
    return r.rows[0]?.m as string;
  });
}

/** El código de error de una sentencia dentro del contexto que abre fn. */
async function falla(
  abrir: (fn: () => Promise<unknown>) => Promise<unknown>,
  sql: string,
  p: unknown[],
) {
  let codigo: string | null = null;
  await abrir(async () => {
    codigo = await codigoDeError(db, sql, p);
  });
  return codigo;
}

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

const tienePermiso = (g: Negocio, cuenta: string, permiso: string, local: string | null) =>
  enNegocio(
    db,
    g,
    async () =>
      (
        await db.query<{ ok: boolean }>("select identidad.tiene_permiso($1, $2) as ok", [
          permiso,
          local,
        ])
      ).rows[0]?.ok,
    cuenta,
  );

describe("RF-NEG-05: los permisos de fábrica", () => {
  it("RF-NEG-05: el dueño invita, administra y enciende módulos en todo el negocio; el encargado publica y revisa en su local; vendedor y contador, nada", async () => {
    const r = await db.query<{ rol: string; permiso: string; solo: boolean }>(
      `select rol_codigo as rol, permiso_codigo as permiso, es_solo_de_su_local as solo
         from identidad.permiso_de_rol where estado = 'activo' order by 1, 2`,
    );
    assert.deepStrictEqual(r.rows, [
      { rol: "dueno", permiso: "configuracion.modulos", solo: false },
      { rol: "dueno", permiso: "identidad.administrar", solo: false },
      { rol: "dueno", permiso: "identidad.invitar", solo: false },
      { rol: "dueno", permiso: "identidad.tiempos_de_sesion", solo: false },
      { rol: "dueno", permiso: "talento.publicar_avisos", solo: false },
      { rol: "dueno", permiso: "talento.revisar_postulantes", solo: false },
      { rol: "dueno", permiso: "tesoreria.medios_de_cobro", solo: false },
      { rol: "encargado", permiso: "talento.publicar_avisos", solo: true },
      { rol: "encargado", permiso: "talento.revisar_postulantes", solo: true },
    ]);
    const graves = await db.query<{ codigo: string }>(
      "select codigo from identidad.permiso where es_grave and estado = 'activo' order by 1",
    );
    assert.deepStrictEqual(
      graves.rows.map((f) => f.codigo),
      ["identidad.administrar", "identidad.invitar"],
    );
  });

  it("RF-NEG-05: qué rol da cada rol es un dato; el dueño da los cuatro y solo el principal da el de dueño", async () => {
    const r = await db.query<{ quien: string; da: string }>(
      "select rol_codigo as quien, rol_dado as da from identidad.rol_que_se_da where estado = 'activo' order by 1, 2",
    );
    assert.deepStrictEqual(r.rows, [
      { quien: "dueno", da: "contador" },
      { quien: "dueno", da: "dueno" },
      { quien: "dueno", da: "encargado" },
      { quien: "dueno", da: "vendedor" },
    ]);
    const solo = await db.query<{ codigo: string }>(
      "select codigo from identidad.rol where es_solo_del_principal and estado = 'activo'",
    );
    assert.deepStrictEqual(
      solo.rows.map((f) => f.codigo),
      ["dueno"],
    );
  });
});

describe("RF-TAL-18: la membresía se revisa en cada puerta", () => {
  it("RF-TAL-18: un integrante suspendido dentro de la transacción recibe CV042, como un negocio que no es suyo", async () => {
    const g = await negocioNuevo(db);
    const socio = await integrante(db, g, "dueno");
    const codigo = await falla(
      (fn) =>
        enNegocio(
          db,
          g,
          async () => {
            await db.exec("reset role");
            await db.query(
              "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
              [g.negocio, socio],
            );
            await db.exec("set local role coddvisor_app");
            await fn();
            await db.exec("reset role");
            await db.query(
              "update identidad.membresia set situacion = 'activa' where tenant_id = $1 and cuenta_id = $2",
              [g.negocio, socio],
            );
            await db.exec("set local role coddvisor_app");
          },
          socio,
        ),
      "select empleo.revisar_permiso('talento.publicar_avisos', $1)",
      [g.local],
    );
    assert.strictEqual(codigo, "CV042");
  });

  it("RF-TAL-18: sin el permiso, CV044; con el permiso solo en otro local, CV043", async () => {
    const g = await negocioNuevo(db);
    const vendedor = await integrante(db, g, "vendedor");
    assert.strictEqual(
      await falla(
        (fn) => enNegocio(db, g, fn, vendedor),
        "select empleo.revisar_permiso('talento.publicar_avisos', $1)",
        [g.local],
      ),
      "CV044",
    );
    const otro = await otroLocal(g);
    const encargada = await cuentaDePrueba(db);
    const m = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id) values ($1, $2, $3)",
      [g.negocio, m, encargada],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id) values ($1, gen_random_uuid(), $2, 'encargado', $3)",
      [g.negocio, m, otro],
    );
    assert.strictEqual(
      await falla(
        (fn) => enNegocio(db, g, fn, encargada),
        "select empleo.revisar_permiso('talento.revisar_postulantes', $1)",
        [g.local],
      ),
      "CV043",
    );
  });

  it("RF-TAL-18: los locales donde vale un permiso: el dueño, todos; la encargada, el suyo; el vendedor, ninguno", async () => {
    const g = await negocioNuevo(db);
    const otro = await otroLocal(g);
    const vendedor = await integrante(db, g, "vendedor");
    const encargada = await cuentaDePrueba(db);
    const m = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id) values ($1, $2, $3)",
      [g.negocio, m, encargada],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo, establecimiento_id) values ($1, gen_random_uuid(), $2, 'encargado', $3)",
      [g.negocio, m, otro],
    );
    const locales = (cuenta: string) =>
      enNegocio(
        db,
        g,
        async () =>
          (
            await db.query<{ l: string }>(
              "select l from identidad.locales_con_permiso('talento.revisar_postulantes') l order by 1",
            )
          ).rows.map((f) => f.l),
        cuenta,
      );
    assert.sameMembers(await locales(g.cuenta), [g.local, otro]);
    assert.deepStrictEqual(await locales(encargada), [otro]);
    assert.deepStrictEqual(await locales(vendedor), []);
  });
});

describe("RF-TAL-18: invitar y aceptar", () => {
  it("RF-TAL-18: el tope de integrantes es un derecho del plan: en el gratis solo el dueño; en el intermedio, tres", async () => {
    const g = await negocioNuevo(db);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    const llamar = (correo: string) =>
      falla(
        (fn) => enNegocio(db, g, fn),
        "select identidad.invitar(gen_random_uuid(), $1, $2, 'vendedor', $3)",
        [sesion, correo, g.local],
      );
    assert.strictEqual(await llamar("una@example.com"), "CV084");
    await conPlan(g);
    assert.isNull(await llamar("una@example.com"));
    assert.isNull(await llamar("dos@example.com"));
    // La dueña, más dos invitaciones pendientes: tres. La cuarta, no.
    assert.strictEqual(await llamar("tres@example.com"), "CV084");
  });

  it("RF-TAL-18: invitar pide el segundo paso dado en esta sesión (CV088)", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const sinPaso = await sesionConSegundoPaso(g.cuenta, false);
    assert.strictEqual(
      await falla(
        (fn) => enNegocio(db, g, fn),
        "select identidad.invitar(gen_random_uuid(), $1, 'x@example.com', 'vendedor', $2)",
        [sinPaso, g.local],
      ),
      "CV088",
    );
  });

  it("RF-TAL-18: el mismo op_id no invita dos veces y devuelve el mismo enlace", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    const op = crypto.randomUUID();
    const a = await invitar(g, sesion, "repetida@example.com", "vendedor", g.local, op);
    const b = await invitar(g, sesion, "repetida@example.com", "vendedor", g.local, op);
    assert.deepStrictEqual(b, a);
    const filas = await db.query<{ n: number }>(
      "select count(*)::int as n from identidad.invitacion where tenant_id = $1",
      [g.negocio],
    );
    assert.strictEqual(filas.rows[0]?.n, 1);
    // El enlace vale; el token no se guarda en claro.
    const guardado = await db.query<{ t: string }>(
      "select token_resumen as t from identidad.invitacion where id = $1",
      [a.id],
    );
    assert.strictEqual(guardado.rows[0]?.t, resumen(a.token));
    // Con otro correo, el mismo op_id es CV051.
    const otros = (correo: string, rol: string) =>
      falla((fn) => enNegocio(db, g, fn), "select identidad.invitar($1, $2, $3, $4, $5)", [
        op,
        sesion,
        correo,
        rol,
        g.local,
      ]);
    assert.strictEqual(await otros("otra@example.com", "vendedor"), "CV051");
    const cuenta = await cuentaDePrueba(db, "repetida@example.com");
    assert.isString(await aceptar(cuenta, g, a.token));
    // Aceptada, la huella ya no lleva el correo: repetir da lo mismo, y con otro rol, CV051.
    assert.deepStrictEqual(
      await invitar(g, sesion, "repetida@example.com", "vendedor", g.local, op),
      a,
    );
    assert.strictEqual(await otros("repetida@example.com", "encargado"), "CV051");
  });

  it("RF-TAL-18: el enlace vale una vez, solo para el correo invitado, y el correo se vacía al aceptar", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    const inv = await invitar(g, sesion, "Invitada@Example.com", "encargado", g.local);
    // El alta permitida nace con la invitación y vence con ella.
    const alta = await db.query<{ hasta: Date | null }>(
      "select vigente_hasta as hasta from control.alta_permitida where invitacion_id = $1",
      [inv.id],
    );
    assert.isNotNull(alta.rows[0]?.hasta);

    const otra = await cuentaDePrueba(db);
    assert.strictEqual(
      await falla((fn) => enPersona(db, otra, fn), "select identidad.aceptar_invitacion($1, $2)", [
        g.negocio,
        resumen(inv.token),
      ]),
      "CV086",
    );
    const invitada = await cuentaDePrueba(db, "invitada@example.com");
    const m = await aceptar(invitada, g, inv.token);
    // Repetirlo con la misma cuenta devuelve la misma membresía.
    assert.strictEqual(await aceptar(invitada, g, inv.token), m);
    const fila = await db.query<{ correo: string | null; situacion: string }>(
      "select correo, situacion from identidad.invitacion where id = $1",
      [inv.id],
    );
    assert.deepStrictEqual(fila.rows[0], { correo: null, situacion: "aceptada" });
    assert.isTrue(await tienePermiso(g, invitada, "talento.revisar_postulantes", g.local));
    // Otra cuenta con el mismo correo no lo usa otra vez.
    assert.strictEqual(
      await falla((fn) => enPersona(db, otra, fn), "select identidad.aceptar_invitacion($1, $2)", [
        g.negocio,
        resumen(inv.token),
      ]),
      "CV085",
    );
  });

  it("RF-NEG-05: el rol que se da sale del catálogo: sin su fila, CV087", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    await db.exec("begin");
    try {
      await db.query(
        "update identidad.rol_que_se_da set estado = 'inactivo' where rol_codigo = 'dueno' and rol_dado = 'contador'",
      );
      await db.exec("set local role coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, g.cuenta, g.negocio]);
      const codigo = await codigoDeError(
        db,
        "select identidad.invitar(gen_random_uuid(), $1, 'contadora@example.com', 'contador', null)",
        [sesion],
      );
      assert.strictEqual(codigo, "CV087");
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-NEG-05: un rol de un local pide su local, y uno de todo el negocio no lleva local", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    for (const [rol, local] of [
      ["encargado", null],
      ["contador", g.local],
    ] as const)
      assert.strictEqual(
        await falla(
          (fn) => enNegocio(db, g, fn),
          "select identidad.invitar(gen_random_uuid(), $1, 'x@example.com', $2, $3)",
          [sesion, rol, local],
        ),
        "22023",
      );
  });
});

describe("RF-NEG-04: varios dueños y un dueño principal", () => {
  it("RF-NEG-04: un dueño que no es el principal no da el rol de dueño ni toca a otro dueño (CV089)", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const socio = await integrante(db, g, "dueno");
    const otroSocio = await integrante(db, g, "dueno");
    const sesion = await sesionConSegundoPaso(socio);
    const comoSocio = (fn: () => Promise<unknown>) => enNegocio(db, g, fn, socio);
    assert.strictEqual(
      await falla(
        comoSocio,
        "select identidad.invitar(gen_random_uuid(), $1, 'duena@example.com', 'dueno', null)",
        [sesion],
      ),
      "CV089",
    );
    const m = await membresiaDe(g, otroSocio);
    assert.strictEqual(
      await falla(
        comoSocio,
        "select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, 'suspendida')",
        [sesion, m.id, m.version],
      ),
      "CV089",
    );
    const principal = await membresiaDe(g, g.cuenta);
    assert.strictEqual(
      await falla(
        comoSocio,
        "select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, 'de_baja')",
        [sesion, principal.id, principal.version],
      ),
      "CV089",
    );
  });

  it("RF-NEG-04: el principal le cambia el rol a otro dueño, y queda anotado quién y cuándo", async () => {
    const g = await negocioNuevo(db);
    const socio = await integrante(db, g, "dueno");
    const sesion = await sesionConSegundoPaso(g.cuenta);
    const m = await membresiaDe(g, socio);
    await enNegocio(db, g, () =>
      db.query("select identidad.cambiar_rol(gen_random_uuid(), $1, $2, $3, 'vendedor', $4)", [
        sesion,
        m.id,
        m.version,
        g.local,
      ]),
    );
    const roles = await db.query<{ rol: string; estado: string; por: string }>(
      "select rol_codigo as rol, estado, actualizado_por as por from identidad.asignacion where tenant_id = $1 and membresia_id = $2 order by creado_en",
      [g.negocio, m.id],
    );
    assert.deepStrictEqual(
      roles.rows.map((f) => [f.rol, f.estado, f.por]),
      [
        ["dueno", "eliminado", g.cuenta],
        ["vendedor", "activo", g.cuenta],
      ],
    );
    assert.isFalse(await tienePermiso(g, socio, "identidad.invitar", null));
  });

  it("RF-NEG-04: nadie actúa sobre su propia membresía por estas puertas (CV092)", async () => {
    const g = await negocioNuevo(db);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    const yo = await membresiaDe(g, g.cuenta);
    assert.strictEqual(
      await falla(
        (fn) => enNegocio(db, g, fn),
        "select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, 'suspendida')",
        [sesion, yo.id, yo.version],
      ),
      "CV092",
    );
  });
});

describe("RF-TAL-18: suspender, reactivar y dar de baja", () => {
  it("RF-TAL-18: suspender no pide el segundo paso; reactivar sí, y vuelve con su rol", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const vendedor = await integrante(db, g, "encargado");
    const sinPaso = await sesionConSegundoPaso(g.cuenta, false);
    let m = await membresiaDe(g, vendedor);
    await enNegocio(db, g, () =>
      db.query("select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, 'suspendida')", [
        sinPaso,
        m.id,
        m.version,
      ]),
    );
    m = await membresiaDe(g, vendedor);
    assert.strictEqual(m.situacion, "suspendida");
    assert.strictEqual(
      await falla(
        (fn) => enNegocio(db, g, fn),
        "select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, 'activa')",
        [sinPaso, m.id, m.version],
      ),
      "CV088",
    );
    const conPaso = await sesionConSegundoPaso(g.cuenta);
    await enNegocio(db, g, () =>
      db.query("select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, 'activa')", [
        conPaso,
        m.id,
        m.version,
      ]),
    );
    assert.isTrue(await tienePermiso(g, vendedor, "talento.publicar_avisos", g.local));
  });

  it("RF-TAL-18: dar de baja archiva sus roles, y a quien está de baja no se lo reactiva", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const encargada = await integrante(db, g, "encargado");
    const sesion = await sesionConSegundoPaso(g.cuenta);
    let m = await membresiaDe(g, encargada);
    await enNegocio(db, g, () =>
      db.query("select identidad.cambiar_situacion(gen_random_uuid(), null, $1, $2, 'de_baja')", [
        m.id,
        m.version,
      ]),
    );
    const activas = await db.query<{ n: number }>(
      "select count(*)::int as n from identidad.asignacion where tenant_id = $1 and membresia_id = $2 and estado = 'activo'",
      [g.negocio, m.id],
    );
    assert.strictEqual(activas.rows[0]?.n, 0);
    // No se la reactiva: se la invita otra vez (CV092 con de_baja en el detalle).
    m = await membresiaDe(g, encargada);
    assert.strictEqual(
      await falla(
        (fn) => enNegocio(db, g, fn),
        "select identidad.cambiar_situacion(gen_random_uuid(), $1, $2, $3, 'activa')",
        [sesion, m.id, m.version],
      ),
      "CV092",
    );
    assert.strictEqual((await membresiaDe(g, encargada)).situacion, "de_baja");
  });

  it("RF-TAL-18: cambiar sobre una versión vieja no pisa lo que otro cambió (CV057)", async () => {
    const g = await negocioNuevo(db);
    const vendedor = await integrante(db, g, "vendedor");
    const m = await membresiaDe(g, vendedor);
    await enNegocio(db, g, () =>
      db.query(
        "select identidad.cambiar_situacion(gen_random_uuid(), null, $1, $2, 'suspendida')",
        [m.id, m.version],
      ),
    );
    assert.strictEqual(
      await falla(
        (fn) => enNegocio(db, g, fn),
        "select identidad.cambiar_situacion(gen_random_uuid(), null, $1, $2, 'de_baja')",
        [m.id, m.version],
      ),
      "CV057",
    );
  });

  it("RF-TAL-18: una baja de un negocio se vuelve a invitar y vuelve con el rol nuevo", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    const vendedor = await integrante(db, g, "vendedor");
    const m = await membresiaDe(g, vendedor);
    await enNegocio(db, g, () =>
      db.query("select identidad.cambiar_situacion(gen_random_uuid(), null, $1, $2, 'de_baja')", [
        m.id,
        m.version,
      ]),
    );
    const inv = await invitar(g, sesion, await correoDe(vendedor), "encargado", g.local);
    assert.strictEqual(await aceptar(vendedor, g, inv.token), m.id);
    assert.isTrue(await tienePermiso(g, vendedor, "talento.publicar_avisos", g.local));
  });
});

describe("RF-TAL-16: quitar el acceso con su núcleo, como al restaurar una copia", () => {
  /** Un negocio con una integrante que mandó una invitación, y esa invitación. */
  async function conQuienInvito() {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const cuenta = await integrante(db, g, "dueno");
    const m = await membresiaDe(g, cuenta);
    // Suya, y todavía sin aceptar: sin acceso quien la mandó, no vale.
    const { id } = await invitar(
      g,
      await sesionConSegundoPaso(g.cuenta),
      `${crypto.randomUUID()}@prueba.pe`,
      "vendedor",
      g.local,
    );
    await db.query("update identidad.invitacion set invito_membresia_id = $2 where id = $1", [
      id,
      m.id,
    ]);
    return { g, cuenta, m, invitacion: id };
  }
  /** Lo que queda de su acceso: su situación, sus roles activos y la invitación con sus correos. */
  const queda = async (x: { g: Negocio; m: { id: string }; invitacion: string }) =>
    (
      await db.query(
        `select m.situacion,
                (select count(*)::int from identidad.asignacion a where a.membresia_id = m.id and a.estado = 'activo') as roles,
                (select i.situacion from identidad.invitacion i where i.id = $2) as invitacion,
                (select i.correo from identidad.invitacion i where i.id = $2) as correo,
                (select a.correo like 'cancelada:%' from control.alta_permitida a where a.invitacion_id = $2) as alta_sin_correo
           from identidad.membresia m where m.id = $1`,
        [x.m.id, x.invitacion],
      )
    ).rows[0];
  const quitar = (g: Negocio, membresia: string, hacia: string) =>
    comoElFlujo(db, async () => {
      const { rows } = await db.query<{ v: string; contexto: string }>(
        "select identidad.quitar_acceso_de($1, $2, $3) as v",
        [g.negocio, membresia, hacia],
      );
      const c = await db.query("select tenant, cuenta from nucleo.contexto_firmado()");
      assert.deepStrictEqual(c.rows, [{ tenant: null, cuenta: null }]);
      return rows[0]?.v;
    });

  for (const hacia of ["suspendida", "de_baja"] as const) {
    it(`RF-TAL-16: ${hacia}, con el rol del flujo y sin nadie abierto, deja lo mismo que la puerta`, async () => {
      const [conPuerta, conNucleo] = [await conQuienInvito(), await conQuienInvito()];
      await enNegocio(db, conPuerta.g, () =>
        db.query("select identidad.cambiar_situacion(gen_random_uuid(), null, $1, $2, $3)", [
          conPuerta.m.id,
          conPuerta.m.version,
          hacia,
        ]),
      );
      assert.strictEqual(await quitar(conNucleo.g, conNucleo.m.id, hacia), "quitado");
      assert.deepStrictEqual(await queda(conNucleo), {
        situacion: hacia,
        roles: hacia === "de_baja" ? 0 : 1,
        invitacion: "cancelada",
        correo: null,
        alta_sin_correo: true,
      });
      assert.deepStrictEqual(await queda(conNucleo), await queda(conPuerta));
      assert.match(
        await tienePermiso(conNucleo.g, conNucleo.cuenta, "talento.publicar_avisos", null).then(
          String,
          (e: Error) => e.message,
        ),
        /el portero no abrió el negocio/,
      );
      // Ya no da ese acceso: repetir no cambia nada.
      assert.strictEqual(await quitar(conNucleo.g, conNucleo.m.id, hacia), "sin_cambio");
    });
  }

  it("RF-TAL-16: sin rol sigue siendo integrante y no lee nada; una de baja no pasa a suspendida", async () => {
    const x = await conQuienInvito();
    assert.strictEqual(await quitar(x.g, x.m.id, "sin_rol"), "quitado");
    // Su invitación sigue pendiente: la cancela restaurar, con todas las demás.
    assert.deepInclude(await queda(x), { situacion: "activa", roles: 0, invitacion: "pendiente" });
    assert.isFalse(await tienePermiso(x.g, x.cuenta, "talento.publicar_avisos", null));
    assert.strictEqual(await quitar(x.g, x.m.id, "sin_rol"), "sin_cambio");
    assert.strictEqual(await quitar(x.g, x.m.id, "de_baja"), "quitado");
    assert.strictEqual(await quitar(x.g, x.m.id, "suspendida"), "sin_cambio");
    assert.deepInclude(await queda(x), { situacion: "de_baja", invitacion: "cancelada" });
  });

  it("RF-TAL-16, RF-NEG-04: al dueño principal no lo toca, y lo dice", async () => {
    const g = await negocioNuevo(db);
    const principal = await membresiaDe(g, g.cuenta);
    for (const hacia of ["sin_rol", "suspendida", "de_baja"])
      assert.strictEqual(await quitar(g, principal.id, hacia), "principal");
    assert.deepStrictEqual(await membresiaDe(g, g.cuenta), principal);
    assert.isTrue(await tienePermiso(g, g.cuenta, "identidad.administrar", null));
  });

  it("RF-TAL-16: quien la llama vuelve a su contexto; una membresía de otro negocio no existe", async () => {
    const [a, b] = [await conQuienInvito(), await negocioNuevo(db)];
    const falla = async (sql: string, p: unknown[]) => {
      try {
        await comoElFlujo(db, () => db.query(sql, p));
        return null;
      } catch (e) {
        return (e as { code?: string }).code;
      }
    };
    const sql = "select identidad.quitar_acceso_de($1, $2, $3)";
    assert.strictEqual(await falla(sql, [b.negocio, a.m.id, "de_baja"]), "CV090");
    assert.strictEqual(await falla(sql, [a.g.negocio, a.m.id, "activa"]), "22023");
    assert.strictEqual(await falla(sql, [a.g.negocio, null, "de_baja"]), "22004");
    const contexto = await comoElFlujo(db, async () => {
      await db.query("select nucleo.firmar_contexto($1, $2)", [b.negocio, b.cuenta]);
      await db.query(sql, [a.g.negocio, a.m.id, "de_baja"]);
      return (await db.query("select tenant, cuenta from nucleo.contexto_firmado()")).rows[0];
    });
    assert.deepStrictEqual(contexto, { tenant: b.negocio, cuenta: b.cuenta });
  });
});

describe("RF-TAL-16: quien postuló y después se suma al negocio", () => {
  it("RF-TAL-16: leer_postulaciones no le entrega su propia postulación (CV093)", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const persona = await personaConPerfil(db);
    const id = await postularComo(db, persona, aviso);
    const m = crypto.randomUUID();
    await db.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id) values ($1, $2, $3)",
      [g.negocio, m, persona],
    );
    await db.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'dueno')",
      [g.negocio, m],
    );
    assert.strictEqual(
      await falla(
        (fn) => enNegocio(db, g, fn, persona),
        "select * from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])",
        [[id]],
      ),
      "CV093",
    );
    // La dueña la lee como cualquier otra.
    const leida = await enNegocio(db, g, () =>
      db.query("select id from empleo.leer_postulaciones(gen_random_uuid(), $1::uuid[])", [[id]]),
    );
    assert.lengthOf(leida.rows, 1);
  });
});

/** La cuenta pasa a ser dueña del negocio, escrita como el dueño de la base. */
async function sumarComoDueno(g: Negocio, cuenta: string): Promise<void> {
  const m = crypto.randomUUID();
  await db.query("insert into identidad.membresia (tenant_id, id, cuenta_id) values ($1, $2, $3)", [
    g.negocio,
    m,
    cuenta,
  ]);
  await db.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'dueno')",
    [g.negocio, m],
  );
}

describe("RF-TAL-18: quien postuló y después se suma al negocio no toca su postulación", () => {
  it("RF-TAL-18: responder, proponer, cancelar, ver el celular, escribir, leer la conversación y el seguimiento de la propia: CV093", async () => {
    const c = await postulacionCon(db, t, "me_interesa");
    const e = await enNegocio(db, c.g, () => proponer(db, c.id));
    await sumarComoDueno(c.g, c.cuenta);
    const v = (
      await db.query<{ v: number }>("select version as v from empleo.postulacion where id = $1", [
        c.id,
      ])
    ).rows[0]?.v;
    const ve = (
      await db.query<{ v: number }>("select version as v from empleo.entrevista where id = $1", [e])
    ).rows[0]?.v;
    const puertas: [string, unknown[]][] = [
      ["select empleo.responder(gen_random_uuid(), $1, 'para_la_proxima', null, $2)", [c.id, v]],
      [
        "select empleo.proponer_entrevista(gen_random_uuid(), $1, $2::date, '11:00'::time, 'en_local')",
        [c.id, enDias(2)],
      ],
      ["select empleo.cancelar_entrevista_del_negocio(gen_random_uuid(), $1, $2)", [e, ve]],
      ["select empleo.contacto_de_postulacion(gen_random_uuid(), $1)", [c.id]],
      ["select empleo.escribir_mensaje_del_negocio(gen_random_uuid(), $1, 'Hola')", [c.id]],
      ["select * from empleo.mensajes_del_negocio($1, null, 20)", [c.id]],
      ["select empleo.seguimiento_de_postulacion($1)", [c.id]],
    ];
    for (const [sql, p] of puertas)
      assert.strictEqual(
        await falla((fn) => enNegocio(db, c.g, fn, c.cuenta), sql, p),
        "CV093",
        sql,
      );
    // La dueña de antes la sigue tocando como cualquier otra.
    const s = await enNegocio(db, c.g, () =>
      db.query<{ s: { id: string } }>("select empleo.seguimiento_de_postulacion($1) as s", [c.id]),
    );
    assert.strictEqual(s.rows[0]?.s.id, c.id);
  });

  it("RF-TAL-18: la lista del aviso marca la postulación de quien mira, y solo la suya", async () => {
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, t);
    const persona = await personaConPerfil(db);
    const propia = await postularComo(db, persona, aviso);
    const ajena = await postularComo(db, await personaConPerfil(db), aviso);
    await sumarComoDueno(g, persona);
    const lista = (cuenta: string) =>
      enNegocio(
        db,
        g,
        async () =>
          (
            await db.query<{ id: string; es_suya: boolean }>(
              "select id, es_suya from empleo.postulaciones_del_aviso($1, null, 50) order by id",
              [aviso],
            )
          ).rows,
        cuenta,
      );
    const suya = Object.fromEntries((await lista(persona)).map((f) => [f.id, f.es_suya]));
    assert.deepStrictEqual(suya, { [propia]: true, [ajena]: false });
    const deLaDuena = Object.fromEntries((await lista(g.cuenta)).map((f) => [f.id, f.es_suya]));
    assert.deepStrictEqual(deLaDuena, { [propia]: false, [ajena]: false });
  });
});

describe("RF-TAL-20: la invitación vencida no guarda el correo", () => {
  /** Corre fn con el rol de los trabajos y vuelve al dueño de la base, en la transacción en curso. */
  async function comoTrabajos<T>(fn: () => Promise<T>): Promise<T> {
    await db.exec("set local role coddvisor_trabajos");
    try {
      return await fn();
    } finally {
      await db.exec("reset role");
    }
  }

  const invitacionYAlta = async (id: string) => {
    const i = await db.query<{ situacion: string; correo: string | null }>(
      "select situacion, correo from identidad.invitacion where id = $1",
      [id],
    );
    const a = await db.query<{ estado: string; correo: string }>(
      "select estado, correo from control.alta_permitida where invitacion_id = $1",
      [id],
    );
    return { invitacion: i.rows[0], alta: a.rows[0] };
  };

  it("RF-TAL-20: anonimizar_vencidos vacía el correo de la invitación vencida y desactiva su alta; la vigente no la toca", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    const correoViejo = `vencida-${crypto.randomUUID()}@ejemplo.pe`;
    const correoNuevo = `vigente-${crypto.randomUUID()}@ejemplo.pe`;
    const vieja = await invitar(g, sesion, correoViejo, "vendedor", g.local);
    const nueva = await invitar(g, sesion, correoNuevo, "vendedor", g.local);
    await enTransaccion(db, async () => {
      // Como el dueño de la base: la invitación y su alta vencieron ayer.
      await db.query(
        "update identidad.invitacion set vence_en = now() - interval '1 day' where id = $1",
        [vieja.id],
      );
      await db.query(
        `update control.alta_permitida set vigente_desde = now() - interval '8 days',
           vigente_hasta = now() - interval '1 day' where invitacion_id = $1`,
        [vieja.id],
      );
      const r = await comoTrabajos(
        async () =>
          (
            await db.query<{ r: { invitaciones: number } }>(
              "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
            )
          ).rows[0]?.r,
      );
      assert.strictEqual(r?.invitaciones, 1);
      const v = await invitacionYAlta(vieja.id);
      assert.deepStrictEqual(v.invitacion, { situacion: "vencida", correo: null });
      assert.strictEqual(v.alta?.estado, "inactivo");
      assert.notInclude(v.alta?.correo ?? "", correoViejo);
      const n = await invitacionYAlta(nueva.id);
      assert.deepStrictEqual(n.invitacion, { situacion: "pendiente", correo: correoNuevo });
      assert.deepStrictEqual(n.alta, { estado: "activo", correo: correoNuevo });
      // La vuelta siguiente no encuentra nada más.
      const otra = await comoTrabajos(
        async () =>
          (
            await db.query<{ r: { invitaciones: number } }>(
              "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
            )
          ).rows[0]?.r,
      );
      assert.strictEqual(otra?.invitaciones, 0);
    });
  });

  it("RF-TAL-20: la invitación que ya se dio por vencida al invitar también pierde su alta", async () => {
    const g = await negocioNuevo(db);
    await conPlan(g);
    const sesion = await sesionConSegundoPaso(g.cuenta);
    const correo = `vencida-${crypto.randomUUID()}@ejemplo.pe`;
    const vieja = await invitar(g, sesion, correo, "vendedor", g.local);
    await enTransaccion(db, async () => {
      // Venció ayer y otra invitación del negocio ya la marcó vencida (vencer_invitaciones).
      await db.query(
        "update identidad.invitacion set vence_en = now() - interval '1 day', situacion = 'vencida', correo = null where id = $1",
        [vieja.id],
      );
      await db.query(
        `update control.alta_permitida set vigente_desde = now() - interval '8 days',
           vigente_hasta = now() - interval '1 day' where invitacion_id = $1`,
        [vieja.id],
      );
      const r = await comoTrabajos(
        async () =>
          (
            await db.query<{ r: { invitaciones: number } }>(
              "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
            )
          ).rows[0]?.r,
      );
      assert.strictEqual(r?.invitaciones, 1);
      const v = await invitacionYAlta(vieja.id);
      assert.strictEqual(v.alta?.estado, "inactivo");
      assert.notInclude(v.alta?.correo ?? "", correo);
    });
  });
});
