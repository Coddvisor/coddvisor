// RF-TAL-61 (R54, S1, decisión 3), revisión adversaria: contar las vistas de un aviso, sobre la imagen de Supabase.
// Que una vista se pierda bajo carga es aceptado; que otra operación espere o falle por el contador, no.
import { crearFrenoPorIp } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import { ORIGEN } from "../apoyo.ts";
import {
  avisoVisible,
  cerrarAviso,
  type Negocio,
  negocio,
  olvidarLocales,
  personaConPerfil,
  postulada,
  postular,
  reportado,
  resolverRetiro,
} from "../postulaciones-apoyo.ts";
import { transaccionDetenida } from "./pausa.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

const CELULAR =
  "Mozilla/5.0 (Linux; Android 14; SM-A155M) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let sql: postgres.Sql;
const copias: { conexion: Conexion; app: ReturnType<typeof crearApp> }[] = [];

/** Una copia del servidor con las conexiones de fábrica (2), como en el motor. */
async function copia() {
  const url = `postgres://prueba_servidor:prueba@${t.b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${t.b.base}`;
  const conexion = await conexionPostgres(url, urlAutenticacion, {
    conexiones: t.entorno.BASE_DE_DATOS_CONEXIONES,
  });
  const app = crearApp({
    entorno: {
      ...t.entorno,
      TALENTO_PAIS: "PE",
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
    frenoDeVistas: crearFrenoPorIp(100_000),
    frenoDeVisitas: crearFrenoPorIp(100_000),
  });
  const c = { conexion, app };
  copias.push(c);
  return c;
}

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  sql = await conectar(`postgres://prueba_servidor:prueba@${t.b.base}`);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  for (const c of copias) await c.conexion.cerrar();
  await sql?.end();
  await t?.cerrar();
  await google?.cerrar();
});

const mirar = (app: ReturnType<typeof crearApp>, aviso: string) =>
  Promise.resolve(
    app.request(new URL(`/api/talento/publico/avisos/${aviso}/vista`, ORIGEN).toString(), {
      method: "POST",
      headers: { origin: ORIGEN, "user-agent": CELULAR, "cf-connecting-ip": "198.51.100.7" },
    }),
  );
const visitar = (app: ReturnType<typeof crearApp>) =>
  Promise.resolve(
    app.request(new URL("/api/talento/visitas", ORIGEN).toString(), {
      method: "POST",
      headers: {
        origin: ORIGEN,
        "user-agent": CELULAR,
        "cf-connecting-ip": "198.51.100.7",
        "content-type": "application/json",
      },
      body: JSON.stringify({ pagina: "avisos" }),
    }),
  );
const ajeno = async (app: ReturnType<typeof crearApp>) => {
  const t0 = performance.now();
  const r = await app.request(new URL("/api/talento/publico/catalogos", ORIGEN).toString());
  return { status: r.status, ms: Math.round(performance.now() - t0) };
};
/** La vista en una transacción de la aplicación, por la puerta. */
const anotar = async (tx: postgres.TransactionSql, aviso: string) => {
  await tx`set local role coddvisor_app`;
  const [f] = await tx<{ conto: boolean }[]>`
    select empleo.anotar_vista_del_aviso(${aviso}, ${CELULAR}) as conto`;
  return f?.conto;
};
const fila = async (aviso: string) =>
  (
    await t.dueno<{ hoy: number; antes: number; fecha: string }>(
      "select vistas_del_dia as hoy, vistas_de_antes as antes, fecha_local::text as fecha from control.vistas_del_aviso where aviso_publicado_id = $1",
      [aviso],
    )
  )[0];

