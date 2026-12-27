// Lo que corrigió la revisión adversaria de la app de códigos (RF-NEG-15): cada
// prueba falló con el código de b8040ab7.
// Cada prueba detiene a una conexión en un punto exacto (con un candado de fila o
// una transacción sin confirmar) y mete la otra ahí: no dependen de la suerte.
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba, resumen } from "../apoyo.ts";
import { transaccionDetenida } from "./pausa.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;

let b: BaseDeSupabase;
let una: postgres.Sql;
let otra: postgres.Sql;
let auth: postgres.Sql;
let traba: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  una = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  otra = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  auth = await conectar(`postgres://prueba_autenticacion:prueba@${b.base}`);
  traba = await conectar(`postgres://supabase_admin:postgres@${b.base}`);
}, 300_000);
afterAll(async () => {
  await una?.end();
  await otra?.end();
  await auth?.end();
  await traba?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

type Tx = postgres.TransactionSql;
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

/** Espera hasta que haya tantas conexiones esperando un candado. */
async function esperando(cuantas: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock'`;
    if ((f?.n ?? 0) >= cuantas) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`Nunca hubo ${cuantas} esperando`);
}

async function cuenta(): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno`insert into control.alta_permitida (id, correo, vigente_desde)
    values (gen_random_uuid(), ${correo}, now() - interval '1 minute')`;
  await b.dueno`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
    values (${id}, 'Persona de prueba', ${correo}, true)`;
  return id;
}

/** Una sesión con un id que crece con el tiempo (UUIDv7), como los de la entrada. */
let orden = 0;
async function entrar(c: string): Promise<string> {
  const id = `01990000-0000-7000-8000-${(++orden).toString(16).padStart(12, "0")}`;
  await auth`insert into control.sesion (id, cuenta_id, token_resumido, vence_en, sistema_codigo)
    values (${id}, ${c}, ${resumen(id)}, now() + interval '7 days', 'talento')`;
  return id;
}

/** Una app confirmada. Con `vale` en horas; intentos ya fallidos. */
async function app(c: string, vale: number, intentos = 0): Promise<string> {
  const id = crypto.randomUUID();
  await b.dueno`insert into control.segundo_paso
      (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta, intentos_fallidos)
    values (${id}, ${c}, 'cifrado', 'activo', 1, now() - interval '3 days',
            now() + ${vale} * interval '1 hour', now() + interval '9 days', ${intentos})`;
  return id;
}

const tope = async () => {
  const [f] = await b.dueno<{ n: number }[]>`
    select identidad.regla_de('identidad.intentos_del_segundo_paso') as n`;
  return Number(f?.n);
};
const bloqueada = async (id: string) => {
  const [f] = await b.dueno<{ b: boolean }[]>`
    select coalesce(bloqueado_hasta > now(), false) as b from control.segundo_paso where id = ${id}`;
  return f?.b;
};
const equivocado = (t: Tx, s: string) =>
  t<{ b: boolean }[]>`select identidad.mi_codigo_equivocado(${s}) as b`;

describe("RF-NEG-15: el código que bloquea la app y uno correcto, a la vez", () => {
  it("RF-NEG-15: dar un código correcto no borra el bloqueo que otra sesión acaba de poner", async () => {
    const c = await cuenta();
    const [ajena, propia] = [await entrar(c), await entrar(c)];
    const id = await app(c, -1, (await tope()) - 1);
    // La sesión ajena manda el código equivocado del tope y todavía no confirma.
    const mala = transaccionDetenida(una, async (t) => {
      await t`select portero.abrir_persona(${LLAVE}, ${c})`;
      expect((await equivocado(t, ajena))[0]?.b).toBe(true);
    });
    await mala.llego;
    // La otra da uno correcto: miró que no estaba bloqueada y espera la fila.
    const buena = comoTermino(
      enPersona(otra, c, (t) => t`select identidad.dar_mi_segundo_paso(${propia}, 100)`),
    );
    await esperando(1);
    mala.seguir();
    await mala.p;
    const como = await buena;
    expect({ como, bloqueada: await bloqueada(id) }).toEqual({
      como: expect.stringMatching(/^CV05[36]$/),
      bloqueada: true,
    });
  }, 30_000);

  it("RF-NEG-15: comprobar la app no pasa si otra sesión la acaba de bloquear", async () => {
    const c = await cuenta();
    const ajena = await entrar(c);
    const id = await app(c, 40, (await tope()) - 1);
    const mala = transaccionDetenida(una, async (t) => {
      await t`select portero.abrir_persona(${LLAVE}, ${c})`;
      await equivocado(t, ajena);
    });
    await mala.llego;
    const buena = comoTermino(
      enPersona(otra, c, (t) => t`select identidad.comprobar_mi_app(${id}, 100)`),
    );
    await esperando(1);
    mala.seguir();
    await mala.p;
    expect(await buena).toMatch(/^CV05[36]$/);
  }, 30_000);

  it("RF-NEG-15: al llegar al tope se cierra la sesión que lo pasó, y ninguna otra", async () => {
    const c = await cuenta();
    const [ajena, propia] = [await entrar(c), await entrar(c)];
    await app(c, -1, (await tope()) - 1);
    const mala = transaccionDetenida(una, async (t) => {
      await t`select portero.abrir_persona(${LLAVE}, ${c})`;
      await equivocado(t, ajena);
    });
    await mala.llego;
    // La dueña se equivoca una sola vez, a la vez.
    const suya = enPersona(otra, c, (t) => equivocado(t, propia));
    await esperando(1);
    mala.seguir();
    await mala.p;
    await suya;
    const abiertas = await b.dueno<{ id: string }[]>`
      select id from control.sesion where cuenta_id = ${c} and estado = 'activo'`;
    expect(abiertas.map((s) => s.id)).toEqual([propia]);
  }, 30_000);
});

