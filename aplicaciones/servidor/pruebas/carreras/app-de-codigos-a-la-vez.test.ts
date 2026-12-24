// RF-NEG-15 («Estrenar el segundo paso», T14): dos cosas a la vez sobre la app
// de códigos de una cuenta, en la imagen de Supabase. Vale una, entera, y la
// otra lee lo que quedó:
// - dos apps que se preparan y dan su primer código a la vez: queda una sola;
// - un código revisado con una app nunca confirma otra que la reemplazó;
// - «No fui yo» justo cuando termina la espera, a la vez que un acceso: nunca
//   pasan los dos;
// - dar un acceso, o aceptar uno, mientras la app se quita: ningún acceso nace
//   de una app quitada.
// Cada carrera va cien veces, con su suerte. Además, los pares que cuida un
// candado se prueban con el orden forzado: una se detiene antes de confirmar y
// la otra tiene que quedar esperando.
import { createHash } from "node:crypto";
import { conLaAppQueYaVale } from "@coddvisor/base/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { codigoDelPaso, deBase32, pasoDe } from "@coddvisor/identidad/servidor";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { entrar, problema } from "../postulaciones-apoyo.ts";
import { transaccionDetenida } from "./pausa.ts";
import type { BaseDeSupabase } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

const VUELTAS = 100;
let LLAVE: string;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

let google: GoogleFalso;
let talento: TalentoEnSupabase;
let b: BaseDeSupabase;
let app: postgres.Sql;
let auth: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  talento = await talentoEnSupabase(google);
  b = talento.b;
  LLAVE = talento.entorno.PORTERO_LLAVE;
  const opciones = { prepare: false, max: 6, onnotice: () => {} };
  app = postgres(`postgres://prueba_servidor:prueba@${b.base}`, opciones);
  auth = postgres(`postgres://prueba_autenticacion:prueba@${b.base}`, opciones);
}, 180_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await Promise.all([app?.end(), auth?.end()]);
  await talento?.cerrar();
  await google?.cerrar();
});

type Tx = postgres.TransactionSql;
const comoDueno = <T>(sql: string, p: unknown[] = []): Promise<T[]> =>
  b.dueno.unsafe(sql, p as never[]) as unknown as Promise<T[]>;

async function cuenta(): Promise<{ id: string; correo: string }> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await comoDueno(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await comoDueno(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Persona de Prueba', $2, true)",
    [id, correo],
  );
  return { id, correo };
}

/** Entrar: Better Auth crea la sesión. Devuelve su id. */
async function sesion(c: string): Promise<string> {
  const id = crypto.randomUUID();
  await auth.unsafe(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '7 days')",
    [id, c, resumen(id)],
  );
  return id;
}

interface Duena {
  readonly id: string;
  readonly negocio: string;
  readonly sesion: string;
}

/** Una dueña con su negocio, un plan con lugar y una sesión. */
async function duena(): Promise<Duena> {
  const { id } = await cuenta();
  const negocio = crypto.randomUUID();
  const membresia = crypto.randomUUID();
  await b.dueno.begin(async (t) => {
    await t.unsafe("insert into nucleo.tenant (id, nombre) values ($1, 'Negocio de prueba')", [
      negocio,
    ]);
    await t.unsafe(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, true, 'activa')",
      [negocio, membresia, id],
    );
    await t.unsafe(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, 'dueno')",
      [negocio, membresia],
    );
    await t.unsafe(
      "insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde) values ($1, gen_random_uuid(), 'varias_sedes', now() - interval '1 minute')",
      [negocio],
    );
  });
  return { id, negocio, sesion: await sesion(id) };
}

/** El código de esta sesión ya se dio: vale una hora. */
const conCodigoDado = (d: Duena) =>
  comoDueno(
    "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
    [d.id, d.sesion],
  );

/** Lo que hace la persona, en su propia transacción del servidor. */
const enPersona = <T>(c: string, fn: (t: Tx) => Promise<T>) =>
  app.begin(async (t) => {
    await t.unsafe("select portero.abrir_persona($1, $2)", [LLAVE, c]);
    return fn(t);
  });

/** El código de error de la base, o null si terminó bien. */
async function codigoDe(p: Promise<unknown>): Promise<string | null> {
  try {
    await p;
    return null;
  } catch (e) {
    return String((e as { code?: unknown }).code ?? e);
  }
}

interface App {
  id: string;
  viva: boolean;
  confirmada: boolean;
  con_clave: boolean;
  quitada_como: string | null;
}
const appsDe = (c: string) =>
  comoDueno<App>(
    `select id, estado = 'activo' as viva, confirmada_en is not null as confirmada,
            secreto_cifrado is not null as con_clave, quitada_como
       from control.segundo_paso where cuenta_id = $1 order by creado_en`,
    [c],
  );