describe("RF-TAL-61: muchas vistas a la vez", () => {
  it("RF-TAL-61: lo que la puerta dijo que contó es lo que quedó, desde la primera", async () => {
    const aviso = await avisoVisible(t, await negocio(t));
    const muchas = await conectar(`postgres://prueba_servidor:prueba@${t.b.base}`);
    const errores: Record<string, number> = {};
    let contadas = 0;
    try {
      await Promise.all(
        Array.from({ length: 300 }, async () => {
          try {
            if (await muchas.begin((tx) => anotar(tx, aviso))) contadas += 1;
          } catch (e) {
            const c = (e as { code?: string }).code ?? "?";
            errores[c] = (errores[c] ?? 0) + 1;
          }
        }),
      );
    } finally {
      await muchas.end();
    }
    expect((await fila(aviso))?.hoy).toBe(contadas);
    expect(errores).toEqual({});
  });
});

describe("RF-TAL-61: el cambio de día", () => {
  it.each(["ayer", "hoy"])(
    "RF-TAL-61: dos vistas a la vez alrededor de la medianoche, primero la de %s: la segunda no espera, y después suma bien",
    async (primera) => {
      const aviso = await avisoVisible(t, await negocio(t));
      // El día de cada transacción lo elige la prueba; lo demás es la puerta de verdad.
      const [d] = await t.dueno<{ def: string }>(
        "select pg_get_functiondef('empleo.hoy_en_el_pais(text)'::regprocedure) as def",
      );
      await t.dueno(`create or replace function empleo.hoy_en_el_pais(p_pais_codigo text) returns date
        language sql stable set search_path = pg_catalog, pg_temp
        as $$ select pg_catalog.current_setting('prueba.dia')::date $$`);
      const dia = { ayer: "2027-01-01", hoy: "2027-01-02" } as Record<string, string>;
      const otra = primera === "ayer" ? "hoy" : "ayer";
      const vista = (tx: postgres.TransactionSql, cual: string) =>
        tx`select set_config('prueba.dia', ${dia[cual] ?? ""}, true)`.then(() => anotar(tx, aviso));
      try {
        for (let i = 0; i < 5; i++) await sql.begin((tx) => vista(tx, "ayer"));
        const a = transaccionDetenida(sql, (tx) => vista(tx, primera));
        await a.llego;
        // Con la primera sin confirmar, la segunda se pierde en el acto: no espera ni falla.
        expect(await sql.begin((tx) => vista(tx, otra))).toBe(false);
        a.seguir();
        await a.p;
        expect(await sql.begin((tx) => vista(tx, otra))).toBe(true);
        const f = await fila(aviso);
        expect((f?.hoy ?? 0) + (f?.antes ?? 0)).toBe(7);
        expect(f?.fecha).toBe("2027-01-02");
      } finally {
        await t.dueno(d?.def ?? "");
      }
    },
  );
});

