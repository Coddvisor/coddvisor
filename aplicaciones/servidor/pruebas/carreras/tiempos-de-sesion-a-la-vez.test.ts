// RF-NEG-13 (T9 de «Entrar con Google»): acortar los tiempos de la sesión a la
// vez que alguien entra, que anota un uso o que cambian a una integrante. Dos
// candados los ponen en fila (plan, «Riesgos»), el de la gente del negocio y el
// de cada cuenta: ninguna sesión queda con el tiempo viejo y nadie corta a
// nadie. Cada candado tiene su cruce con el orden forzado, que sin él falla
// siempre; las cien vueltas de cada carrera dependen de la suerte. Además, dos
// puertas de tiempos del mismo negocio van en fila y miran el permiso después de
// esperar; quien anota un uso traba la fila de su sesión y mira el reloj después
// de esperar; y quien acorta toma las cuentas siempre en el mismo orden. Cada
// cosa tiene también su cruce. En la imagen de Supabase (PostgreSQL 17, la de la
// base real), con los roles de la aplicación y de Better Auth.
import { createHash } from "node:crypto";
import { conLaAppQueYaVale } from "@coddvisor/base/pruebas";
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

/** Consulta como el dueño de la base y devuelve las filas. */
const comoDueno = async <T>(sql: string, p: unknown[] = []): Promise<T[]> =>
  (await b.dueno.unsafe(sql, p as never[])) as unknown as T[];

/** Una cuenta que ya entró, como la deja Better Auth. */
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