const abrirNegocio = (t: Tx, d: Duena) =>
  t.unsafe("select portero.abrir_negocio($1, $2, $3)", [LLAVE, d.id, d.negocio]);

/** Invita en la transacción t. Devuelve el resumen con que se acepta. */
async function invitarEn(t: Tx, d: Duena, correo: string): Promise<string> {
  await abrirNegocio(t, d);
  const [f] = await t.unsafe<{ token: string }[]>(
    "select token from identidad.invitar($1, $2, $3, 'contador', null)",
    [crypto.randomUUID(), d.sesion, correo],
  );
  return resumen(f?.token ?? "");
}
const invitar = (d: Duena, correo: string) => app.begin((t) => invitarEn(t, d, correo));

const aceptarEn = (t: Tx, d: Duena, token: string) =>
  t.unsafe("select identidad.aceptar_invitacion($1, $2)", [d.negocio, token]);
const aceptar = (c: string, d: Duena, token: string) => enPersona(c, (t) => aceptarEn(t, d, token));

/** Quita la app viva como lo harán las puertas del equipo: con su candado entero. */
async function quitarEn(t: Tx, c: string) {
  await t.unsafe("select pg_advisory_xact_lock(hashtextextended('segundo_paso|' || $1, 0))", [c]);
  await t.unsafe(
    "select identidad.quitar_la_app(s.id, 'administrador') from control.segundo_paso s where s.cuenta_id = $1 and s.estado = 'activo'",
    [c],
  );
}
const quitar = (c: string) => b.dueno.begin((t) => quitarEn(t, c));

const noFuiYo = (c: string, id: string) =>
  enPersona(c, (t) => t.unsafe("select identidad.no_fui_yo($1, 'no_fui_yo')", [id]));

const integrantes = async (d: Duena) =>
  (
    await comoDueno<{ n: number }>(
      "select count(*)::int as n from identidad.membresia where tenant_id = $1 and situacion = 'activa' and estado = 'activo'",
      [d.negocio],
    )
  )[0]?.n;

/** Un rato al azar, para que las dos lleguen a veces en un orden y a veces en el otro. */
const unPoco = (ms: number) => new Promise((r) => setTimeout(r, Math.random() * ms));

/** Espera a que una conexión del servidor de prueba quede detrás de un candado consultivo. */
async function quedaEsperando(p: Promise<unknown>, usuario = "prueba_servidor"): Promise<void> {
  let termino = false;
  const fin = () => {
    termino = true;
  };
  void p.then(fin, fin);
  for (let i = 0; i < 400; i++) {
    if (termino) throw new Error(`${usuario} terminó sin esperar: no hubo carrera`);
    const [f] = await comoDueno<{ n: number }>(
      "select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and wait_event = 'advisory' and usename = $1",
      [usuario],
    );
    if ((f?.n ?? 0) > 0) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`${usuario} no quedó esperando un candado`);
}

