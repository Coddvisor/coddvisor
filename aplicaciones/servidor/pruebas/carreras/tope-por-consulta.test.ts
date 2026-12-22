// RNF-DIS-03: la base es una dependencia y también se pone lenta (una tabla
// que creció sin su índice, una migración que la recorre, el proyecto
// compartido con poca máquina). Sin tope, una consulta lenta retiene una de
// las pocas conexiones de la copia (BASE_DE_DATOS_CONEXIONES) hasta que el
// motor corta la copia a los 150 s, y los pedidos que esperan detrás se
// rinden a los 10 s.
//
// Se degrada así: cada consulta del pedido tiene su tope
// (BASE_DE_DATOS_SEGUNDOS_POR_CONSULTA, 8 s por defecto). Si lo pasa, la base
// la corta (57014), deshace la transacción entera y suelta la conexión; la
// persona ve «inténtelo de nuevo» (503) y no se pierde ni queda a medias
// ningún dato: lo que el pedido ya había escrito se deshace, y repetirlo con
// el mismo op_id es seguro.
//
// Corre sobre la imagen de Supabase (PostgreSQL 17), la de la base real. La
// lentitud se provoca con pg_sleep dentro de la misma transacción del pedido.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc, rucDePrueba, sembrarPeru } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import {
  entornoDePrueba,
  IDENTIFICADORES_DE_PRUEBA,
  Navegador,
  negocioEnPeru,
  perfil,
  permitirAlta,
} from "../apoyo.ts";
import { PERFIL_COMPLETO } from "../postulaciones-apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

/** El tope de la prueba: corto, para que la prueba no espere los 8 s de verdad. */
const TOPE_S = 1;

/**
 * La espera por una conexión de la prueba con una sola conexión: más que un
 * tope, para que el segundo de la fila alcance la que suelta el primero; menos
 * que dos, para que el tercero, detrás de dos consultas cortadas, se rinda.
 */
const ESPERA_POR_UNA_CONEXION_S = TOPE_S * 1.8;

let b: BaseDeSupabase;
let conexion: Conexion;
let google: GoogleFalso;
let app: ReturnType<typeof crearApp>;
let url: string;
let urlAutenticacion: string;
/** Uno solo para la base y las apps: la llave del portero cambia en cada entornoDePrueba(). */
let entorno: ReturnType<typeof entornoDePrueba>;

/**
 * Si dice algo, después de la consulta cuyo SQL lo contiene, la transacción
 * duerme más que el tope: la consulta ya escribió y la base corta la que sigue.
 */
let lentaDespuesDe: string | null = null;

/** Se llama justo antes de que una transacción se ponga a dormir. */
let alDormir: (() => void) | null = null;

/** El código de cada transacción que falló, en el orden en que falló. */
const codigos: unknown[] = [];

/** La conexión, lenta cuando lentaDespuesDe lo pide; anota cada fallo en codigos. */
function conLentitud(c: Conexion): Conexion {
  return {
    ...c,
    enTransaccion: (fn) =>
      c
        .enTransaccion((tx) =>
          fn({
            async consultar<F>(sql: string, params?: readonly unknown[]) {
              const filas = await tx.consultar<F>(sql, params);
              if (lentaDespuesDe !== null && sql.includes(lentaDespuesDe)) {
                alDormir?.();
                await tx.consultar("select pg_catalog.pg_sleep($1)", [TOPE_S * 3]);
              }
              return filas;
            },
          }),
        )
        .catch((e: unknown) => {
          codigos.push((e as { code?: unknown }).code);
          throw e;
        }),
  };
}

/** La app de Talento sobre esta conexión, con la consulta falsa del RUC (publicar no sale a la SUNAT). */
const appSobre = (c: Conexion) =>
  crearApp({
    identificadores: IDENTIFICADORES_DE_PRUEBA,
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion: conLentitud(c),
    consultas: { PE: consultaFalsaDelRuc() },
  });

/** Una persona nueva con su sesión abierta en la app. */
async function personaEn(a: ReturnType<typeof crearApp>) {
  const p = perfil();
  await permitirAlta((q, v) => b.dueno.unsafe(q, v as never[]), p.email);
  const n = new Navegador(a);
  await n.entrar(google, p);
  return n;
}

/** Guarda el perfil completo con un op_id nuevo. */
const guardarPerfil = (n: Navegador) =>
  n.pedir("/api/talento/perfil", {
    method: "PUT",
    body: JSON.stringify({ opId: crypto.randomUUID(), version: null, ...PERFIL_COMPLETO }),
  });

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  entorno = entornoDePrueba();
  b = await baseDeSupabase(entorno);
  await sembrarPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  url = `postgres://prueba_servidor:prueba@${b.base}`;
  urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  conexion = await conexionPostgres(url, urlAutenticacion, { segundosPorConsulta: TOPE_S });
  app = appSobre(conexion);
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await conexion?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
});

