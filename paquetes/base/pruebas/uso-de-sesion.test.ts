// Anotar un uso de la sesión del sistema (RF-NEG-13; plan de «Entrar con
// Google», decisiones 2 y 3). La web avisa lo que hizo la persona, y hace
// cuántos segundos; la puerta mueve el último uso y el vencimiento. Un uso
// nunca adelanta el cierre, uno del futuro cuenta como ahora, uno que llega
// tarde no revive una sesión vencida, y una sesión de Talento no cambia.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema } from "./sistema.ts";
import { type Negocio, negocioNuevo, resumen, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const SEG = 1;
const MIN = 60 * SEG;
const HORA = 60 * MIN;

interface Fila {
  uso: number | null;
  vence: number;
}

/** Hace cuántos segundos fue el último uso, y en cuántos vence, desde este momento. */
const comoEsta = async (sesion: string): Promise<Fila> =>
  (
    await db.query<Fila>(
      `select extract(epoch from clock_timestamp() - ultimo_uso_en)::int as uso,
              extract(epoch from vence_en - clock_timestamp())::int as vence
         from control.sesion where id = $1`,
      [sesion],
    )
  ).rows[0] as Fila;

/** Una dueña con el sistema, y su sesión del sistema. */
async function duenaConSesion(): Promise<{ g: Negocio; sesion: string }> {
  const g = await negocioNuevo(db);
  await darElSistema(db, g.negocio);
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '30 days', 'sistema')",
    [sesion, g.cuenta, resumen(sesion)],
  );
  return { g, sesion };
}

/**
 * Lleva el último uso al pasado, como dueña de la base: se usó por última vez
 * hace tantos segundos, y vence 12 horas después. (Cuándo nació no se cambia:
 * lo sella la base. El tope queda lejos.)
 */
async function atras(sesion: string, usada: number): Promise<void> {
  await db.query(
    `update control.sesion set ultimo_uso_en = now() - make_interval(secs => $2),
            vence_en = least(vence_en, now() - make_interval(secs => $2) + interval '12 hours')
      where id = $1`,
    [sesion, usada],
  );
}

/** Anota un uso como la aplicación, con la persona abierta por el portero del sistema. */
async function anotar(cuenta: string, sesion: string, haceSegundos: number) {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, cuenta]);
    const r = await db.query<{ vence: Date | null; minutos: number | null }>(
      "select vence_en as vence, minutos_sin_uso as minutos from identidad.anotar_uso_de_sesion($1, $2)",
      [sesion, haceSegundos],
    );
    const contexto = await db.query<{ t: string | null; c: string | null }>(
      "select nucleo.tenant_actual() as t, nucleo.cuenta_actual() as c",
    );
    await db.exec("commit");
    return { ...r.rows[0], contexto: contexto.rows[0] };
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

describe("RF-NEG-13: anotar un uso", () => {
  it("RF-NEG-13: un uso alarga la sesión el tiempo sin uso desde ese momento, y dice cuánto es", async () => {
    const { g, sesion } = await duenaConSesion();
    await atras(sesion, 2 * HORA);
    const r = await anotar(g.cuenta, sesion, 0);
    assert.equal(r.minutos, 12 * 60);
    const ahora = await comoEsta(sesion);
    assert.isAtMost(ahora.uso ?? -1, 1);
    assert.closeTo(ahora.vence, 12 * HORA, 2);
  });

  it("RF-NEG-13: un uso nunca adelanta el cierre", async () => {
    const { g, sesion } = await duenaConSesion();
    await atras(sesion, 10 * MIN);
    const antes = await comoEsta(sesion);
    // Un aviso que llega tarde, de un gesto de antes del último uso.
    await anotar(g.cuenta, sesion, HORA);
    const despues = await comoEsta(sesion);
    assert.closeTo(despues.uso ?? -1, antes.uso ?? -1, 2);
    assert.closeTo(despues.vence, antes.vence, 2);
  });

  it("RF-NEG-13: un uso del futuro cuenta como ahora", async () => {
    const { g, sesion } = await duenaConSesion();
    await atras(sesion, 2 * HORA);
    await anotar(g.cuenta, sesion, -5 * HORA);
    const ahora = await comoEsta(sesion);
    assert.isAtLeast(ahora.uso ?? -1, 0);
    assert.isAtMost(ahora.uso ?? -1, 1);
    assert.closeTo(ahora.vence, 12 * HORA, 2);
  });

  it("RF-NEG-13: un uso que llega tarde no revive una sesión vencida", async () => {
    const { g, sesion } = await duenaConSesion();
    await atras(sesion, 12 * HORA + MIN);
    const antes = await comoEsta(sesion);
    assert.isBelow(antes.vence, 0);
    // El gesto fue antes de que venciera, pero el aviso llega después.
    const r = await anotar(g.cuenta, sesion, 5 * MIN);
    assert.isBelow((r.vence as Date).getTime(), Date.now());
    const despues = await comoEsta(sesion);
    assert.closeTo(despues.vence, antes.vence, 2);
    assert.closeTo(despues.uso ?? -1, antes.uso ?? -1, 2);
  });

  it("RF-NEG-13: una sesión cerrada no cambia", async () => {
    const { g, sesion } = await duenaConSesion();
    await db.query("update control.sesion set estado = 'eliminado' where id = $1", [sesion]);
    const antes = await comoEsta(sesion);
    await anotar(g.cuenta, sesion, 0);
    assert.closeTo((await comoEsta(sesion)).vence, antes.vence, 2);
  });

  it("RF-NEG-13: una sesión de Talento no cambia", async () => {
    const g = await negocioNuevo(db);
    const sesion = crypto.randomUUID();
    await db.query(
      "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '7 days')",
      [sesion, g.cuenta, resumen(sesion)],
    );
    const r = await anotar(g.cuenta, sesion, 0);
    assert.isNull(r.minutos);
    const fila = await db.query<{ uso: string | null; vence: number }>(
      "select ultimo_uso_en as uso, extract(epoch from vence_en - now())::int as vence from control.sesion where id = $1",
      [sesion],
    );
    assert.deepEqual(fila.rows[0], { uso: null, vence: 7 * 24 * HORA });
  });

  it("RF-NEG-13: deja abierta a la misma persona, sin negocio", async () => {
    const { g, sesion } = await duenaConSesion();
    const r = await anotar(g.cuenta, sesion, 0);
    assert.deepEqual(r.contexto, { t: null, c: g.cuenta });
  });
});

describe("RNF-SEG-01: cada uno anota solo en su sesión", () => {
  it("RNF-SEG-01: otra cuenta no anota un uso en una sesión ajena", async () => {
    const { sesion } = await duenaConSesion();
    const otra = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, otra]);
      assert.equal(
        await codigoDeError(db, "select * from identidad.anotar_uso_de_sesion($1, 0)", [sesion]),
        "CV090",
      );
    });
  });

  it("RNF-SEG-01: sin una persona abierta por el portero no se anota nada", async () => {
    const { sesion } = await duenaConSesion();
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.equal(
        await codigoDeError(db, "select * from identidad.anotar_uso_de_sesion($1, 0)", [sesion]),
        "CV090",
      );
    });
  });
});