/** Un negocio con el sistema, su dueña, una integrante con su rol y, si las hay, más cuentas con ese rol. */
async function negocio(rol: string, ...demas: string[]): Promise<Negocio> {
  const duena = await cuenta();
  const otra = await cuenta();
  const n = crypto.randomUUID();
  await b.dueno.begin(async (t) => {
    await t.unsafe("insert into nucleo.tenant (id, nombre) values ($1, 'Negocio de prueba')", [n]);
    for (const [c, r, principal] of [
      [duena, "dueno", true],
      [otra, rol, false],
      ...demas.map((c) => [c, rol, false] as const),
    ] as const) {
      const m = crypto.randomUUID();
      await t.unsafe(
        "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, $4, 'activa')",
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
  // Con una app de códigos que ya pasó su espera (RF-NEG-15).
  await conLaAppQueYaVale(comoDueno, n.duena);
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

/**
 * Espera a que haya tantas conexiones de ese usuario esperando un candado, el
 * que sea: sin la protección que se cuida, lo otro no espera un candado
 * consultivo sino una fila. Si la transacción p termina antes, la carrera no se
 * armó.
 */
async function quedaEsperando(p: Promise<unknown>, usuario: string, cuantas = 1): Promise<void> {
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
    if (termino) throw new Error(`${usuario} terminó sin esperar: no hubo carrera`);
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where wait_event_type = 'Lock' and usename = ${usuario}`;
    if ((f?.n ?? 0) >= cuantas) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`${usuario} no quedó esperando un candado`);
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
    await conLaAppQueYaVale(comoDueno, n.duena);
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

// Cada puerta mira lo que hay antes de escribir. Sin el candado de los tiempos
// del negocio (identidad.trabar_tiempos_de_sesion), la segunda mira lo de antes
// y abre un tramo que se cruza con el de la primera: 23P01.
describe("RF-NEG-13: dos puertas de tiempos a la vez sobre el mismo negocio", () => {
  it("RF-NEG-13: la dueña cambia el mismo tiempo desde dos aparatos a la vez: entran los dos cambios y queda el último", async () => {
    const n = await negocio("vendedor");
    await app.begin(async (t) => {
      await abrirComoDuena(t, n);
      await t.unsafe("select identidad.sembrar_tiempos_de_sesion()");
    });
    const primero = transaccionDetenida(app, (t) => acortarEn(t, n, "vendedor", 60));
    let segundo: Promise<unknown> = Promise.resolve();
    try {
      await primero.llego;
      segundo = otraApp.begin((t) => acortarEn(t, n, "vendedor", 1440));
      await quedaEsperando(segundo, "prueba_servidor");
    } finally {
      primero.seguir();
    }
    expect({ primero: await codigoDe(primero.p), segundo: await codigoDe(segundo) }).toEqual({
      primero: null,
      segundo: null,
    });
    const tramos = await b.dueno`
      select minutos_sin_uso as minutos, vigente_hasta is null as abierto
        from identidad.sesion_del_negocio
       where tenant_id = ${n.negocio} and rol_codigo = 'vendedor' order by vigente_desde`;
    expect([...tramos]).toEqual([
      { minutos: 10080, abierto: false },
      { minutos: 60, abierto: false },
      { minutos: 1440, abierto: true },
    ]);
  }, 120_000);

  it("RF-NEG-13: dos personas entran a la vez a un negocio que nunca tuvo sus tiempos: se los da una sola y la otra no falla", async () => {
    const n = await negocio("vendedor");
    const dio: boolean[] = [];
    const sembrarComo = (c: string) => async (t: postgres.TransactionSql) => {
      await t.unsafe("select portero.abrir_negocio($1, $2, $3)", [LLAVE_DEL_SISTEMA, c, n.negocio]);
      const [f] = await t.unsafe("select identidad.sembrar_tiempos_de_sesion() as dio");
      dio.push(f?.dio);
    };
    const primera = transaccionDetenida(app, sembrarComo(n.duena));
    let segunda: Promise<unknown> = Promise.resolve();
    try {
      await primera.llego;
      segunda = otraApp.begin(sembrarComo(n.otra));
      await quedaEsperando(segunda, "prueba_servidor");
    } finally {
      primera.seguir();
    }
    expect({ primera: await codigoDe(primera.p), segunda: await codigoDe(segunda) }).toEqual({
      primera: null,
      segunda: null,
    });
    expect(dio).toEqual([true, false]);
    const delNegocio = await b.dueno`
      select rol_codigo as rol, minutos_sin_uso as minutos from identidad.sesion_del_negocio
       where tenant_id = ${n.negocio} order by rol_codigo`;
    const deFabrica = await b.dueno`
      select rol_codigo as rol, minutos_sin_uso as minutos from identidad.sesion_de_rol
       where estado = 'activo' order by rol_codigo`;
    expect([...delNegocio]).toEqual([...deFabrica]);
  }, 120_000);

  it("RF-NEG-13: a una segunda dueña que suspenden mientras espera su turno no se le acepta el cambio", async () => {
    // La puerta mira el permiso después de esperar el candado: si lo mirara
    // antes, entraría el cambio de quien ya no puede hacerlo.
    const n = await negocio("dueno");
    await app.begin(async (t) => {
      await abrirComoDuena(t, n);
      await t.unsafe("select identidad.sembrar_tiempos_de_sesion()");
    });
    const m = await membresiaDe(n);
    const primero = transaccionDetenida(app, (t) => acortarEn(t, n, "vendedor", 60));
    let suspendiendo: Promise<unknown> = Promise.resolve();
    let suCambio: Promise<unknown> = Promise.resolve();
    try {
      await primero.llego;
      suspendiendo = otraApp.begin(async (t) => {
        await abrirComoDuena(t, n);
        await t.unsafe("select identidad.cambiar_situacion($1, null, $2, $3, 'suspendida')", [
          crypto.randomUUID(),
          m.id,
          m.version,
        ]);
      });
      await quedaEsperando(suspendiendo, "prueba_servidor");
      suCambio = app.begin(async (t) => {
        await abrirComoDuena(t, { ...n, duena: n.otra });
        await t.unsafe("select identidad.cambiar_tiempo_de_sesion($1, 'contador', 15)", [
          crypto.randomUUID(),
        ]);
      });
      await quedaEsperando(suCambio, "prueba_servidor", 2);
    } finally {
      primero.seguir();
    }
    await primero.p;
    await suspendiendo;
    expect(await codigoDe(suCambio)).toBe("CV090");
  }, 120_000);
});

// Cerrar una sesión (Better Auth, al salir) no toma el candado de las sesiones
// de la cuenta: quien anota un uso traba la fila (`for update`) antes de mirar
// si sigue abierta. Sin eso la mira abierta, espera recién al escribirla y
// alarga una sesión ya cerrada.
describe("RF-NEG-13: cerrar la sesión justo mientras se anota un uso", () => {
  it("RF-NEG-13: un uso que llega mientras la sesión se cierra no la alarga ni le cambia el último uso", async () => {
    const n = await negocio("vendedor");
    const sesion = await entrar(n.otra);
    // Le quedan 30 minutos y su último uso fue hace seis días: un uso la llevaría a siete días.
    await b.dueno.unsafe(
      "update control.sesion set ultimo_uso_en = now() - interval '6 days', vence_en = now() + interval '30 minutes' where id = $1",
      [sesion],
    );
    const comoEsta = async () => {
      const [f] = await b.dueno<{ estado: string; vence: string; uso: string }[]>`
        select estado, vence_en::text as vence, ultimo_uso_en::text as uso
          from control.sesion where id = ${sesion}`;
      return f;
    };
    const antes = await comoEsta();
    // Salir del sistema en otra pestaña: Better Auth la pasa a eliminada.
    const cerrando = transaccionDetenida(auth, (t) =>
      t.unsafe("update control.sesion set estado = 'eliminado' where id = $1", [sesion]),
    );
    let usando: Promise<unknown> = Promise.resolve();
    try {
      await cerrando.llego;
      usando = anotarUso(n.otra, sesion);
      await quedaEsperando(usando, "prueba_servidor");
    } finally {
      cerrando.seguir();
    }
    await cerrando.p;
    await usando;
    expect(await comoEsta()).toEqual({ ...antes, estado: "eliminado" });
  }, 120_000);
});

// Un uso mira la hora después de esperar el candado (`clock_timestamp()`): con
// la del comienzo de su transacción reviviría una sesión que venció mientras.
describe("RF-NEG-13: una sesión que vence mientras su uso espera", () => {
  it("RF-NEG-13: un uso que llegó a tiempo pero esperó hasta que la sesión venció no la revive", async () => {
    const n = await negocio("vendedor");
    const sesion = await entrar(n.otra);
    await b.dueno.unsafe(
      "update control.sesion set ultimo_uso_en = now() - interval '6 days', vence_en = now() + interval '5 seconds' where id = $1",
      [sesion],
    );
    // Otra cosa de su cuenta, como alguien que acorta, la hace esperar.
    const ocupada = transaccionDetenida(
      b.dueno,
      (t) => t`select identidad.trabar_sesiones_de(${n.otra})`,
    );
    let usando: Promise<unknown> = Promise.resolve();
    try {
      await ocupada.llego;
      usando = anotarUso(n.otra, sesion);
      await quedaEsperando(usando, "prueba_servidor");
      // El cruce solo vale si el uso empezó antes de que venciera.
      expect(await venceEn(sesion)).toBeGreaterThan(0);
      await b.dueno`
        select pg_sleep(greatest(extract(epoch from vence_en - clock_timestamp()), 0) + 0.2)
          from control.sesion where id = ${sesion}`;
    } finally {
      ocupada.seguir();
    }
    await ocupada.p;
    await usando;
    expect(await venceEn(sesion)).toBeLessThanOrEqual(0);
  }, 120_000);
});

// Dos negocios acortan a la vez y comparten gente: cada uno toma las cuentas de
// la suya, siempre en el mismo orden (`order by m.cuenta_id`). Sin pedirlo, la
// base no promete ningún orden, aunque en las pruebas, con sus ajustes de
// siempre, lee ordenado; por eso aquí una conexión lee sin ordenar (agrupando) y
// la otra ordenando. Sin el `order by`, una toma primero a quien la otra toma
// después y Postgres corta a una (40P01). Cada vuelta, con otras dos personas,
// lo nota una de cada dos veces.
describe("RF-NEG-13: dos negocios con la misma gente acortan a la vez", () => {
  const PAREJAS = 20;

  it("RF-NEG-13: dos dueñas acortan a la vez y entran los dos cambios, en cualquier orden que la base lea a la gente que comparten", async () => {
    const agrupando = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
    const ordenando = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
    const cortadas: unknown[] = [];
    try {
      for (let i = 0; i < PAREJAS; i++) {
        const ana = await cuenta();
        const luis = await cuenta();
        const uno = await negocio("vendedor", ana, luis);
        const dos = await negocio("vendedor", ana, luis);
        await entrar(ana);
        await entrar(luis);
        // Las dos cuentas ocupadas, como si cada persona estuviera usando el sistema.
        const ocupadas = transaccionDetenida(
          b.dueno,
          (t) =>
            t`select identidad.trabar_sesiones_de(${ana}), identidad.trabar_sesiones_de(${luis})`,
        );
        let primera: Promise<unknown> = Promise.resolve();
        let segunda: Promise<unknown> = Promise.resolve();
        try {
          await ocupadas.llego;
          primera = agrupando.begin(async (t) => {
            await t.unsafe("set local enable_sort = off");
            await acortarEn(t, uno, "vendedor", 60);
          });
          await quedaEsperando(primera, "prueba_servidor");
          segunda = ordenando.begin(async (t) => {
            await t.unsafe("set local enable_hashagg = off");
            await acortarEn(t, dos, "vendedor", 60);
          });
          await quedaEsperando(segunda, "prueba_servidor", 2);
        } finally {
          ocupadas.seguir();
        }
        await ocupadas.p;
        const fin = { primera: await codigoDe(primera), segunda: await codigoDe(segunda) };
        if (fin.primera !== null || fin.segunda !== null) cortadas.push(fin);
      }
    } finally {
      await agrupando.end();
      await ordenando.end();
    }
    expect(cortadas).toEqual([]);
  }, 300_000);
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