describe("RNF-DIS-03: cada consulta del pedido tiene su tope de tiempo", () => {
  it("RNF-DIS-03: una consulta más lenta que el tope se corta con 57014 y la conexión sigue sirviendo", async () => {
    const inicio = performance.now();
    const error = await conexion
      .enTransaccion((tx) => tx.consultar("select pg_catalog.pg_sleep($1)", [TOPE_S * 5]))
      .then(
        () => null,
        (e: unknown) => e as { code?: unknown },
      );
    expect(error?.code).toBe("57014");
    // Se cortó al tope, no al final del sueño.
    expect(performance.now() - inicio).toBeLessThan(TOPE_S * 1000 * 3);
    // La conexión volvió al grupo y la transacción siguiente lleva el mismo tope.
    const [f] = await conexion.enTransaccion((tx) =>
      tx.consultar<{ tope: string }>(
        "select pg_catalog.current_setting('statement_timeout') as tope",
      ),
    );
    expect(f?.tope).toBe(`${TOPE_S}s`);
  });

  // Pendiente, sin prueba a propósito: el tope es por consulta, no por pedido
  // (lo anota conexion.ts). Una prueba de que varias consultas bajo el tope
  // que suman más que él pasan exigiría ese defecto, y frenaría el arreglo
  // (transaction_timeout o la lista de negocios en una sola consulta).

  it("RNF-DIS-03: un pedido cuya consulta pasa el tope responde 503 intente_de_nuevo y no deja nada escrito", async () => {
    const p = perfil();
    await permitirAlta((q, v) => b.dueno.unsafe(q, v as never[]), p.email);
    const n = new Navegador(app);
    await n.entrar(google, p);
    expect(await (await n.pedir("/api/talento/perfil")).json()).toEqual({ perfil: null });

    // La base guarda el perfil y después se pone lenta, dentro del mismo pedido.
    lentaDespuesDe = "empleo.guardar_perfil";
    const opId = crypto.randomUUID();
    const guardar = () =>
      n.pedir("/api/talento/perfil", {
        method: "PUT",
        body: JSON.stringify({ opId, version: null, ...PERFIL_COMPLETO }),
      });
    let r: Response;
    try {
      r = await guardar();
    } finally {
      lentaDespuesDe = null;
    }
    expect(r.status).toBe(503);
    expect(r.headers.get("content-type")).toContain("application/problem+json");
    const cuerpo = (await r.json()) as { clave: string };
    expect(cuerpo.clave).toBe("identidad.errores.intente_de_nuevo");
    // El mensaje de la base nunca sale.
    expect(JSON.stringify(cuerpo)).not.toContain("statement timeout");

    // Nada quedó a medias: el perfil que la base alcanzó a guardar se deshizo.
    expect(await (await n.pedir("/api/talento/perfil")).json()).toEqual({ perfil: null });

    // Con la base de vuelta, el mismo pedido con el mismo op_id pasa.
    expect((await guardar()).status).toBe(200);
    const despues = (await (await n.pedir("/api/talento/perfil")).json()) as {
      perfil: { nombre: string } | null;
    };
    expect(despues.perfil?.nombre).toBe(PERFIL_COMPLETO.nombre);
  });
});

describe("RNF-DIS-03: con una sola conexión, la fila detrás de una consulta lenta", () => {
  let una: Conexion;
  let appUna: ReturnType<typeof crearApp>;

  beforeAll(async () => {
    una = await conexionPostgres(url, urlAutenticacion, {
      conexiones: 1,
      segundosPorConsulta: TOPE_S,
      esperaPorUnaConexionS: ESPERA_POR_UNA_CONEXION_S,
    });
    appUna = appSobre(una);
  });

  afterAll(async () => {
    await una?.cerrar();
  });

  it("RNF-DIS-03: el segundo pedido espera su turno y responde 200 cuando la base corta al primero", async () => {
    const lento = await personaEn(appUna);
    const segundo = await personaEn(appUna);
    const durmiendo = new Promise<void>((r) => {
      alDormir = r;
    });
    lentaDespuesDe = "empleo.guardar_perfil";
    try {
      const primero = guardarPerfil(lento);
      // El primero ya tiene la única conexión y duerme: el segundo hace fila.
      // Si el primero termina sin dormir, la prueba no se queda esperando.
      const antes = await Promise.race([durmiendo.then(() => null), primero]);
      expect(antes, "el primero terminó sin llegar a dormir").toBeNull();
      const inicio = performance.now();
      const r = await segundo.pedir("/api/talento/perfil");
      expect(r.status).toBe(200);
      // Esperó a que la base cortara al primero, sin rendirse.
      expect(performance.now() - inicio).toBeGreaterThan(TOPE_S * 1000 * 0.5);
      expect((await primero).status).toBe(503);
    } finally {
      lentaDespuesDe = null;
      alDormir = null;
    }
  });

  it("RNF-DIS-03: el tercer pedido lento, que no alcanza la conexión, responde 503 intente_de_nuevo y no 500", async () => {
    const personas = [await personaEn(appUna), await personaEn(appUna), await personaEn(appUna)];
    codigos.length = 0;
    lentaDespuesDe = "empleo.guardar_perfil";
    let respuestas: Response[];
    try {
      respuestas = await Promise.all(personas.map(guardarPerfil));
    } finally {
      lentaDespuesDe = null;
    }
    // Dos los cortó la base por su tope; el tercero se rindió en la fila.
    expect([...codigos].sort()).toEqual(["57014", "57014", "QUEUE_TIMEOUT"]);
    for (const r of respuestas) {
      expect(r.status).toBe(503);
      expect(((await r.json()) as { clave: string }).clave).toBe(
        "identidad.errores.intente_de_nuevo",
      );
    }
  });
});

