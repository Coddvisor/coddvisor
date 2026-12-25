// La app de códigos, dos cosas a la vez (RF-NEG-15; «Estrenar el segundo paso»,
// T14), en la imagen de Supabase y por las puertas de la base, como las llama el
// servidor. Vale una, entera, y la otra lee lo que quedó: nunca dos apps vivas,
// nunca un acceso dado con una app que se quitó, y ninguna traba.
//
// Las dos órdenes salen a la vez por dos conexiones, cien vueltas por pareja. En
// las primeras vueltas la fecha se pone lejos, para que cada desenlace ocurra
// seguro; en las demás, a pocos milisegundos, donde está la carrera.
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba, resumen } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const VUELTAS = 100;
const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;

let b: BaseDeSupabase;
let una: postgres.Sql;
let otra: postgres.Sql;
let auth: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  una = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  otra = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  auth = await conectar(`postgres://prueba_autenticacion:prueba@${b.base}`);
}, 300_000);
afterAll(async () => {
  await una?.end();
  await otra?.end();
  await auth?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

type Tx = postgres.TransactionSql;

/** El código de error de la base, o «hecho» si pasó. Una traba (40P01) sale como cualquier otro. */
const comoTermino = (p: Promise<unknown>): Promise<string> =>
  p.then(
    () => "hecho",
    (e: unknown) => (e as { code?: string }).code ?? String(e),
  );

const enPersona = <T>(sql: postgres.Sql, cuenta: string, fn: (t: Tx) => Promise<T>) =>
  sql.begin(async (t) => {
    await t`select portero.abrir_persona(${LLAVE}, ${cuenta})`;
    return fn(t);
  });
const enNegocio = <T>(sql: postgres.Sql, d: Duena, fn: (t: Tx) => Promise<T>) =>
  sql.begin(async (t) => {
    await t`select portero.abrir_negocio(${LLAVE}, ${d.cuenta}, ${d.negocio})`;
    return fn(t);
  });

async function cuenta(): Promise<{ id: string; correo: string }> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno`insert into control.alta_permitida (id, correo, vigente_desde)
    values (gen_random_uuid(), ${correo}, now() - interval '1 minute')`;
  await b.dueno`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
    values (${id}, 'Persona de prueba', ${correo}, true)`;
  return { id, correo };
}

/** Una sesión de Talento, como la crea la entrada. */
async function entrar(c: string): Promise<string> {
  const id = crypto.randomUUID();
  await auth`insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo)
    values (${id}, ${c}, ${resumen(id)}, now() + interval '7 days', 'talento')`;
  return id;
}

interface Duena {
  readonly cuenta: string;
  readonly negocio: string;
}
/** Una dueña con su negocio, en un plan donde entra más gente. */
async function duenaNueva(): Promise<Duena> {
  const { id } = await cuenta();
  const negocio = crypto.randomUUID();
  const membresia = crypto.randomUUID();
  await b.dueno.begin(async (t) => {
    await t`insert into nucleo.tenant (id, nombre) values (${negocio}, 'Negocio de prueba')`;
    await t`insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion)
      values (${negocio}, ${membresia}, ${id}, true, 'activa')`;
    await t`insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
      values (${negocio}, gen_random_uuid(), ${membresia}, 'dueno')`;
    await t`insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde)
      values (${negocio}, gen_random_uuid(), 'varias_sedes', now() - interval '1 minute')`;
  });
  return { cuenta: id, negocio };
}

/** Una app confirmada hace dos días, que vale desde dentro de esos milisegundos (o desde hace, si son menos que cero). */
async function appQueValeEn(c: string, ms: number): Promise<string> {
  const id = crypto.randomUUID();
  await b.dueno`insert into control.segundo_paso
      (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
    values (${id}, ${c}, 'cifrado', 'activo', 1, now() - interval '2 days',
            clock_timestamp() + ${ms} * interval '1 millisecond', now() + interval '7 days')`;
  return id;
}

/** La sesión de la dueña, con su código ya dado. */
async function conCodigo(c: string): Promise<string> {
  const sesion = await entrar(c);
  await b.dueno`insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en)
    values (gen_random_uuid(), ${c}, ${sesion}, now() + interval '1 hour')`;
  return sesion;
}

const invitar = (sql: postgres.Sql, d: Duena, sesion: string, correo: string) =>
  enNegocio(sql, d, async (t) => {
    const [f] = await t<{ id: string; token: string }[]>`
      select id, token from identidad.invitar(${crypto.randomUUID()}, ${sesion}, ${correo}, 'contador', null)`;
    return f as { id: string; token: string };
  });

/** Quitar una app que ya vale: hoy solo por dentro de la base, con su candado entero, como lo hará cada puerta que la quite. */
const quitar = (c: string, app: string) =>
  b.dueno.begin(async (t) => {
    await t`select pg_advisory_xact_lock(hashtextextended(${`segundo_paso|${c}`}, 0))`;
    await t`select identidad.quitar_la_app(${app}, 'administrador')`;
  });

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** De qué lado cae la vuelta: las dos primeras, seguras; las demás, repartidas en ±6 ms. */
const desfase = (i: number, lejos: number) => (i === 0 ? lejos : i === 1 ? -lejos : (i % 13) - 6);
/** Las dos a la vez, con la que toque un poco antes. */
const aLaVez = <A, B>(ms: number, a: () => Promise<A>, z: () => Promise<B>): Promise<[A, B]> =>
  Promise.all([ms > 0 ? espera(ms).then(a) : a(), ms < 0 ? espera(-ms).then(z) : z()]);

describe("RF-NEG-15: dos apps a la vez", () => {
  it(`RF-NEG-15: cien vueltas de dos pestañas que preparan su app y dan su código: queda una sola, la que lo dio`, async () => {
    for (let i = 0; i < VUELTAS; i++) {
      const { id: c } = await cuenta();
      const pruebas = await Promise.all(
        [0, 1].map(async () => {
          const [antes, nueva] = [await entrar(c), await entrar(c)];
          await auth`select identidad.anotar_prueba(${nueva}, ${antes}, 'preparar_app')`;
          return nueva;
        }),
      );
      const [s1, s2] = pruebas as [string, string];
      const preparar = (sql: postgres.Sql, s: string) => () =>
        comoTermino(
          enPersona(sql, c, (t) => t`select identidad.preparar_mi_app(${s}, ${`cifrado-${s}`})`),
        );
      const dar = (sql: postgres.Sql, s: string) => () =>
        comoTermino(enPersona(sql, c, (t) => t`select identidad.dar_mi_segundo_paso(${s}, 100)`));
      const ms = desfase(i, 20);
      expect(await aLaVez(ms, preparar(una, s1), preparar(otra, s2)), `vuelta ${i}`).toEqual([
        "hecho",
        "hecho",
      ]);
      const [r1, r2] = await aLaVez(-ms, dar(una, s1), dar(otra, s2));
      // Solo confirma quien preparó la que quedó. La otra lee que la suya ya no está
      // (CV363) o, si llegó después, que ese código ya se usó (CV053).
      const [perdio, gano] = [r1, r2].sort();
      expect(gano, `vuelta ${i}`).toBe("hecho");
      expect(["CV053", "CV363"], `vuelta ${i}`).toContain(perdio);
      const apps = await b.dueno<{ secreto: string | null; como: string | null; dio: boolean }[]>`
        select secreto_cifrado as secreto, quitada_como as como, confirmada_en is not null as dio
          from control.segundo_paso where cuenta_id = ${c} order by quitada_en nulls last`;
      expect([...apps], `vuelta ${i}`).toEqual([
        { secreto: null, como: "sin_primer_codigo", dio: false },
        { secreto: `cifrado-${r1 === "hecho" ? s1 : s2}`, como: null, dio: true },
      ]);
    }
  }, 120_000);
});

describe("RF-NEG-15: «No fui yo» justo al terminar la espera", () => {
  it("RF-NEG-15: cien vueltas de invitar y «No fui yo» a la vez: nunca pasan los dos, y lo que se invitó vale", async () => {
    const vistos = new Set<string>();
    const d = await duenaNueva();
    for (let i = 0; i < VUELTAS; i++) {
      const sesion = await conCodigo(d.cuenta);
      const app = await appQueValeEn(d.cuenta, i === 0 ? 5000 : i === 1 ? -1 : (i % 13) + 1);
      const { correo } = await cuenta();
      const [invito, quito] = await aLaVez(
        i < 2 ? 0 : (i % 7) - 3,
        () => comoTermino(invitar(una, d, sesion, correo)),
        () =>
          comoTermino(
            enPersona(otra, d.cuenta, (t) => t`select identidad.no_fui_yo(${app}, 'no_fui_yo')`),
          ),
      );
      vistos.add(quito);
      expect(["hecho", "CV088", "CV361"], `vuelta ${i}: invitar`).toContain(invito);
      expect(["hecho", "CV364"], `vuelta ${i}: no fui yo`).toContain(quito);
      if (invito === "hecho") expect(quito, `vuelta ${i}: pasaron los dos`).toBe("CV364");
      const [f] = await b.dueno<{ vivas: number; invitaciones: number; sin_valer: number }[]>`
        select (select count(*)::int from control.segundo_paso where cuenta_id = ${d.cuenta} and estado = 'activo') as vivas,
               (select count(*)::int from identidad.invitacion where correo = ${correo}) as invitaciones,
               (select count(*)::int from identidad.invitacion i, control.segundo_paso s
                 where i.correo = ${correo} and s.id = ${app} and i.creado_en < s.vale_desde) as sin_valer`;
      expect({ ...f }, `vuelta ${i}`).toEqual({
        vivas: quito === "hecho" ? 0 : 1,
        invitaciones: invito === "hecho" ? 1 : 0,
        sin_valer: 0,
      });
      if (quito !== "hecho") await quitar(d.cuenta, app);
      await b.dueno`update identidad.invitacion set situacion = 'cancelada', correo = null
        where correo = ${correo} and situacion = 'pendiente'`;
    }
    expect([...vistos].sort()).toEqual(["CV364", "hecho"]);
  }, 120_000);
});

describe("RF-NEG-15: dar un acceso mientras se quita la app", () => {
  it("RF-NEG-15: cien vueltas de invitar mientras se quita: lo que se invitó antes ya no se acepta, y después no se invita", async () => {
    const vistos = new Set<string>();
    const d = await duenaNueva();
    for (let i = 0; i < VUELTAS; i++) {
      const sesion = await conCodigo(d.cuenta);
      const app = await appQueValeEn(d.cuenta, -1000);
      const c = await cuenta();
      let token = "";
      const [invito] = await aLaVez(
        desfase(i, 200),
        () =>
          comoTermino(
            invitar(una, d, sesion, c.correo).then((f) => {
              token = f.token;
            }),
          ),
        () => quitar(d.cuenta, app),
      );
      vistos.add(invito);
      // Al quitarla se cierra también la sesión que dio un código con ella.
      expect(["hecho", "CV088"], `vuelta ${i}`).toContain(invito);
      if (invito === "hecho") {
        const acepto = await comoTermino(
          enPersona(
            otra,
            c.id,
            (t) => t`select identidad.aceptar_invitacion(${d.negocio}, ${resumen(token)})`,
          ),
        );
        expect(acepto, `vuelta ${i}`).toBe("CV085");
      }
      await b.dueno`update identidad.invitacion set situacion = 'cancelada', correo = null
        where correo = ${c.correo} and situacion = 'pendiente'`;
    }
    expect([...vistos].sort()).toEqual(["CV088", "hecho"]);
  }, 120_000);

  it("RF-NEG-15 y RF-NEG-05: cien vueltas de aceptar mientras se quita: o entra antes de que se quite, o no entra", async () => {
    const vistos = new Set<string>();
    for (let i = 0; i < VUELTAS; i++) {
      const d = await duenaNueva();
      const sesion = await conCodigo(d.cuenta);
      const app = await appQueValeEn(d.cuenta, -1000);
      const c = await cuenta();
      const { token } = await invitar(una, d, sesion, c.correo);
      const [acepto] = await aLaVez(
        desfase(i, 200),
        () =>
          comoTermino(
            enPersona(
              una,
              c.id,
              (t) => t`select identidad.aceptar_invitacion(${d.negocio}, ${resumen(token)})`,
            ),
          ),
        () => quitar(d.cuenta, app),
      );
      vistos.add(acepto);
      expect(["hecho", "CV085"], `vuelta ${i}`).toContain(acepto);
      const [f] = await b.dueno<{ dentro: number; tarde: number }[]>`
        select count(*)::int as dentro,
               count(*) filter (where m.creado_en > (select quitada_en from control.segundo_paso where id = ${app}))::int as tarde
          from identidad.membresia m where m.tenant_id = ${d.negocio} and m.cuenta_id = ${c.id}`;
      expect({ ...f }, `vuelta ${i}`).toEqual({ dentro: acepto === "hecho" ? 1 : 0, tarde: 0 });
    }
    expect([...vistos].sort()).toEqual(["CV085", "hecho"]);
  }, 120_000);
});
