// RF-NEG-13 (T9 de «Entrar con Google»): acortar los tiempos de la sesión a la
// vez que alguien entra, que anota un uso o que le cambian el rol. Un candado
// por cuenta los pone en fila (plan, «Riesgos»): ninguna sesión queda con el
// tiempo viejo. Primero el cruce que solo el candado resuelve, con el orden
// forzado (sin el candado, la sesión que nace queda con el tiempo viejo); después,
// cien vueltas de cada carrera. En la imagen de Supabase (PostgreSQL 17, la de
// la base real), con los roles de la aplicación y de Better Auth.
import { createHash } from "node:crypto";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const VUELTAS = 100;
const LLAVE_DEL_SISTEMA = `llave-del-sistema-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

let b: BaseDeSupabase;
let app: postgres.Sql;
let otraApp: postgres.Sql;
let auth: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  await b.dueno.unsafe("select portero.poner_llave_de($1, 'sistema')", [
    resumen(LLAVE_DEL_SISTEMA),
  ]);
  app = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  otraApp = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  auth = await conectar(`postgres://prueba_autenticacion:prueba@${b.base}`);
}, 300_000);

afterAll(async () => {
  await app?.end();
  await otraApp?.end();
  await auth?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

/** Una cuenta que ya entró, como la deja Better Auth. */
async function cuenta(): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno.unsafe(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (gen_random_uuid(), $1, now() - interval '1 minute')",
    [correo],
  );
  await b.dueno.unsafe(
    "insert into control.cuenta (id, nombre, correo, correo_verificado) values ($1, 'Persona de prueba', $2, true)",
    [id, correo],
  );
  return id;
}

/** Un negocio con el sistema, su dueña y una integrante con su rol. */
async function negocio(rol: string): Promise<{ negocio: string; duena: string; otra: string }> {
  const duena = await cuenta();
  const otra = await cuenta();
  const n = crypto.randomUUID();
  await b.dueno.begin(async (t) => {
    await t.unsafe("insert into nucleo.tenant (id, nombre) values ($1, 'Negocio de prueba')", [n]);
    for (const [c, r, principal] of [
      [duena, "dueno", true],
      [otra, rol, false],
    ] as const) {
      const m = crypto.randomUUID();
      await t.unsafe(
        "insert into identidad.membresia (tenant_id, id, cuenta_id, principal, situacion) values ($1, $2, $3, $4, 'activa')",
        [n, m, c, principal],
      );
      await t.unsafe(
        "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, $3)",
        [n, m, r],
      );
    }
    await t.unsafe(
      "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now() - interval '1 minute')",
      [n],
    );
  });
  return { negocio: n, duena, otra };
}

/** Entrar: Better Auth crea la sesión del sistema. Devuelve su id. */
async function entrar(c: string): Promise<string> {
  const id = crypto.randomUUID();
  await auth.unsafe(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '60 days', 'sistema')",
    [id, c, resumen(id)],
  );
  return id;
}

/** La dueña acorta el tiempo sin uso de un rol, por su puerta. */
const acortar = (n: { negocio: string; duena: string }, rol: string, minutos: number) =>
  app.begin(async (t) => {
    await t.unsafe("select portero.abrir_negocio($1, $2, $3)", [
      LLAVE_DEL_SISTEMA,
      n.duena,
      n.negocio,
    ]);
    await t.unsafe("select identidad.cambiar_tiempo_de_sesion($1, $2, $3)", [
      crypto.randomUUID(),
      rol,
      minutos,
    ]);
  });

/** La persona usó el sistema recién: la web lo avisa. */
const anotarUso = (c: string, sesion: string) =>
  otraApp.begin(async (t) => {
    await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, c]);
    await t.unsafe("select * from identidad.anotar_uso_de_sesion($1, 0)", [sesion]);
  });