// P7 del plan «Los errores de la base se traducen en un solo lugar»: con la base
// de verdad cortando por su tope (57014 de postgres.js, no un error armado),
// una ruta que no traduce los fallos de la base y la ruta de más de un paso
// responden 503 identidad.errores.intente_de_nuevo (alFallar), y repetir no
// deja nada doble.
describe("RNF-DIS-03: alFallar sobre la base de verdad (P7)", () => {
  /** Pide con la base lenta después de la consulta que contiene sql. */
  async function conLaBaseLenta(sql: string, pedir: () => Promise<Response>) {
    codigos.length = 0;
    lentaDespuesDe = sql;
    try {
      return await pedir();
    } finally {
      lentaDespuesDe = null;
    }
  }

  const repetir = async (r: Response) => ({
    status: r.status,
    clave: ((await r.json()) as { clave: string }).clave,
    cache: r.headers.get("cache-control"),
  });
  const REPETIR = {
    status: 503,
    clave: "identidad.errores.intente_de_nuevo",
    cache: "private, no-store",
  };

  it("RNF-DIS-03: un 57014 en GET /api/cuenta responde 503 intente_de_nuevo, sin caché, y al repetir responde 200", async () => {
    const n = await personaEn(app);
    const r = await conLaBaseLenta("mis_partes_del_equipo", () => n.pedir("/api/cuenta"));
    expect(codigos).toContain("57014");
    expect(await repetir(r)).toEqual(REPETIR);
    expect((await n.pedir("/api/cuenta")).status).toBe(200);
  });

  it("RNF-DIS-03: un 57014 en el paso 4 de publicar responde 503; al repetir con el mismo op_id queda un solo aviso publicado", async () => {
    const n = await personaEn(app);
    const abierto = await n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(negocioEnPeru(rucDePrueba())),
    });
    expect(abierto.status, await abierto.clone().text()).toBe(201);
    const { negocioId } = (await abierto.json()) as { negocioId: string };
    const { locales } = (await (await n.pedir("/api/negocio")).json()) as {
      locales: { id: string }[];
    };
    const id = crypto.randomUUID();
    const guardado = await n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id,
        opId: crypto.randomUUID(),
        establecimientoId: locales[0]?.id,
        oficio: "cocina",
        puesto: "Ayudante de cocina",
        tareas: "Picar, lavar y ordenar la cocina.",
        pideExperiencia: false,
        opciones: [
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    expect(guardado.status, await guardado.clone().text()).toBe(201);

    const opId = crypto.randomUUID();
    const publicar = () =>
      n.pedir(`/api/talento/avisos/${id}/publicar`, {
        method: "POST",
        body: JSON.stringify({ opId }),
      });
    const avisos = async () =>
      b.dueno<{ situacion: string }[]>`
        select situacion from empleo.aviso where tenant_id = ${negocioId} and estado = 'activo'`;
    const usadas = async () => {
      const [f] = await b.dueno<{ n: number }[]>`
        select count(*)::int as n from empleo.publicacion_usada where tenant_id = ${negocioId}`;
      return f?.n;
    };

    // El paso 3 (anotar la verificación del RUC) queda; el 4 lo corta la base.
    const cortado = await conLaBaseLenta("empleo.publicar_aviso", publicar);
    expect(codigos).toContain("57014");
    expect(await repetir(cortado)).toEqual(REPETIR);
    // Nada del paso 4 quedó: el aviso sigue sin publicar y no gastó nada.
    expect((await avisos()).map((a) => a.situacion)).toEqual(["borrador"]);
    expect(await usadas()).toBe(0);

    // La persona pulsa «Intentar otra vez»: el mismo op_id publica una vez.
    const otra = await publicar();
    expect(otra.status, await otra.clone().text()).toBe(200);
    const { situacion } = (await otra.json()) as { situacion: string };
    expect(["publicado", "en_revision"]).toContain(situacion);
    const despues = await usadas();
    expect(despues).toBeLessThanOrEqual(1);

    // Repetir otra vez no publica de nuevo ni gasta otra publicación.
    const tercera = await publicar();
    expect(tercera.status).toBe(200);
    expect(((await tercera.json()) as { situacion: string }).situacion).toBe(situacion);
    expect((await avisos()).map((a) => a.situacion)).toEqual([situacion]);
    expect(await usadas()).toBe(despues);
  });
});