describe("RF-TAL-61: ninguna puerta espera al contador", () => {
  const puertas: [string, (g: Negocio, aviso: string) => Promise<() => Promise<Response>>][] = [
    ["cerrar", async (g, a) => () => cerrarAviso(g, a)],
    [
      "publicar otra vez",
      async (g, a) => {
        expect((await cerrarAviso(g, a, { motivo: "corregir" })).status).toBe(200);
        return () =>
          g.n.pedir(`/api/talento/avisos/${a}/publicar`, {
            method: "POST",
            body: JSON.stringify({ opId: crypto.randomUUID(), desde: "cerrado" }),
          });
      },
    ],
    [
      "retirar",
      async (_g, a) => {
        const caso = await reportado(t, a);
        return () => resolverRetiro(t, caso);
      },
    ],
    [
      "olvidar los locales",
      async (g) => {
        // Pide haber olvidado antes lo de la persona.
        const r = await g.n.pedir("/api/talento/olvidarme", {
          method: "POST",
          body: JSON.stringify({ opId: crypto.randomUUID() }),
        });
        expect(r.status, await r.clone().text()).toBe(200);
        return () => olvidarLocales(g);
      },
    ],
    [
      "postular",
      async (_g, a) => {
        const p = await personaConPerfil(t);
        return () => postular(t, p, a);
      },
    ],
    [
      "olvidar a quien postuló",
      async (_g, a) => {
        const p = await personaConPerfil(t);
        await postulada(t, p, a);
        return () =>
          p.n.pedir("/api/talento/olvidarme", {
            method: "POST",
            body: JSON.stringify({ opId: crypto.randomUUID() }),
          });
      },
    ],
  ];
  it.each(puertas.flatMap(([n, f]) => [[n, "primera", f] as const, [n, "repetida", f] as const]))(
    "RF-TAL-61: %s con una vista %s sin confirmar no espera",
    async (nombre, cual, preparar) => {
      const g = await negocio(t);
      const aviso = await avisoVisible(t, g);
      if (cual === "repetida") await sql.begin((tx) => anotar(tx, aviso));
      // «publicar otra vez» necesita el aviso cerrado: la vista se toma con él visible y no se confirma.
      const puerta = nombre === "publicar otra vez" ? null : await preparar(g, aviso);
      const vista = transaccionDetenida(sql, async (tx) => {
        expect(await anotar(tx, aviso)).toBe(true);
      });
      await vista.llego;
      try {
        const hacer = puerta ?? (await preparar(g, aviso));
        const t0 = performance.now();
        const r = await hacer();
        const ms = Math.round(performance.now() - t0);
        expect(r.status, await r.clone().text()).toBeLessThan(300);
        // Con un candado de por medio sería un 503 a los 3 s: la vista no se suelta hasta después.
        expect(ms).toBeLessThan(3000);
      } finally {
        vista.seguir();
        await vista.p;
      }
    },
  );
});

describe("RF-TAL-61: las vistas y las conexiones de la copia", () => {
  it("RF-TAL-61: medida, un pedido ajeno detrás de 100 vistas y detrás de 100 visitas", async () => {
    const { app } = await copia();
    const aviso = await avisoVisible(t, await negocio(t));
    await mirar(app, aviso);
    const solo = await ajeno(app);
    const vistas = Promise.all(Array.from({ length: 100 }, () => mirar(app, aviso)));
    const trasVistas = await ajeno(app);
    await vistas;
    const visitas = Promise.all(Array.from({ length: 100 }, () => visitar(app)));
    const trasVisitas = await ajeno(app);
    await visitas;
    expect(trasVistas.status).toBe(200);
  });

  it("RF-TAL-61: medida, ocho copias mirando el mismo aviso", async () => {
    const ocho = await Promise.all(Array.from({ length: 8 }, () => copia()));
    const aviso = await avisoVisible(t, await negocio(t));
    const vistas = Promise.all(
      ocho.flatMap(({ app }) => Array.from({ length: 50 }, () => mirar(app, aviso))),
    );
    const ajenos = await Promise.all(ocho.map(({ app }) => ajeno(app)));
    const estados = (await vistas).map((r) => r.status);
    expect(new Set(estados)).toEqual(new Set([204]));
    expect(ajenos.every((a) => a.status === 200)).toBe(true);
  });

  it.each([
    ["10 vistas", 10],
    ["250 vistas", 250],
  ])(
    "RF-TAL-61: con la fila del aviso trabada, %s no frenan ni hacen fallar un pedido ajeno",
    async (_n, cuantas) => {
      const { app } = await copia();
      const aviso = await avisoVisible(t, await negocio(t));
      await mirar(app, aviso);
      await ajeno(app);
      // Otra copia sumó una vista y se quedó sin confirmar.
      const otra = transaccionDetenida(sql, (tx) => anotar(tx, aviso));
      await otra.llego;
      try {
        const vistas = Promise.all(Array.from({ length: cuantas }, () => mirar(app, aviso)));
        const r = await ajeno(app);
        await vistas;
        expect(r.status).toBe(200);
        expect(r.ms).toBeLessThan(500);
      } finally {
        otra.seguir();
        await otra.p;
      }
    },
  );
});
