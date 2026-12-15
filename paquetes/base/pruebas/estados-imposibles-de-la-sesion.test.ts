// Lo que encontró la revisión adversaria de «Entrar con Google», solicitud 1
// (estados imposibles de la sesión del sistema). Cada prueba fallaba antes de
// su arreglo. Quedan fuera, escritas en la solicitud: un acceso que empieza en
// el futuro (lo da «Dar acceso por invitación») y si el tope del rol nuevo cuenta
// desde que entró o desde el cambio (decisión de quien aprueba).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema, sesionDelSistema } from "./sistema.ts";
import { integrante, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const HORA = 60 * 60;

/** En cuántos segundos vence la sesión, desde este momento. */
const venceEn = async (sesion: string): Promise<number> =>
  (
    await db.query<{ s: number }>(
      "select extract(epoch from vence_en - clock_timestamp())::int as s from control.sesion where id = $1",
      [sesion],
    )
  ).rows[0]?.s as number;

/** Suma una cuenta que ya existe a un negocio, con un rol. */
async function sumar(g: Negocio, cuenta: string, rol: string): Promise<void> {
  await db.exec("begin");
  const m = crypto.randomUUID();
  await db.query(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [g.negocio, m, cuenta],
  );
  await db.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, $3)",
    [g.negocio, m, rol],
  );
  await db.exec("commit");
}

/** Anota un uso como la aplicación del sistema, con la persona abierta por su portero. */
async function anotar(cuenta: string, sesion: string, haceSegundos = 0) {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const abrio = await db.query<{ ok: boolean }>("select portero.abrir_persona($1, $2) as ok", [
      LLAVE_DEL_SISTEMA,
      cuenta,
    ]);
    const r = await db.query<{ vence: Date; minutos: number | null }>(
      "select vence_en as vence, minutos_sin_uso as minutos from identidad.anotar_uso_de_sesion($1, $2)",
      [sesion, haceSegundos],
    );
    await db.exec("commit");
    return { abrio: abrio.rows[0]?.ok, ...r.rows[0] };
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Los minutos sin uso que la base le da hoy a la cuenta en el sistema. */
const minutosDeHoy = async (cuenta: string): Promise<number> =>
  (
    await db.query<{ m: number }>(
      "select minutos_sin_uso as m from identidad.tiempos_de_sesion($1, 'sistema')",
      [cuenta],
    )
  ).rows[0]?.m as number;

describe("Estados imposibles: el acceso que empieza después de la transacción que lo da", () => {
  it("RF-NEG-13: vendedora en A que pasa a ser dueña de B con el sistema: su sesión abierta tiene desde ese momento los tiempos de dueña (control: el acceso dado «desde hace un minuto»)", async () => {
    // Control: con el acceso dado desde antes de la transacción, el disparador
    // diferido acorta la sesión a 12 horas. Pasa.
    const a = await negocioNuevo(db);
    await darElSistema(db, a.negocio);
    const vendedora = await integrante(db, a, "vendedor");
    const sesion = await sesionDelSistema(db, vendedora);
    assert.closeTo(await venceEn(sesion), 7 * 24 * HORA, 5);
    const b = await negocioNuevo(db);
    await sumar(b, vendedora, "dueno");
    await darElSistema(db, b.negocio);
    assert.equal(await minutosDeHoy(vendedora), 12 * 60);
    assert.isAtMost(await venceEn(sesion), 12 * HORA + 5);
  });

  it("RF-NEG-13: lo mismo, con el acceso dado con la hora del momento (clock_timestamp, como cambiar_tiempo_de_sesion fecha sus tramos): la sesión se queda con 7 días sin uso aunque hoy le tocan 12 horas", async () => {
    const a = await negocioNuevo(db);
    await darElSistema(db, a.negocio);
    const vendedora = await integrante(db, a, "vendedor");
    const sesion = await sesionDelSistema(db, vendedora);
    const b = await negocioNuevo(db);
    await sumar(b, vendedora, "dueno");
    // El acceso rige desde la hora del momento, en una transacción que antes
    // hizo otra cosa (como lo hará la puerta de «Dar acceso por invitación»):
    // después de now(), con el que el disparador diferido mira si el negocio lo
    // tiene.
    await db.exec("begin");
    await db.query("select pg_sleep(0.05)");
    await darElSistema(db, b.negocio, { desde: "clock_timestamp()" });
    await db.exec("commit");
    // Ya rige: la base le da tiempos de dueña.
    assert.equal(await minutosDeHoy(vendedora), 12 * 60);
    // Pero su sesión abierta sigue con los de vendedora: 7 días sin uso.
    assert.isAtMost(
      await venceEn(sesion),
      12 * HORA + 5,
      "la sesión abierta se quedó con los tiempos de vendedora",
    );
  });

  it("RNF-SEG-01: si el negocio pierde el sistema, la sesión de su dueña no se alarga con un uso", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const sesion = await sesionDelSistema(db, g.cuenta);
    // Se usó hace 2 horas: le quedan unas 10.
    await db.query(
      "update control.sesion set ultimo_uso_en = now() - interval '2 hours', vence_en = now() + interval '10 hours' where id = $1",
      [sesion],
    );
    await db.query(
      "update control.sistema_del_negocio set vigente_hasta = now() where negocio_id = $1",
      [g.negocio],
    );
    // Sigue en su negocio, que ya no tiene el sistema: la entrada le dice que
    // ese Google no tiene acceso (EX-04), no que ya no trabaja ahí.
    const entrada = (
      await db.query<{ e: string }>("select identidad.entrada_al_sistema($1, 'sistema') as e", [
        g.cuenta,
      ])
    ).rows[0]?.e;
    assert.equal(entrada, "sin_acceso", "su negocio ya no tiene el sistema");
    const antes = await venceEn(sesion);
    assert.isAbove(antes, 0, "la sesión sigue viva sin negocio con el sistema");
    const r = await anotar(g.cuenta, sesion);
    assert.isTrue(r.abrio);
    assert.isAtMost(
      await venceEn(sesion),
      antes + 2,
      "un uso alargó la sesión del sistema de quien ya no trabaja en ningún negocio con él",
    );
  });

  it("RNF-SEG-01: si a la vendedora la dan de baja, su sesión no se alarga con un uso", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const vendedora = await integrante(db, g, "vendedor");
    const sesion = await sesionDelSistema(db, vendedora);
    await db.query(
      "update control.sesion set ultimo_uso_en = now() - interval '3 days', vence_en = now() + interval '4 days' where id = $1",
      [sesion],
    );
    await db.query(
      "update identidad.membresia set situacion = 'de_baja' where tenant_id = $1 and cuenta_id = $2",
      [g.negocio, vendedora],
    );
    // La baja la acortó a lo más corto del catálogo (12 h), contando ese momento
    // como uso. Dos horas después (se lleva atrás como dueña de la base, solo
    // acortando) le quedan 10.
    assert.isAtMost(await venceEn(sesion), 12 * HORA + 5);
    await db.query(
      "update control.sesion set ultimo_uso_en = now() - interval '2 hours', vence_en = now() + interval '10 hours' where id = $1",
      [sesion],
    );
    const entrada = (
      await db.query<{ e: string }>("select identidad.entrada_al_sistema($1, 'sistema') as e", [
        vendedora,
      ])
    ).rows[0]?.e;
    assert.equal(entrada, "sin_negocio");
    const antes = await venceEn(sesion);
    await anotar(vendedora, sesion);
    assert.isAtMost(
      await venceEn(sesion),
      antes + 2,
      "un uso alargó la sesión del sistema de quien ya no trabaja en ningún negocio con él",
    );
  });
});