describe("RF-NEG-15: dos apps a la vez en la misma cuenta", () => {
  /** Otra vez quién es: nace una sesión con su prueba. */
  async function probada(c: string): Promise<string> {
    const deAntes = await sesion(c);
    const nueva = await sesion(c);
    await auth.unsafe("select identidad.anotar_prueba($1, $2, 'preparar_app')", [nueva, deAntes]);
    return nueva;
  }
  const candado = "select pg_advisory_xact_lock(hashtextextended('segundo_paso|' || $1, 0))";
  /** Prepara su app y da su primer código, como el servidor: lo revisa con la clave de la app viva. */
  const estrenar = async (c: string, s: string, paso: number) => {
    await enPersona(c, (t) =>
      t.unsafe("select identidad.preparar_mi_app($1, $2)", [s, `cifrado-${s}`]),
    );
    await unPoco(4);
    await enPersona(c, async (t) => {
      await t.unsafe(candado, [c]);
      const [viva] = await t.unsafe<{ clave: string }[]>(
        "select secreto_cifrado as clave from identidad.mi_segundo_paso()",
      );
      if (viva?.clave !== `cifrado-${s}`)
        throw Object.assign(new Error("El código es de otra app"), { code: "no_corresponde" });
      await t.unsafe("select identidad.dar_mi_segundo_paso($1, $2)", [s, paso]);
    });
  };

  it("RF-NEG-15: cien vueltas dejan una sola app, confirmada por quien la preparó, y la otra sin clave", async () => {
    for (let i = 0; i < VUELTAS; i++) {
      const d = await duena();
      const [una, otra] = [await probada(d.id), await probada(d.id)];
      const salidas = await Promise.all([
        codigoDe(estrenar(d.id, una, 10)),
        codigoDe(estrenar(d.id, otra, 20)),
      ]);
      // Una termina; la otra lee que su app ya no es la viva, o que ya hay una confirmada (CV053).
      expect(
        salidas.filter((s) => s === null),
        JSON.stringify(salidas),
      ).toHaveLength(1);
      expect(["no_corresponde", "CV053"]).toContain(salidas.find((s) => s !== null));
      const apps = await appsDe(d.id);
      const vivas = apps.filter((a) => a.viva);
      expect(vivas).toHaveLength(1);
      expect(vivas[0]).toMatchObject({ confirmada: true, con_clave: true });
      for (const a of apps.filter((x) => !x.viva))
        expect(a).toMatchObject({ con_clave: false, quitada_como: "sin_primer_codigo" });
      const [clave] = await comoDueno<{ clave: string }>(
        "select secreto_cifrado as clave from control.segundo_paso where id = $1",
        [vivas[0]?.id],
      );
      expect(clave?.clave).toBe(`cifrado-${salidas[0] === null ? una : otra}`);
    }
  }, 180_000);

  it("RF-NEG-15: un código de la app que otra sesión acaba de reemplazar no confirma la nueva", async () => {
    const p = await entrar(talento);
    const preparar = async () => {
      const r = await p.n.pedir("/api/cuenta/segundo-paso/app", { method: "POST" });
      expect(r.status).toBe(201);
      const { direccion } = (await r.json()) as { direccion: string };
      const [f] = await comoDueno<{ clave: string }>(
        "select secreto_cifrado as clave from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
        [p.cuenta],
      );
      const secreto = deBase32(new URL(direccion).searchParams.get("secret") ?? "");
      return { clave: f?.clave ?? "", codigo: codigoDelPaso(secreto, pasoDe(Date.now())) };
    };
    const nueva = await preparar();
    const vieja = await preparar();
    // Otra sesión la reemplaza: tiene el candado de la app y todavía no confirma.
    const reemplazo = transaccionDetenida(b.dueno, async (t) => {
      await quitarEn(t, p.cuenta);
      await t.unsafe(
        "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (gen_random_uuid(), $1, $2)",
        [p.cuenta, nueva.clave],
      );
    });
    let dando: Promise<Response> = Promise.resolve(new Response());
    try {
      await reemplazo.llego;
      dando = p.n.pedir("/api/cuenta/segundo-paso", {
        method: "POST",
        body: JSON.stringify({ codigo: vieja.codigo }),
      });
      await quedaEsperando(dando);
    } finally {
      reemplazo.seguir();
    }
    await reemplazo.p;
    const r = await dando;
    expect(r.status, await r.clone().text()).toBe(400);
    expect((await problema(r)).clave).toBe("identidad.errores.codigo_no_vale");
    expect((await appsDe(p.cuenta)).filter((a) => a.viva)).toMatchObject([{ confirmada: false }]);
  });
});

describe("RF-NEG-15: «No fui yo» justo al terminar la espera", () => {
  it("RF-NEG-15: cien vueltas: o la app se quita y no da ningún acceso, o ya valía y no se quita", async () => {
    let seQuito = 0;
    for (let i = 0; i < VUELTAS; i++) {
      const d = await duena();
      await conCodigoDado(d);
      const id = crypto.randomUUID();
      // La espera termina dentro de unos milisegundos, en medio de las dos.
      await comoDueno(
        `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
           values ($1, $2, 'cifrado', 'activo', 1, now() - interval '48 hours', clock_timestamp() + interval '8 milliseconds', now() + interval '7 days')`,
        [id, d.id],
      );
      const [quitarla, acceso] = await Promise.all([
        unPoco(16).then(() => codigoDe(noFuiYo(d.id, id))),
        unPoco(16).then(() => codigoDe(invitar(d, `gente-${id}@example.com`))),
      ]);
      const [a] = await appsDe(d.id);
      const [vivas] = await comoDueno<{ n: number }>(
        "select count(*)::int as n from control.sesion where cuenta_id = $1 and estado = 'activo'",
        [d.id],
      );
      if (quitarla === null) {
        seQuito += 1;
        // Se quitó durante la espera: ningún acceso salió con ella, ni antes ni después.
        expect(["CV361", "CV360", "CV088"], String(acceso)).toContain(acceso);
        expect(a).toMatchObject({ viva: false, con_clave: false, quitada_como: "no_fui_yo" });
        expect(vivas?.n).toBe(0);
      } else {
        expect(quitarla).toBe("CV364");
        expect([null, "CV361"]).toContain(acceso);
        expect(a).toMatchObject({ viva: true, con_clave: true, quitada_como: null });
        expect(vivas?.n).toBe(1);
      }
    }
    // Las dos salidas ocurrieron: si no, la carrera no se armó.
    expect(seQuito).toBeGreaterThan(0);
    expect(seQuito).toBeLessThan(VUELTAS);
  }, 180_000);

  it("RF-NEG-15: el mismo «No fui yo» desde dos pestañas a la vez la quita una vez y las dos terminan bien", async () => {
    const d = await duena();
    const id = crypto.randomUUID();
    await comoDueno(
      `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
         values ($1, $2, 'cifrado', 'activo', 1, now(), now() + interval '48 hours', now() + interval '9 days')`,
      [id, d.id],
    );
    expect(await Promise.all([1, 2].map(() => codigoDe(noFuiYo(d.id, id))))).toEqual([null, null]);
    expect(await appsDe(d.id)).toMatchObject([{ viva: false, quitada_como: "no_fui_yo" }]);
  });
});

