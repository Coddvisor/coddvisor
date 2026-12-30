// R44 (RF-TAL-52): estados del equipo que no deberían existir, en la imagen de Supabase.
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ejecutorDe } from "../../src/conexion-de-talento.ts";
import { prepararCuentas } from "../../src/preparar-talento.ts";
import { entornoDePrueba, resumen } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const entorno = entornoDePrueba();
let b: BaseDeSupabase;
let una: postgres.Sql;
let otra: postgres.Sql;
let flujo: postgres.Sql;
interface Equipo {
  cuenta: string;
  sesion: string;
  lugar: string;
}
type Tx = postgres.TransactionSql;
let paso = 1000;

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  una = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  otra = await conectar(`postgres://prueba_servidor:prueba@${b.base}`);
  flujo = await conectar(`postgres://postgres:postgres@${b.base}`);
  await b.dueno`insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
    values ('administrador', 'sumar_al_equipo', now() - interval '1 hour')`;
}, 300_000);
afterAll(async () => {
  for (const s of [una, otra, flujo, b?.dueno]) await s?.end();
  await b?.contenedor.stop();
});

/** Quien administra. Con anterior, su lugar viene del panel: sigue a uno del piso ya cerrado. */
async function administra(delPanel = false): Promise<Equipo> {
  const cuenta = crypto.randomUUID();
  const sesion = crypto.randomUUID();
  const piso = crypto.randomUUID();
  let lugar = piso;
  await b.dueno.begin(async (t) => {
    await t`insert into control.alta_permitida (id, correo, vigente_desde) values (gen_random_uuid(), ${`${cuenta}@example.com`}, now() - interval '1 minute')`;
    await t`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (${cuenta}, 'Persona', ${`${cuenta}@example.com`}, true)`;
    await t`insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con) values (${sesion}, ${cuenta}, ${resumen(sesion)}, now() + interval '7 days', 'google')`;
    await t`insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, ultimo_paso, confirmada_en, vale_desde, aviso_hasta)
      values (gen_random_uuid(), ${cuenta}, 'cifrado', 'activo', 1, now() - interval '30 days', now() - interval '28 days', now() - interval '21 days')`;
    await t`insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), ${cuenta}, ${sesion}, now() + interval '1 hour')`;
    await t`insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, vigente_hasta, sistema, origen)
      values (${piso}, ${cuenta}, 'administrador', now() - interval '2 hours', ${delPanel ? new Date(Date.now() - 3_600_000) : null}, 'talento', 'piso')`;
    if (delPanel) {
      lugar = crypto.randomUUID();
      await t`insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen, viene_de_id)
        values (${lugar}, ${cuenta}, 'administrador', now() - interval '30 minutes', 'talento', 'panel', ${piso})`;
    }
  });
  return { cuenta, sesion, lugar };
}
const comoTermino = (p: Promise<unknown>) =>
  p.then(
    () => "hecho",
    (x: { code?: string }) => x.code ?? String(x),
  );
const abrir = (t: Tx, q: Equipo) =>
  t`select portero.abrir_equipo(${entorno.PORTERO_LLAVE}, ${q.cuenta}, ${q.sesion})`;
const invitar = (t: Tx, correo: string) =>
  t<
    { id: string }[]
  >`select id from identidad.invitar_al_equipo(gen_random_uuid(), ${++paso}, ${correo}, 'Lucía', 'revisor')`;
/** Las dos en repeatable read, y ninguna escribe hasta que las dos empezaron. */
function lasDos(
  a: (t: Tx) => Promise<unknown>,
  x: Equipo,
  z: (t: Tx) => Promise<unknown>,
  y: Equipo,
) {
  let faltan = 2;
  let seguir = () => {};
  const listas = new Promise<void>((r) => {
    seguir = r;
  });
  const correr = (sql: postgres.Sql, q: Equipo, fn: (t: Tx) => Promise<unknown>) =>
    comoTermino(
      sql.begin("isolation level repeatable read", async (t) => {
        await abrir(t, q);
        if (--faltan === 0) seguir();
        await listas;
        await fn(t);
      }),
    );
  return Promise.all([correr(una, x, a), correr(otra, y, z)]);
}

describe("R44: fuera de read committed los candados no protegen, y las puertas se niegan (CV055)", () => {
  it("RF-TAL-52: dos que se quitan una a la otra: ninguna sale", async () => {
    const [x, y] = [await administra(true), await administra(true)];
    const como = await lasDos(
      (t) => t`select identidad.quitar_del_equipo(gen_random_uuid(), ${y.lugar})`,
      x,
      (t) => t`select identidad.quitar_del_equipo(gen_random_uuid(), ${x.lugar})`,
      y,
    );
    expect(como).toEqual(["CV055", "CV055"]);
    const [f] =
      await b.dueno`select count(*)::int as n from control.equipo_coddvisor where id in (${x.lugar}, ${y.lugar}) and vigente_hasta is null`;
    expect(f?.n).toBe(2);
  });
  it("RF-TAL-52: dos invitan a la vez: no se cuenta mal el tope del día", async () => {
    const nueva = (t: Tx) => invitar(t, `${crypto.randomUUID()}@example.com`);
    expect(await lasDos(nueva, await administra(), nueva, await administra())).toEqual([
      "CV055",
      "CV055",
    ]);
  });
});

describe("R44: el alta de una invitación al equipo es prestada", () => {
  it("RF-TAL-01: a quien el flujo revisado dejó entrar no se lo quita cancelar una invitación al equipo", async () => {
    const x = await administra();
    const correo = `${crypto.randomUUID()}@example.com`;
    const [i] = (await una.begin(async (t) => {
      await abrir(t, x);
      return invitar(t, correo);
    })) as { id: string }[];
    const r = await prepararCuentas(ejecutorDe(flujo), { invitadas: [correo] }, () => {});
    expect(r).toMatchObject({ nuevas: 1, yaEstaban: 0 });
    await una.begin(async (t) => {
      await abrir(t, x);
      await t`select identidad.cancelar_invitacion_al_equipo(gen_random_uuid(), ${i?.id as string}, 1)`;
    });
    const [f] = await b.dueno`select identidad.puede_nacer(${correo}) as si`;
    expect(f?.si).toBe(true);
  });
  it("RF-TAL-52: un nombre en blanco se rechaza con 22023", async () => {
    const x = await administra();
    const como: Record<string, string> = {};
    for (const [k, nombre] of Object.entries({
      "U+2003": "\u2003",
      "U+00A0": "\u00a0",
      "U+200B": "\u200b",
      "U+2028": "a\u2028b",
    }))
      como[k] = await comoTermino(
        una.begin(async (t) => {
          await abrir(t, x);
          await t`select identidad.invitar_al_equipo(gen_random_uuid(), ${++paso}, ${`${crypto.randomUUID()}@example.com`}, ${nombre}, 'revisor')`;
        }),
      );
    expect(como).toEqual({
      "U+2003": "22023",
      "U+00A0": "22023",
      "U+200B": "22023",
      "U+2028": "22023",
    });
  });
  it("RF-TAL-52: un correo con una mayúscula con tilde tampoco es válido, y no lo rechaza la tabla con la fila en el error", async () => {
    const x = await administra();
    const como = await comoTermino(
      una.begin(async (t) => {
        await abrir(t, x);
        await invitar(t, `ÉLODIE-${crypto.randomUUID()}@example.com`);
      }),
    );
    expect(como).toBe("22023");
  });
});
