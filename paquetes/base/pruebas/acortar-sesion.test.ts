// Lo que acorta la sesión del sistema (RF-NEG-13; plan de «Entrar con
// Google», decisión 2). La dueña acorta el tiempo sin uso de cada rol de su
// negocio, de la lista corta, y rige también para las sesiones abiertas. Un
// cambio de rol, de situación o de acceso hace lo mismo si le toca uno más
// corto. Cuenta ese momento como un uso: quien está trabajando, también la
// dueña que lo cambió, tiene todo el tiempo nuevo por delante.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba } from "./apoyo.ts";
import {
  darElSistema,
  enNegocioDelSistema,
  sembrarElSistema,
  sesionDelSistema,
} from "./sistema.ts";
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

const MIN = 60;
const HORA = 60 * MIN;
const DIA = 24 * HORA;

/** En cuántos segundos vence la sesión, desde este momento. */
const venceEn = async (sesion: string): Promise<number> =>
  (
    await db.query<{ s: number }>(
      "select extract(epoch from vence_en - clock_timestamp())::int as s from control.sesion where id = $1",
      [sesion],
    )
  ).rows[0]?.s as number;

/** La sesión se usó por última vez hace tantos segundos (como dueña de la base). */
const usada = (sesion: string, hace: number) =>
  db.query(
    "update control.sesion set ultimo_uso_en = now() - make_interval(secs => $2) where id = $1",
    [sesion, hace],
  );

async function conElSistema(): Promise<Negocio> {
  const g = await negocioNuevo(db);
  await darElSistema(db, g.negocio);
  return g;
}

const CAMBIAR = "select identidad.cambiar_tiempo_de_sesion($1, $2, $3) as m";

/** La dueña (u otra cuenta del negocio) cambia el tiempo sin uso de un rol. */
const cambiar = (
  g: Negocio,
  rol: string,
  minutos: number,
  cuenta = g.cuenta,
  op = crypto.randomUUID(),
) =>
  enNegocioDelSistema(
    db,
    g.negocio,
    cuenta,
    async () => (await db.query<{ m: number }>(CAMBIAR, [op, rol, minutos])).rows[0]?.m,
  );

/** El código con que la puerta rechaza el cambio. */
const rechazo = (
  g: Negocio,
  rol: string,
  minutos: number,
  cuenta = g.cuenta,
  op = crypto.randomUUID(),
) =>
  enNegocioDelSistema(db, g.negocio, cuenta, () => codigoDeError(db, CAMBIAR, [op, rol, minutos]));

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