describe("Estados imposibles: una transacción de Talento alarga una sesión del sistema", () => {
  it("RF-NEG-01: con la llave de Talento, anotar un uso no alarga la sesión del sistema de la misma persona", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const sesion = await sesionDelSistema(db, g.cuenta);
    await db.query(
      "update control.sesion set ultimo_uso_en = now() - interval '2 hours', vence_en = now() + interval '10 hours' where id = $1",
      [sesion],
    );
    const antes = await venceEn(sesion);
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      // La llave de Talento (sembrarTalento la anota): el portero firma «talento».
      const { LLAVE } = await import("./talento.ts");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, g.cuenta]);
      await db.query("select * from identidad.anotar_uso_de_sesion($1, 0)", [sesion]);
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
    assert.isAtMost(
      await venceEn(sesion),
      antes + 2,
      "una transacción firmada por Talento alargó la sesión del sistema",
    );
  });
});

describe("Lo que no se pudo provocar (pasa)", () => {
  it("con la llave del sistema, ninguna puerta abre un negocio que no lo tiene (CV148)", async () => {
    const t = await negocioNuevo(db);
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, t.cuenta]);
      assert.equal(
        await codigoDeError(db, "select * from identidad.ver_invitacion($1, 'x')", [t.negocio]),
        "CV148",
      );
      assert.equal(
        await codigoDeError(
          db,
          "select identidad.abrir_negocio(gen_random_uuid(), 'N', $1, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC')",
          [`ruc-${crypto.randomUUID()}`],
        ),
        "CV148",
      );
      const lista = await db.query("select * from identidad.negocios_de_la_cuenta()");
      assert.equal(lista.rows.length, 0);
      const ctx = await db.query<{ t: string | null }>("select nucleo.tenant_actual() as t");
      assert.isNull(ctx.rows[0]?.t);
    } finally {
      await db.exec("rollback");
    }
  });

  it("una sesión del sistema cerrada no vuelve a abrirse, ni una vencida se alarga", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    const s = await sesionDelSistema(db, g.cuenta);
    await db.query("update control.sesion set estado = 'eliminado' where id = $1", [s]);
    await db.exec("begin");
    try {
      assert.equal(
        await codigoDeError(db, "update control.sesion set estado = 'activo' where id = $1", [s]),
        "CV143",
      );
      assert.equal(
        await codigoDeError(
          db,
          "update control.sesion set vence_en = vence_en + interval '1 day' where id = $1",
          [s],
        ),
        "CV143",
      );
    } finally {
      await db.exec("rollback");
    }
    const v = await sesionDelSistema(db, g.cuenta);
    await db.query(
      "update control.sesion set vence_en = now() - interval '1 second' where id = $1",
      [v],
    );
    await anotar(g.cuenta, v);
    assert.isBelow(await venceEn(v), 0);
  });

  it("la aplicación no firma otro sistema ni calcula tiempos de otra cuenta", async () => {
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      for (const q of [
        "select nucleo.firmar_sistema('talento')",
        "select * from identidad.tiempos_de_sesion(gen_random_uuid(), 'sistema')",
        "select identidad.vencimiento_de_sesion(gen_random_uuid(), 'sistema', now(), now())",
        "select identidad.acortar_sesiones_de(gen_random_uuid())",
        "select identidad.contar_entrada('sistema', 'entro')",
      ]) {
        assert.equal(await codigoDeError(db, q), "42501", q);
      }
    } finally {
      await db.exec("rollback");
    }
  });
});
