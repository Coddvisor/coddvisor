// RF-NEG-13 (T9 de «Entrar con Google»): acortar los tiempos de la sesión a la
// vez que alguien entra, que anota un uso o que cambian a una integrante. Dos
// candados los ponen en fila (plan, «Riesgos»), el de la gente del negocio y el
// de cada cuenta: ninguna sesión queda con el tiempo viejo y nadie corta a
// nadie. Cada candado tiene su cruce con el orden forzado, que sin él falla
// siempre; las cien vueltas de cada carrera dependen de la suerte. En la imagen
// de Supabase (PostgreSQL 17, la de la base real), con los roles de la
// aplicación y de Better Auth.
import { createHash } from "node:crypto";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { transaccionDetenida } from "./pausa.ts";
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
async function negocio(rol: string): Promise<Negocio> {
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

type Negocio = { negocio: string; duena: string; otra: string };

/** La dueña entra a su negocio, por el portero. */
const abrirComoDuena = (t: postgres.TransactionSql, n: Negocio) =>
  t.unsafe("select portero.abrir_negocio($1, $2, $3)", [LLAVE_DEL_SISTEMA, n.duena, n.negocio]);

/** La dueña acorta el tiempo sin uso de un rol, por su puerta, en la transacción t. */
async function acortarEn(t: postgres.TransactionSql, n: Negocio, rol: string, minutos: number) {
  await abrirComoDuena(t, n);
  await t.unsafe("select identidad.cambiar_tiempo_de_sesion($1, $2, $3)", [
    crypto.randomUUID(),
    rol,
    minutos,
  ]);
}

const acortar = (n: Negocio, rol: string, minutos: number) =>
  app.begin((t) => acortarEn(t, n, rol, minutos));

/** La persona usó el sistema recién: la web lo avisa, en la transacción t. */
async function anotarUsoEn(t: postgres.TransactionSql, c: string, sesion: string) {
  await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, c]);
  await t.unsafe("select * from identidad.anotar_uso_de_sesion($1, 0)", [sesion]);
}

const anotarUso = (c: string, sesion: string) => otraApp.begin((t) => anotarUsoEn(t, c, sesion));

/** La membresía de la integrante y su versión, para las puertas. */
async function membresiaDe(n: Negocio): Promise<{ id: string; version: number }> {
  const [m] = await b.dueno<{ id: string; version: number }[]>`
    select id, version from identidad.membresia where tenant_id = ${n.negocio} and cuenta_id = ${n.otra}`;
  return m as { id: string; version: number };
}

/**
 * Deja a la dueña con su segundo paso dado y devuelve el cambio que pasa a la
 * integrante a contadora (12 horas sin uso), por la puerta de cambiar el rol.
 */
async function pasarAContadora(n: Negocio) {
  const deLaDuena = await entrar(n.duena);
  await b.dueno.unsafe(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [n.duena, deLaDuena],
  );
  const m = await membresiaDe(n);
  return async (t: postgres.TransactionSql) => {
    await abrirComoDuena(t, n);
    await t.unsafe("select identidad.cambiar_rol($1, $2, $3, $4, 'contador', null)", [
      crypto.randomUUID(),
      deLaDuena,
      m.id,
      m.version,
    ]);
  };
}

/** En cuántos segundos vence la sesión, desde este momento. */
async function venceEn(sesion: string): Promise<number> {
  const [f] = await b.dueno<{ s: number }[]>`
    select extract(epoch from vence_en - clock_timestamp())::int as s from control.sesion where id = ${sesion}`;
  return f?.s as number;
}