describe("RF-NEG-15: las sesiones de una cuenta se traban siempre en el mismo orden", () => {
  /**
   * La de antes se renovó en otra pestaña después de nacer la nueva: su fila y su
   * vencimiento quedaron detrás, y quien las cambia todas empieza por la nueva.
   */
  async function dosSesiones(c: string) {
    const antes = await entrar(c);
    const nueva = await entrar(c);
    await auth`update control.sesion set vence_en = now() + interval '7 days' where id = ${antes}`;
    return { antes, nueva };
  }

  it("RF-NEG-15: «No fui yo» y probar quién es, a la vez, no se traban (40P01)", async () => {
    const c = await cuenta();
    const id = await app(c, 40);
    const { antes, nueva } = await dosSesiones(c);
    const fila = transaccionDetenida(
      traba,
      (t) => t`select 1 from control.sesion where id = ${nueva} for update`,
    );
    await fila.llego;
    const quitar = comoTermino(
      enPersona(una, c, (t) => t`select identidad.no_fui_yo(${id}, 'no_fui_yo')`),
    );
    await esperando(1);
    const probar = comoTermino(
      auth.begin((t) => t`select identidad.anotar_prueba(${nueva}, ${antes}, 'preparar_app')`),
    );
    await esperando(2);
    fila.seguir();
    await fila.p;
    expect(await Promise.all([quitar, probar])).not.toContain("40P01");
  }, 30_000);

  it("RF-NEG-15 y RF-TAL-16: olvidar la cuenta y probar quién es, a la vez, no se traban (40P01)", async () => {
    const c = await cuenta();
    const { antes, nueva } = await dosSesiones(c);
    await b.dueno`update control.sesion set agente = 'navegador' where id = ${nueva}`;
    await b.dueno`update control.sesion set agente = 'navegador' where id = ${antes}`;
    const fila = transaccionDetenida(
      traba,
      (t) => t`select 1 from control.sesion where id = ${nueva} for update`,
    );
    await fila.llego;
    const olvidar = comoTermino(b.dueno.begin((t) => t`select identidad.olvidar_cuenta(${c})`));
    await esperando(1);
    const probar = comoTermino(
      auth.begin((t) => t`select identidad.anotar_prueba(${nueva}, ${antes}, 'preparar_app')`),
    );
    await esperando(2);
    fila.seguir();
    await fila.p;
    expect(await Promise.all([olvidar, probar])).not.toContain("40P01");
  }, 30_000);
});

describe("RF-NEG-15: un código revisado con la clave de una app y anotado en otra", () => {
  it("RF-NEG-15: «Comprobar que es la mía» no aprueba una app que no es la que se revisó", async () => {
    const c = await cuenta();
    const vieja = await app(c, 40);
    const comprobar = transaccionDetenida(
      una,
      async (t) => {
        await t`select portero.abrir_persona(${LLAVE}, ${c})`;
        await t`select * from identidad.mi_segundo_paso()`;
      },
      (t) => t`select identidad.comprobar_mi_app(${vieja}, 100)`,
    );
    await comprobar.llego;
    // En medio se quita esa app y queda confirmada otra, por las puertas de la base.
    await enPersona(otra, c, (t) => t`select identidad.no_fui_yo(${vieja}, 'cambio_de_celular')`);
    const [antes, nueva] = [await entrar(c), await entrar(c)];
    await auth`select identidad.anotar_prueba(${nueva}, ${antes}, 'preparar_app')`;
    await enPersona(otra, c, (t) => t`select identidad.preparar_mi_app(${nueva}, 'clave-otra')`);
    await enPersona(otra, c, (t) => t`select identidad.dar_mi_segundo_paso(${nueva}, 50)`);
    comprobar.seguir();
    expect(await comoTermino(comprobar.p)).toBe("CV365");
  }, 30_000);
});