describe("RF-NEG-13: la dueña acorta el tiempo sin uso de un rol", () => {
  it("RF-NEG-13: bajar a 1 hora rige en las sesiones abiertas de ese rol en su negocio y no en otro", async () => {
    const a = await conElSistema();
    const b = await conElSistema();
    const deA = await sesionDelSistema(db, await integrante(db, a, "vendedor"));
    const deB = await sesionDelSistema(db, await integrante(db, b, "vendedor"));
    const duena = await sesionDelSistema(db, a.cuenta);
    await usada(deA, 2 * HORA);
    await usada(deB, 2 * HORA);
    const antesDeB = await venceEn(deB);
    const antesDeLaDuena = await venceEn(duena);
    assert.equal(await cambiar(a, "vendedor", 60), 60);
    assert.closeTo(await venceEn(deA), HORA, 5);
    assert.closeTo(await venceEn(deB), antesDeB, 5);
    assert.closeTo(await venceEn(duena), antesDeLaDuena, 5);
  });

  it("RF-NEG-13: bajar a 15 minutos no corta a quien usó el sistema hace media hora, tampoco a la dueña que lo cambió", async () => {
    const g = await conElSistema();
    const encargado = await sesionDelSistema(db, await integrante(db, g, "encargado"));
    const duena = await sesionDelSistema(db, g.cuenta);
    await usada(encargado, 30 * MIN);
    await usada(duena, 30 * MIN);
    await cambiar(g, "encargado", 15);
    await cambiar(g, "dueno", 15);
    assert.closeTo(await venceEn(encargado), 15 * MIN, 5);
    assert.closeTo(await venceEn(duena), 15 * MIN, 5);
  });

  it("RF-NEG-13: alargar no alarga las sesiones abiertas: lo hace su próximo uso", async () => {
    const g = await conElSistema();
    const vendedor = await sesionDelSistema(db, await integrante(db, g, "vendedor"));
    await cambiar(g, "vendedor", 60);
    assert.closeTo(await venceEn(vendedor), HORA, 5);
    await cambiar(g, "vendedor", DIA / MIN);
    assert.closeTo(await venceEn(vendedor), HORA, 5);
  });

  it("RF-NEG-13: cada cambio es un tramo con su fecha; el de antes no se pisa", async () => {
    const g = await conElSistema();
    await cambiar(g, "contador", 240);
    await cambiar(g, "contador", 30);
    const r = await db.query<{ m: number; abierto: boolean }>(
      "select minutos_sin_uso as m, vigente_hasta is null as abierto from identidad.sesion_del_negocio where tenant_id = $1 and rol_codigo = 'contador' order by vigente_desde",
      [g.negocio],
    );
    assert.deepEqual(r.rows, [
      { m: 720, abierto: false },
      { m: 240, abierto: false },
      { m: 30, abierto: true },
    ]);
  });

  it("RF-NEG-13: un tiempo fuera de la lista, o de la lista de otro rol, no se elige", async () => {
    const g = await conElSistema();
    assert.equal(await rechazo(g, "dueno", 45), "CV145");
    assert.equal(await rechazo(g, "vendedor", 15), "CV145");
    assert.equal(await rechazo(g, "dueno", 7 * 24 * 60), "CV145");
    assert.equal(await rechazo(g, "rol_que_no_existe", 60), "CV145");
  });

  it("RF-NEG-13: encargado, vendedor y contador no cambian tiempos", async () => {
    const g = await conElSistema();
    for (const rol of ["encargado", "vendedor", "contador"]) {
      const cuenta = await integrante(db, g, rol);
      assert.equal(await rechazo(g, "vendedor", 60, cuenta), "CV044", rol);
    }
  });

  it("RF-NEG-13: el mismo op_id devuelve lo mismo, y con otros datos se rechaza", async () => {
    const g = await conElSistema();
    const op = crypto.randomUUID();
    assert.equal(await cambiar(g, "vendedor", 60, g.cuenta, op), 60);
    assert.equal(await cambiar(g, "vendedor", 60, g.cuenta, op), 60);
    assert.equal(await rechazo(g, "vendedor", 1440, g.cuenta, op), "CV051");
  });
});

describe("RF-NEG-13: un cambio de rol, de situación o de acceso", () => {
  it("RF-NEG-13: la vendedora que pasa a encargada tiene sus tiempos", async () => {
    const g = await conElSistema();
    const cuenta = await integrante(db, g, "vendedor");
    const sesion = await sesionDelSistema(db, cuenta);
    assert.closeTo(await venceEn(sesion), 7 * DIA, 5);
    await db.query(
      `update identidad.asignacion a set rol_codigo = 'encargado' from identidad.membresia m
        where m.tenant_id = a.tenant_id and m.id = a.membresia_id and m.tenant_id = $1 and m.cuenta_id = $2`,
      [g.negocio, cuenta],
    );
    assert.closeTo(await venceEn(sesion), 12 * HORA, 5);
  });

  it("RF-NEG-13: sumarse a otro negocio con tiempos más cortos los trae", async () => {
    const a = await conElSistema();
    const b = await conElSistema();
    const cuenta = await integrante(db, a, "vendedor");
    const sesion = await sesionDelSistema(db, cuenta);
    await sumar(b, cuenta, "encargado");
    assert.closeTo(await venceEn(sesion), 12 * HORA, 5);
  });

  it("RF-NEG-13: que un negocio con tiempos más cortos reciba el sistema los trae", async () => {
    const a = await conElSistema();
    const b = await negocioNuevo(db);
    const cuenta = await integrante(db, a, "vendedor");
    await sumar(b, cuenta, "contador");
    const sesion = await sesionDelSistema(db, cuenta);
    assert.closeTo(await venceEn(sesion), 7 * DIA, 5);
    await darElSistema(db, b.negocio);
    assert.closeTo(await venceEn(sesion), 12 * HORA, 5);
  });

  it("RF-NEG-13: dejar el único negocio con tiempos cortos no alarga la sesión abierta", async () => {
    const a = await conElSistema();
    const b = await conElSistema();
    const cuenta = await cuentaDePrueba(db);
    await sumar(a, cuenta, "vendedor");
    await sumar(b, cuenta, "encargado");
    const sesion = await sesionDelSistema(db, cuenta);
    assert.closeTo(await venceEn(sesion), 12 * HORA, 5);
    await db.query(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and cuenta_id = $2",
      [b.negocio, cuenta],
    );
    assert.closeTo(await venceEn(sesion), 12 * HORA, 5);
  });
});
