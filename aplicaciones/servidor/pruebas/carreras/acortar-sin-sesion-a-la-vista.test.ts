// RF-NEG-13: acortar los tiempos de la sesión cuando, al mirar, la persona
// todavía no tiene una sesión abierta a la vista: la está creando, o la que
// tiene vence justo mientras la usa. Entrar y anotar un uso tienen que estar
// esperando en el candado de cada uno de sus negocios, también el que se sumó
// a mitad de camino. En la imagen de Supabase (PostgreSQL 17, la de la base
// real), con los roles de la aplicación y de Better Auth, y con el orden
// forzado: sin la protección fallan siempre.
import { createHash } from "node:crypto";
import { conLaAppQueYaVale } from "@coddvisor/base/pruebas";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { transaccionDetenida } from "./pausa.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const LLAVE_DEL_SISTEMA = `llave-del-sistema-${crypto.randomUUID()}`;
const UNA_HORA = 60 * 60;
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

/** Suma la cuenta al negocio con ese rol. */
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

type Negocio = { negocio: string; duena: string };

/** Un negocio con el sistema y su dueña. */
async function negocio(): Promise<Negocio> {
  const duena = await cuenta();
  const n = crypto.randomUUID();
  await b.dueno.begin(async (t) => {
    await t.unsafe("insert into nucleo.tenant (id, nombre) values ($1, 'Negocio de prueba')", [n]);
    await sumar(t, n, duena, "dueno", true);
    await t.unsafe(
      "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now() - interval '1 minute')",
      [n],
    );
  });
  return { negocio: n, duena };
}

async function abrir(t: postgres.TransactionSql, n: Negocio) {
  await t.unsafe("select portero.abrir_negocio($1, $2, $3)", [
    LLAVE_DEL_SISTEMA,
    n.duena,
    n.negocio,
  ]);
}

/** La dueña invita a la cuenta como vendedora. Devuelve el resumen del enlace. */
async function invitar(n: Negocio, c: string): Promise<string> {
  const enlace = resumen(crypto.randomUUID());
  // Con una app de códigos que ya pasó su espera (RF-NEG-15).
  await conLaAppQueYaVale(comoDueno, n.duena);
  await b.dueno.unsafe(
    `insert into identidad.invitacion (tenant_id, id, correo, token_resumen, rol_codigo, vence_en, invito_membresia_id)
     select m.tenant_id, gen_random_uuid(), c.correo, $3, 'vendedor', now() + interval '1 day', m.id
       from identidad.membresia m, control.cuenta c
      where m.tenant_id = $1 and m.cuenta_id = $2 and c.id = $4`,
    [n.negocio, n.duena, enlace, c],
  );
  return enlace;
}

/** Entrar: Better Auth crea la sesión del sistema, en la conexión o transacción t. */
const entrarEn = (t: postgres.Sql | postgres.TransactionSql, id: string, c: string) =>
  t.unsafe(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo) values ($1, $2, $3, now() + interval '60 days', 'sistema')",
    [id, c, resumen(id)],
  );

/** La dueña acorta a las vendedoras a una hora, por su puerta. */
const acortarAUnaHora = (n: Negocio) =>
  app.begin(async (t) => {
    await t.unsafe("select portero.abrir_negocio($1, $2, $3)", [
      LLAVE_DEL_SISTEMA,
      n.duena,
      n.negocio,
    ]);
    await t.unsafe("select identidad.cambiar_tiempo_de_sesion($1, 'vendedor', 60)", [
      crypto.randomUUID(),
    ]);
  });

/** En cuántos segundos vence la sesión, desde este momento. */
async function venceEn(sesion: string): Promise<number> {
  const [f] = await b.dueno<{ s: number }[]>`
    select extract(epoch from vence_en - clock_timestamp())::int as s from control.sesion where id = ${sesion}`;
  return f?.s as number;
}

/** Cuántas conexiones de ese usuario esperan un candado consultivo. */
async function esperando(usuario: string): Promise<number> {
  const [f] = await b.dueno<{ n: number }[]>`
    select count(*)::int as n from pg_stat_activity
     where wait_event_type = 'Lock' and wait_event = 'advisory' and usename = ${usuario}`;
  return f?.n ?? 0;
}

/** Espera a que la promesa termine o a que una conexión de ese usuario quede esperando. */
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
    if (termino || (await esperando(usuario)) > 0) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  // Seguir igual dejaría la prueba en verde sin haber armado la carrera.
  throw new Error(`${usuario} no terminó ni quedó esperando un candado`);
}

