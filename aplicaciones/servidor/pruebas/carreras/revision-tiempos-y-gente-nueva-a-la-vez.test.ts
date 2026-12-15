// Revisión de base de «Entrar con Google» (12-dic-2026), hallazgo 5: el
// candado por cuenta pone en fila entrar, anotar un uso y acortar (plan,
// «Riesgos»), pero no a quien se suma a un negocio mientras ese negocio acorta
// a su gente. acortar_sesiones_del_negocio leía la lista de integrantes antes
// de tomar ningún candado; la integrante nueva todavía no estaba confirmada y
// no salía en la lista, y su propio disparador calculaba sus tiempos sin ver
// el cambio del negocio, que tampoco estaba confirmado. Ninguno de los dos la
// acortaba. Ahora lo que acorta a todo el negocio toma sin compartir el
// candado de su gente antes de leerla, y quien se suma lo toma compartido.
// Aquí, con el orden forzado: el negocio recibe el sistema y queda esperando a
// una contadora que trabaja (después de leer su gente), mientras una vendedora
// de otro negocio entra a este como encargada.
import { createHash } from "node:crypto";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

let b: BaseDeSupabase;
let x: postgres.Sql;
let a: postgres.Sql;
let otra: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  x = await conectar(`postgres://supabase_admin:postgres@${b.base}`);
  a = await conectar(`postgres://supabase_admin:postgres@${b.base}`);
  otra = await conectar(`postgres://supabase_admin:postgres@${b.base}`);
}, 300_000);

afterAll(async () => {
  await x?.end();
  await a?.end();
  await otra?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

async function cuenta(): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno.unsafe(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (gen_random_uuid(), $1, now() - interval '1 minute')",
    [correo],
  );
  await b.dueno.unsafe(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Persona de prueba', $2, true)",
    [id, correo],
  );
  return id;
}

/** Suma la cuenta al negocio con ese rol, en la transacción t. */
async function sumar(
  t: postgres.TransactionSql,
  negocio: string,
  c: string,
  rol: string,
  principal = false,
) {
  const m = crypto.randomUUID();
  await t.unsafe(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, $4, 'activa')",
    [negocio, m, c, principal],
  );
  await t.unsafe(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, $3)",
    [negocio, m, rol],
  );
}

/** Un negocio con su dueña; con el sistema si se pide. */
async function negocio(conSistema: boolean): Promise<{ negocio: string; duena: string }> {
  const duena = await cuenta();
  const n = crypto.randomUUID();
  await b.dueno.begin(async (t) => {
    await t.unsafe("insert into nucleo.tenant (id, nombre) values ($1, 'Negocio de prueba')", [n]);
    await sumar(t, n, duena, "dueno", true);
    if (conSistema)
      await t.unsafe(
        "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now() - interval '1 minute')",
        [n],
      );
  });
  return { negocio: n, duena };
}

async function venceEn(sesion: string): Promise<number> {
  const [f] = await b.dueno<{ s: number }[]>`
    select extract(epoch from vence_en - clock_timestamp())::int as s from control.sesion where id = ${sesion}`;
  return f?.s as number;
}

async function esperanCandados(usuario: string, cuantos: number): Promise<void> {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where wait_event_type = 'Lock' and wait_event = 'advisory' and usename = ${usuario}`;
    if ((f?.n ?? 0) >= cuantos) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("nadie quedó esperando el candado");
}

/** Una sesión del sistema abierta para la cuenta, que vence en 60 días o lo que le toque. */
async function sesionAbierta(c: string): Promise<string> {
  const sesion = crypto.randomUUID();
  await b.dueno.unsafe(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '60 days', 'sistema')",
    [sesion, c, resumen(sesion)],
  );
  return sesion;
}

/**
 * Una vendedora (7 días sin uso) de un negocio con el sistema, con su sesión
 * abierta, entra como encargada (12 horas) a otro negocio que recibe el
 * sistema. En carrera: el negocio recibe el sistema y su disparador, que ya
 * leyó a su gente, espera el candado de una contadora que está trabajando;
 * mientras, la vendedora se suma y confirma. En fila: lo mismo, uno después
 * del otro. Devuelve en cuántos segundos vence la sesión de la vendedora.
 */
async function escenario(enCarrera: boolean): Promise<number> {
  const u = await negocio(true);
  const vendedora = await cuenta();
  const contadora = await cuenta();
  await b.dueno.begin((t) => sumar(t, u.negocio, vendedora, "vendedor"));
  await b.dueno.begin((t) => sumar(t, u.negocio, contadora, "vendedor"));
  const sesion = await sesionAbierta(vendedora);
  await sesionAbierta(contadora);
  expect(await venceEn(sesion)).toBeGreaterThan(6 * 24 * 60 * 60);
  const t = await negocio(false);
  await b.dueno.begin((q) => sumar(q, t.negocio, contadora, "vendedor"));
  const darElSistema = (q: postgres.TransactionSql) =>
    q.unsafe(
      "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now() - interval '1 second')",
      [t.negocio],
    );
  if (enCarrera) {
    let soltar: () => void = () => {};
    const suelta = new Promise<void>((r) => {
      soltar = r;
    });
    let tomo: () => void = () => {};
    const tomada = new Promise<void>((r) => {
      tomo = r;
    });
    const ocupada = x.begin(async (q) => {
      await q.unsafe(
        "select pg_advisory_xact_lock(hashtextextended('identidad.sesion|' || $1, 0))",
        [contadora],
      );
      tomo();
      await suelta;
    });
    // La contadora ya está ocupada antes de que el negocio reciba el sistema.
    // Sin esta espera, en una máquina lenta el negocio tomaba el candado
    // primero, nadie quedaba esperando y no había carrera que probar.
    await Promise.race([tomada, ocupada]);
    try {
      const recibe = a.begin(darElSistema);
      await esperanCandados("supabase_admin", 1);
      const suma = otra.begin((q) => sumar(q, t.negocio, vendedora, "encargado"));
      // La integrante nueva espera a que el negocio termine de acortar.
      await esperanCandados("supabase_admin", 2);
      soltar();
      await ocupada;
      await recibe;
      await suma;
    } finally {
      // Si algo falla, se suelta igual: si no, cerrar las conexiones se
      // quedaba esperando y el error verdadero salía tres minutos después.
      soltar();
    }
  } else {
    await a.begin(darElSistema);
    await otra.begin((q) => sumar(q, t.negocio, vendedora, "encargado"));
  }
  const [trabaja] = await b.dueno<{ t: boolean }[]>`
    select identidad.trabaja_con_el_sistema(${vendedora}::uuid, 'sistema') as t`;
  expect(trabaja?.t).toBe(true);
  return venceEn(sesion);
}

describe("RF-NEG-13: sumarse a un negocio mientras ese negocio acorta", () => {
  it("RF-NEG-13: en fila, la encargada nueva queda con los tiempos de encargada", async () => {
    expect(await escenario(false)).toBeLessThanOrEqual(12 * 60 * 60 + 5);
  }, 120_000);

  it("RF-NEG-13: en carrera, la encargada nueva queda con los tiempos de encargada", async () => {
    expect(await escenario(true)).toBeLessThanOrEqual(12 * 60 * 60 + 5);
  }, 120_000);
});