/** En cuántos segundos vence la sesión, desde este momento. */
async function venceEn(sesion: string): Promise<number> {
  const [f] = await b.dueno<{ s: number }[]>`
    select extract(epoch from vence_en - clock_timestamp())::int as s from control.sesion where id = ${sesion}`;
  return f?.s as number;
}

/** Espera a que una conexión de ese usuario quede en una transacción abierta y quieta. */
async function quieta(usuario: string): Promise<void> {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity where state = 'idle in transaction' and usename = ${usuario}`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`${usuario} no quedó con su transacción abierta`);
}

/** Espera a que la promesa termine o a que una conexión de ese usuario espere un candado. */
async function terminaOEspera(p: Promise<unknown>, usuario: string): Promise<void> {
  let termino = false;
  void p.then(
    () => {
      termino = true;
    },
    () => {
      termino = true;
    },
  );
  for (let i = 0; i < 400 && !termino; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and usename = ${usuario}`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
}

describe("RF-NEG-13: acortar justo mientras alguien entra", () => {
  it("RF-NEG-13: quien entra con la transacción abierta hace esperar a quien acorta, y su sesión queda con el tiempo nuevo", async () => {
    const n = await negocio("vendedor");
    let soltar: () => void = () => {};
    const suelta = new Promise<void>((r) => {
      soltar = r;
    });
    const id = crypto.randomUUID();
    // Entra: la sesión nace con los tiempos de antes, y la transacción sigue abierta.
    const entrando = auth.begin(async (t) => {
      await t.unsafe(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '60 days', 'sistema')",
        [id, n.otra, resumen(id)],
      );
      await suelta;
    });
    await quieta("prueba_autenticacion");
    // La dueña acorta: con el candado por cuenta, espera a que termine la entrada.
    const acortando = acortar(n, "vendedor", 60);
    await terminaOEspera(acortando, "prueba_servidor");
    soltar();
    await entrando;
    await acortando;
    expect(await venceEn(id)).toBeLessThanOrEqual(60 * 60 + 5);
  }, 120_000);
});

describe("RF-NEG-13: acortar los tiempos a la vez que otra cosa", () => {
  it("RF-NEG-13: acortar mientras alguien entra deja su sesión con el tiempo nuevo", async () => {
    const largas: string[] = [];
    for (let i = 0; i < VUELTAS; i++) {
      const n = await negocio("vendedor");
      const [, sesion] = await Promise.all([acortar(n, "vendedor", 60), entrar(n.otra)]);
      if ((await venceEn(sesion)) > 60 * 60 + 5) largas.push(sesion);
    }
    expect(largas).toEqual([]);
  }, 600_000);

  it("RF-NEG-13: acortar mientras se anota un uso deja la sesión con el tiempo nuevo", async () => {
    const largas: string[] = [];
    for (let i = 0; i < VUELTAS; i++) {
      const n = await negocio("vendedor");
      const sesion = await entrar(n.otra);
      await Promise.all([acortar(n, "vendedor", 60), anotarUso(n.otra, sesion)]);
      if ((await venceEn(sesion)) > 60 * 60 + 5) largas.push(sesion);
    }
    expect(largas).toEqual([]);
  }, 600_000);

  it("RF-NEG-13: cambiar el rol mientras se anota un uso deja la sesión con los tiempos del rol nuevo", async () => {
    const largas: string[] = [];
    for (let i = 0; i < VUELTAS; i++) {
      const n = await negocio("vendedor");
      const sesion = await entrar(n.otra);
      const aEncargada = b.dueno.unsafe(
        `update identidad.asignacion a set rol_codigo = 'encargado' from identidad.membresia m
            where m.tenant_id = a.tenant_id and m.id = a.membresia_id and m.tenant_id = $1 and m.cuenta_id = $2`,
        [n.negocio, n.otra],
      );
      await Promise.all([aEncargada, anotarUso(n.otra, sesion)]);
      if ((await venceEn(sesion)) > 12 * 60 * 60 + 5) largas.push(sesion);
    }
    expect(largas).toEqual([]);
  }, 600_000);
});