describe("RF-NEG-13: acortar cuando la sesión todavía no está a la vista", () => {
  it("RF-NEG-13: quien entra mientras confirma su paso a otro negocio, y la dueña de ese negocio acorta, queda con el tiempo nuevo", async () => {
    const primero = await negocio();
    const segundo = await negocio();
    const ana = await cuenta();
    await b.dueno.begin((t) => sumar(t, primero.negocio, ana, "vendedor"));
    await b.dueno.unsafe(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'contrata_seguido', now() - interval '1 minute')",
      [segundo.negocio],
    );
    const enlace = await invitar(segundo, ana);
    const sesion = crypto.randomUUID();
    // Ana acepta la invitación y su confirmación tarda: sus disparadores ya
    // corrieron y tienen el candado del segundo negocio y el de su cuenta.
    const aceptando = transaccionDetenida(app, async (t) => {
      await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, ana]);
      await t.unsafe("select identidad.aceptar_invitacion($1, $2)", [segundo.negocio, enlace]);
      await t.unsafe("set constraints all immediate");
    });
    let entrando: ReturnType<typeof transaccionDetenida> | undefined;
    let acortando: Promise<unknown> = Promise.resolve();
    try {
      await aceptando.llego;
      // Entra en otro aparato: todavía no ve el segundo negocio y espera su candado.
      entrando = transaccionDetenida(auth, (t) => entrarEn(t, sesion, ana));
      await terminaOEspera(entrando.llego, "prueba_autenticacion");
      expect(await esperando("prueba_autenticacion")).toBe(1);
      aceptando.seguir();
      await aceptando.p;
      await entrando.llego;
      // La entrada ya calculó su plazo y no confirmó: la dueña acorta.
      acortando = acortarAUnaHora(segundo);
      await terminaOEspera(acortando, "prueba_servidor");
    } finally {
      aceptando.seguir();
      entrando?.seguir();
    }
    await entrando.p;
    await acortando;
    const falta = await venceEn(sesion);
    expect(falta).toBeGreaterThan(UNA_HORA - 60);
    expect(falta).toBeLessThanOrEqual(UNA_HORA + 5);
  }, 120_000);

  it("RF-NEG-13: a quien usa el sistema justo antes de vencer, mientras la dueña acorta, no se le alarga con el tiempo viejo", async () => {
    const n = await negocio();
    const ana = await cuenta();
    await b.dueno.begin((t) => sumar(t, n.negocio, ana, "vendedor"));
    const sesion = crypto.randomUUID();
    await entrarEn(auth, sesion, ana);
    await b.dueno.unsafe(
      "update control.sesion set ultimo_uso_en = now() - interval '6 days', vence_en = now() + interval '3 seconds' where id = $1",
      [sesion],
    );
    let alargadaA = 0;
    // Usa el sistema antes de vencer y su confirmación tarda.
    const usando = transaccionDetenida(otraApp, async (t) => {
      await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, ana]);
      const [f] = await t.unsafe<{ s: number }[]>(
        "select extract(epoch from vence_en - clock_timestamp())::int as s from identidad.anotar_uso_de_sesion($1, 0)",
        [sesion],
      );
      alargadaA = f?.s as number;
    });
    let acortando: Promise<unknown> = Promise.resolve();
    try {
      await usando.llego;
      // El cruce solo vale si el uso llegó a tiempo y la alargó.
      expect(alargadaA).toBeGreaterThan(UNA_HORA);
      // Lo confirmado todavía dice el vencimiento de antes: se deja pasar.
      let vencida = false;
      for (let i = 0; i < 200 && !vencida; i++) {
        vencida = (await venceEn(sesion)) < 0;
        if (!vencida) await new Promise((r) => setTimeout(r, 100));
      }
      expect(vencida).toBe(true);
      acortando = acortarAUnaHora(n);
      await terminaOEspera(acortando, "prueba_servidor");
    } finally {
      usando.seguir();
    }
    await usando.p;
    await acortando;
    const falta = await venceEn(sesion);
    expect(falta).toBeGreaterThan(UNA_HORA - 60);
    expect(falta).toBeLessThanOrEqual(UNA_HORA + 5);
  }, 120_000);

  it("RF-NEG-13: quien lleva esperando desde antes de sumarse a un negocio tampoco entra sin esperar a la dueña que acorta allí", async () => {
    const uno = await negocio();
    const dos = await negocio();
    const ana = await cuenta();
    await b.dueno.begin((t) => sumar(t, uno.negocio, ana, "vendedor"));
    for (const n of [uno, dos]) {
      await b.dueno.unsafe(
        "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'varias_sedes', now() - interval '1 minute')",
        [n.negocio],
      );
    }
    // Uno ya tiene sus tiempos puestos: su dueña puede cambiarlos.
    await app.begin(async (t) => {
      await abrir(t, uno);
      await t.unsafe("select identidad.sembrar_tiempos_de_sesion()");
    });
    const enlace = await invitar(dos, ana);
    const sesion = crypto.randomUUID();
    // La dueña de uno guarda el mismo tiempo de antes y su confirmación tarda.
    const enUno = transaccionDetenida(app, async (t) => {
      await abrir(t, uno);
      await t.unsafe("select identidad.cambiar_tiempo_de_sesion($1, 'vendedor', 10080)", [
        crypto.randomUUID(),
      ]);
    });
    let entrando: Promise<unknown> = Promise.resolve();
    let acortando: ReturnType<typeof transaccionDetenida> | undefined;
    try {
      await enUno.llego;
      // Ana entra: solo ve el primer negocio y espera su candado.
      entrando = auth.begin((t) => entrarEn(t, sesion, ana));
      await terminaOEspera(entrando, "prueba_autenticacion");
      // En otro aparato acepta la invitación al segundo, y queda confirmada.
      await otraApp.begin(async (t) => {
        await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, ana]);
        await t.unsafe("select identidad.aceptar_invitacion($1, $2)", [dos.negocio, enlace]);
      });
      // La dueña del segundo acorta y todavía no confirma.
      acortando = transaccionDetenida(otraApp, async (t) => {
        await abrir(t, dos);
        await t.unsafe("select identidad.cambiar_tiempo_de_sesion($1, 'vendedor', 60)", [
          crypto.randomUUID(),
        ]);
        await t.unsafe("set constraints all immediate");
      });
      await acortando.llego;
      enUno.seguir();
      await enUno.p;
      // Ana tiene que quedar esperando el candado del segundo, no entrar.
      await terminaOEspera(entrando, "prueba_autenticacion");
    } finally {
      enUno.seguir();
      acortando?.seguir();
    }
    await Promise.all([enUno.p, entrando, acortando?.p]);
    expect(await venceEn(sesion)).toBeLessThanOrEqual(UNA_HORA + 5);
  }, 120_000);
});