describe("RF-NEG-15: dar un acceso mientras la app se quita", () => {
  async function conAppQueVale(): Promise<Duena> {
    const d = await duena();
    await conCodigoDado(d);
    await conLaAppQueYaVale(comoDueno, d.id);
    return d;
  }

  it("RF-NEG-15: cien vueltas de invitar mientras se quita: la invitación que alcanzó a salir ya no da acceso", async () => {
    for (let i = 0; i < VUELTAS; i++) {
      const d = await conAppQueVale();
      const p = await cuenta();
      let token = "";
      const [acceso, quitada] = await Promise.all([
        unPoco(6).then(() =>
          codigoDe(
            invitar(d, p.correo).then((t) => {
              token = t;
            }),
          ),
        ),
        unPoco(6).then(() => codigoDe(quitar(d.id))),
      ]);
      expect(quitada).toBeNull();
      expect([null, "CV360"]).toContain(acceso);
      if (acceso === null) expect(await codigoDe(aceptar(p.id, d, token))).toBe("CV085");
      expect(await integrantes(d)).toBe(1);
    }
  }, 180_000);

  it("RF-NEG-15: cien vueltas de aceptar mientras se quita: entra entera o no entra", async () => {
    for (let i = 0; i < VUELTAS; i++) {
      const d = await conAppQueVale();
      const p = await cuenta();
      const token = await invitar(d, p.correo);
      const [acepto, quitada] = await Promise.all([
        unPoco(6).then(() => codigoDe(aceptar(p.id, d, token))),
        unPoco(6).then(() => codigoDe(quitar(d.id))),
      ]);
      expect(quitada).toBeNull();
      expect([null, "CV085"]).toContain(acepto);
      expect(await integrantes(d)).toBe(acepto === null ? 2 : 1);
    }
  }, 180_000);

  it("RF-NEG-15: quien invita mientras la app se está quitando espera, y después no invita", async () => {
    const d = await conAppQueVale();
    const quitando = transaccionDetenida(b.dueno, (t) => quitarEn(t, d.id));
    let invitando: Promise<unknown> = Promise.resolve();
    try {
      await quitando.llego;
      invitando = invitar(d, "gente@example.com");
      await quedaEsperando(invitando);
    } finally {
      quitando.seguir();
    }
    await quitando.p;
    expect(await codigoDe(invitando)).toBe("CV360");
  });

  it("RF-NEG-15: quien acepta mientras la app de quien invitó se está quitando espera, y después no entra", async () => {
    const d = await conAppQueVale();
    const p = await cuenta();
    const token = await invitar(d, p.correo);
    const quitando = transaccionDetenida(b.dueno, (t) => quitarEn(t, d.id));
    let aceptando: Promise<unknown> = Promise.resolve();
    try {
      await quitando.llego;
      aceptando = aceptar(p.id, d, token);
      await quedaEsperando(aceptando);
    } finally {
      quitando.seguir();
    }
    await quitando.p;
    expect(await codigoDe(aceptando)).toBe("CV085");
    expect(await integrantes(d)).toBe(1);
  });

  it("RF-NEG-15: quitar la app espera a la invitación que ya se está mandando, y esa invitación ya no da acceso", async () => {
    const d = await conAppQueVale();
    const p = await cuenta();
    let token = "";
    const invitando = transaccionDetenida(app, async (t) => {
      token = await invitarEn(t, d, p.correo);
    });
    let quitando: Promise<unknown> = Promise.resolve();
    try {
      await invitando.llego;
      quitando = quitar(d.id);
      await quedaEsperando(quitando, "supabase_admin");
    } finally {
      invitando.seguir();
    }
    await invitando.p;
    await quitando;
    expect(await codigoDe(aceptar(p.id, d, token))).toBe("CV085");
  });
});