/** Espera a que la promesa termine o a que una conexión de ese usuario espere un candado consultivo. */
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
  for (let i = 0; i < 400; i++) {
    if (termino) return;
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where wait_event_type = 'Lock' and wait_event = 'advisory' and usename = ${usuario}`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  // Seguir igual dejaría la prueba en verde sin haber armado la carrera.
  throw new Error(`${usuario} no terminó ni quedó esperando un candado`);
}

/** El código de error de una promesa que falló, o null si terminó bien. */
async function codigoDe(p: Promise<unknown>): Promise<string | null> {
  try {
    await p;
    return null;
  } catch (e) {
    return String((e as { code?: unknown }).code ?? e);
  }
}

describe("RF-NEG-13: acortar justo mientras alguien entra", () => {
  it("RF-NEG-13: quien entra con la transacción abierta hace esperar a quien acorta, y su sesión queda con el tiempo nuevo", async () => {
    const n = await negocio("vendedor");
    const id = crypto.randomUUID();
    // Entra: la sesión nace con los tiempos de antes, y la transacción sigue abierta.
    const entrando = transaccionDetenida(auth, (t) =>
      t.unsafe(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '60 days', 'sistema')",
        [id, n.otra, resumen(id)],
      ),
    );
    let acortando: Promise<unknown> = Promise.resolve();
    try {
      await entrando.llego;
      // La dueña acorta: con los candados, espera a que termine la entrada.
      acortando = acortar(n, "vendedor", 60);
      await terminaOEspera(acortando, "prueba_servidor");
    } finally {
      entrando.seguir();
    }
    await entrando.p;
    await acortando;
    expect(await venceEn(id)).toBeLessThanOrEqual(60 * 60 + 5);
  }, 120_000);

  it("RF-NEG-13: cambiarle el rol justo mientras entra espera a la entrada, y su sesión queda con el tiempo del rol nuevo", async () => {
    // Cambiar un rol comparte con la entrada el candado de la gente del
    // negocio: aquí solo el de la cuenta los pone en fila.
    const n = await negocio("vendedor");
    const cambio = await pasarAContadora(n);
    const id = crypto.randomUUID();
    const entrando = transaccionDetenida(auth, (t) =>
      t.unsafe(
        "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '60 days', 'sistema')",
        [id, n.otra, resumen(id)],
      ),
    );
    let cambiando: Promise<unknown> = Promise.resolve();
    try {
      await entrando.llego;
      cambiando = otraApp.begin(cambio);
      await terminaOEspera(cambiando, "prueba_servidor");
    } finally {
      entrando.seguir();
    }
    await entrando.p;
    await cambiando;
    expect(await venceEn(id)).toBeLessThanOrEqual(12 * 60 * 60 + 5);
  }, 120_000);

  it("RF-NEG-13: quien ya tiene una sesión y entra en otro aparato mientras la dueña acorta: entran las dos cosas y las dos sesiones quedan con el tiempo nuevo", async () => {
    // Al entrar se traban los negocios y después la cuenta, en el orden de
    // quien acorta. Al revés, la entrada toma la cuenta y espera al negocio,
    // y quien acorta, que ya tiene el negocio, espera esa cuenta por la sesión
    // que estaba abierta: Postgres corta a uno (40P01).
    const n = await negocio("vendedor");
    const primera = await entrar(n.otra);
    const acortando = transaccionDetenida(app, (t) => acortarEn(t, n, "vendedor", 60));
    let entrando: Promise<string> = Promise.resolve("");
    try {
      await acortando.llego;
      entrando = entrar(n.otra);
      await terminaOEspera(entrando, "prueba_autenticacion");
    } finally {
      acortando.seguir();
    }
    expect({ acortar: await codigoDe(acortando.p), entrar: await codigoDe(entrando) }).toEqual({
      acortar: null,
      entrar: null,
    });
    expect(await venceEn(primera)).toBeLessThanOrEqual(60 * 60 + 5);
    expect(await venceEn(await entrando)).toBeLessThanOrEqual(60 * 60 + 5);
  }, 120_000);
});

describe("RF-NEG-13: acortar justo mientras se anota un uso", () => {
  it("RF-NEG-13: a quien le queda poco y usa el sistema mientras la dueña acorta no se le alarga con el tiempo viejo", async () => {
    const n = await negocio("vendedor");
    const sesion = await entrar(n.otra);
    // Su último uso fue hace casi siete días: le quedan 30 minutos, menos que
    // la hora nueva. Acortar no toca entonces su sesión, y el candado de la
    // fila que toma el uso no alcanza: solo el de la cuenta hace que quien
    // acorta mire lo que el uso alargó.
    await b.dueno.unsafe(
      "update control.sesion set ultimo_uso_en = now() - interval '6 days', vence_en = now() + interval '30 minutes' where id = $1",
      [sesion],
    );
    const usando = transaccionDetenida(otraApp, (t) => anotarUsoEn(t, n.otra, sesion));
    let acortando: Promise<unknown> = Promise.resolve();
    try {
      await usando.llego;
      acortando = acortar(n, "vendedor", 60);
      await terminaOEspera(acortando, "prueba_servidor");
    } finally {
      usando.seguir();
    }
    await usando.p;
    await acortando;
    expect(await venceEn(sesion)).toBeLessThanOrEqual(60 * 60 + 5);
  }, 120_000);
});

// Quien cambia a una integrante toma, al confirmar, el candado de la gente del
// negocio y después el de la cuenta de ella, en el mismo orden que quien
// acorta. Sin el primero en el primer disparador que corre, toma su cuenta y
// recién después espera al negocio, que a su vez espera esa cuenta: se esperan
// los dos y Postgres corta a uno (40P01). Cada caso cuida un disparador: el que
// corre primero.
describe("RF-NEG-13: cambiar a una integrante mientras el negocio acorta", () => {
  /**
   * La dueña acorta a sus contadores a una hora y su commit tarda; mientras,
   * corre el cambio. Devuelve con qué error terminó cada uno, o null.
   */
  async function mientrasSeAcorta(
    n: Negocio,
    cambio: (t: postgres.TransactionSql) => Promise<unknown>,
  ) {
    const acortando = transaccionDetenida(app, (t) => acortarEn(t, n, "contador", 60));
    let cambiando: Promise<unknown> = Promise.resolve();
    try {
      await acortando.llego;
      cambiando = otraApp.begin(cambio);
      await terminaOEspera(cambiando, "prueba_servidor");
    } finally {
      acortando.seguir();
    }
    return { acortar: await codigoDe(acortando.p), cambio: await codigoDe(cambiando) };
  }

  it("RF-NEG-13: quien estaba de baja vuelve mientras la dueña acorta: entran las dos cosas y su sesión queda con el tiempo nuevo", async () => {
    // Su disparador de la membresía corre primero: la puerta la activa antes de darle el rol.
    const n = await negocio("vendedor");
    // El plan gratis admite solo a la dueña: sin otro, no podría volver.
    await b.dueno.unsafe(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute')",
      [n.negocio],
    );
    const sesion = await entrar(n.otra);
    const m = await membresiaDe(n);
    await app.begin(async (t) => {
      await abrirComoDuena(t, n);
      await t.unsafe("select identidad.cambiar_situacion($1, null, $2, $3, 'de_baja')", [
        crypto.randomUUID(),
        m.id,
        m.version,
      ]);
    });
    const enlace = resumen(crypto.randomUUID());
    await b.dueno.unsafe(
      `insert into identidad.invitacion (tenant_id, id, correo, token_resumen, rol_codigo, vence_en, invito_membresia_id)
       select m.tenant_id, gen_random_uuid(), c.correo, $3, 'contador', now() + interval '1 day', m.id
         from identidad.membresia m, control.cuenta c
        where m.tenant_id = $1 and m.cuenta_id = $2 and c.id = $4`,
      [n.negocio, n.duena, enlace, n.otra],
    );

    const fin = await mientrasSeAcorta(n, async (t) => {
      await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, n.otra]);
      await t.unsafe("select identidad.aceptar_invitacion($1, $2)", [n.negocio, enlace]);
    });

    expect(fin).toEqual({ acortar: null, cambio: null });
    expect(await venceEn(sesion)).toBeLessThanOrEqual(60 * 60 + 5);
  }, 120_000);

  it("RF-NEG-13: cambiar de rol a alguien mientras la dueña acorta ese rol: entran las dos cosas y su sesión queda con el tiempo nuevo", async () => {
    // Su disparador de la asignación corre primero: la puerta cambia los roles antes que la membresía.
    const n = await negocio("vendedor");
    const sesion = await entrar(n.otra);

    const fin = await mientrasSeAcorta(n, await pasarAContadora(n));

    expect(fin).toEqual({ acortar: null, cambio: null });
    expect(await venceEn(sesion)).toBeLessThanOrEqual(60 * 60 + 5);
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
