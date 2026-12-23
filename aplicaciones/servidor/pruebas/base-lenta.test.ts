// RNF-DIS-03: la base es una dependencia y también se pone lenta. Cuando un
// pedido de Talento o del sistema no alcanza a terminar por tiempo, la persona
// ve «inténtelo de nuevo» (503), nunca «algo falló» (500): la base deshizo el
// pedido entero o ni siquiera lo empezó, y repetirlo con el mismo op_id es
// seguro. Una respuesta de error nunca queda guardada en el camino (EX-04),
// tampoco la de un aviso público.
//
// Aquí se comprueba por HTTP, sobre PGlite y con cada servidor sobre su base
// (la pública y la del ERP), que el servidor traduce los errores
// de tiempo de la base en las rutas que no los traducen (P2) y al leer quién
// entró (P3); que la base de verdad los produce con su tope lo comprueba
// carreras/tope-por-consulta.test.ts sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import type { Conexion } from "../src/conexion.ts";
import { crearAppDelSistema } from "../src/sistema.ts";
import { IDENTIFICADORES_DE_PRUEBA, Navegador, negocioEnPeru, type QuienAtiende } from "./apoyo.ts";
import { escenarioEnPGlite } from "./postulaciones-apoyo.ts";
import {
  escenarioDelSistemaEnPGlite,
  NavegadorDelSistema,
  negocioDeLaFicha,
  type PersonaDelSistema,
  personaConCuenta,
} from "./sistema-apoyo.ts";
import { abrirEnTalento, personaDeTalento } from "./sistema-y-talento-apoyo.ts";

/** Si dice un código, la siguiente transacción de la app falla con él. */
let fallaCon: string | null = null;
/** Cuántas transacciones pasan antes de que falle la que sigue. */
let pasanAntes = 0;
/** Si dice un código, después de la próxima transacción que se confirma falla toda consulta, también la de la sesión. */
let despuesFallaCon: string | null = null;
const deLaBase = (code: string) => Object.assign(new Error(`${code}: la base tardó`), { code });

let google: GoogleFalso;
/** Las bases de cada servidor: la pública y la del ERP. */
let deTalento: PGlite;
let delSistema: PGlite;
let talento: QuienAtiende;
let n: Navegador;
let enElSistema: NavegadorDelSistema;
/** El escenario de Talento, donde nacen las cuentas y se abren los negocios. */
let escenario: Awaited<ReturnType<typeof escenarioEnPGlite>>;
/** La persona de los dos escenarios: tiene un solo negocio en cada base. */
let persona: PersonaDelSistema;

/** Esa base de PGlite rechaza toda consulta con code, como postgres.js con la base lenta. Devuelve cómo volverla. */
function cortarLaBase(pg: PGlite, code: string): () => void {
  const query = pg.query.bind(pg);
  const transaction = pg.transaction.bind(pg);
  const falla = () => Promise.reject(Object.assign(deLaBase(code), { name: "PostgresError" }));
  Object.assign(pg, { query: falla, transaction: falla });
  return () => Object.assign(pg, { query, transaction });
}
let volverLaBase: (() => void) | null = null;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  escenario = await escenarioEnPGlite(google);
  const e = await escenarioDelSistemaEnPGlite(google);
  deTalento = escenario.s.pg;
  delSistema = e.s.pg;
  const quePuedeFallar = (conexion: Conexion, pg: PGlite): Conexion => ({
    ...conexion,
    enTransaccion: async (fn) => {
      if (despuesFallaCon !== null) {
        const r = await conexion.enTransaccion(fn);
        volverLaBase = cortarLaBase(pg, despuesFallaCon);
        despuesFallaCon = null;
        return r;
      }
      if (fallaCon === null) return conexion.enTransaccion(fn);
      if (pasanAntes > 0) {
        pasanAntes--;
        return conexion.enTransaccion(fn);
      }
      return Promise.reject(deLaBase(fallaCon));
    },
  });
  talento = crearApp({
    identificadores: IDENTIFICADORES_DE_PRUEBA,
    entorno: escenario.s.entorno,
    conexion: quePuedeFallar(escenario.s.conexion, deTalento),
  });
  const sistema = crearAppDelSistema({
    entorno: e.s.entornoDelSistema,
    conexion: quePuedeFallar(e.s.conexion, delSistema),
  });
  // La misma persona, con la misma cuenta, en las dos bases.
  const nacida = await personaDeTalento(escenario);
  await abrirEnTalento(nacida);
  persona = await personaConCuenta(e, nacida);
  // El sistema solo deja entrar a quien tiene un negocio con el sistema.
  await negocioDeLaFicha(e, persona);
  n = new Navegador(talento);
  await n.entrar(google, persona.p);
  enElSistema = new NavegadorDelSistema(sistema);
  await enElSistema.entrarAlSistema(google, persona.p);
  expect(enElSistema.cuenta, "entró al sistema").toBe(persona.cuenta);
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await google?.cerrar();
});

/** Pide con la base fallando con code y la devuelve después. */
async function conLaBaseLenta(code: string, pedir: () => Promise<Response>): Promise<Response> {
  fallaCon = code;
  try {
    return await pedir();
  } finally {
    fallaCon = null;
    pasanAntes = 0;
  }
}

/** Lo que el pedido dejó en la consola con el prefijo del servidor, como lo cuenta quien atiende. */
async function conSusLineas<T>(pedir: () => Promise<T>): Promise<{ r: T; lineas: string[] }> {
  const lineas: string[] = [];
  const anotar = (...a: unknown[]) => {
    const linea = a.map(String).join(" ");
    if (linea.startsWith("[servidor]")) lineas.push(linea);
  };
  const espias = [
    vi.spyOn(console, "error").mockImplementation(anotar),
    vi.spyOn(console, "warn").mockImplementation(anotar),
  ];
  try {
    return { r: await pedir(), lineas };
  } finally {
    for (const e of espias) e.mockRestore();
  }
}

/** El estado, la clave y la orden de caché de una respuesta de error, y que no lleva el mensaje de la base. */
async function leer(r: Response) {
  const texto = await r.text();
  expect(texto).not.toContain("la base tardó");
  return {
    status: r.status,
    clave: (JSON.parse(texto) as { clave: string }).clave,
    cache: r.headers.get("cache-control"),
  };
}

const REPETIR = {
  status: 503,
  clave: "identidad.errores.intente_de_nuevo",
  cache: "private, no-store",
};

const CODIGOS = [
  ["57014", "la base cortó una consulta que pasó su tope"],
  ["QUEUE_TIMEOUT", "el pedido esperó demasiado una conexión libre"],
] as const;

describe("RNF-DIS-03: con la base lenta, un pedido de Talento responde 503 y se puede repetir", () => {
  it.each(CODIGOS)("RNF-DIS-03: %s (%s) responde 503 intente_de_nuevo, no 500", async (code) => {
    const r = await conLaBaseLenta(code, () => n.pedir("/api/talento/perfil"));
    expect(r.status).toBe(503);
    const cuerpo = (await r.json()) as { clave: string };
    expect(cuerpo.clave).toBe("identidad.errores.intente_de_nuevo");
    // El mensaje de la base nunca sale.
    expect(JSON.stringify(cuerpo)).not.toContain("la base tardó");
    // Con la base de vuelta, el mismo pedido pasa.
    expect((await n.pedir("/api/talento/perfil")).status).toBe(200);
  });
});

describe("RNF-DIS-03: una ruta que no traduce los fallos de la base también responde 503 (P2)", () => {
  it.each(CODIGOS)(
    "RNF-DIS-03: %s en GET /api/cuenta de Talento responde 503 sin caché",
    async (code) => {
      expect(await leer(await conLaBaseLenta(code, () => n.pedir("/api/cuenta")))).toEqual(REPETIR);
      expect((await n.pedir("/api/cuenta")).status).toBe(200);
    },
  );

  it.each(CODIGOS)(
    "RNF-DIS-03: %s en GET /api/cuenta del sistema responde 503 sin caché",
    async (code) => {
      expect(
        await leer(await conLaBaseLenta(code, () => enElSistema.pedir("/api/cuenta"))),
      ).toEqual(REPETIR);
      expect((await enElSistema.pedir("/api/cuenta")).status).toBe(200);
    },
  );

  it.each(CODIGOS)(
    "RNF-DIS-03: %s en una ruta pública de Talento responde 503 sin caché",
    async (code) => {
      const anonimo = new Navegador(talento);
      expect(
        await leer(
          await conLaBaseLenta(code, () => anonimo.pedir("/api/talento/publico/catalogos")),
        ),
      ).toEqual(REPETIR);
      // Con la base de vuelta, la misma ruta pública sí se guarda en el camino.
      const bien = await anonimo.pedir("/api/talento/publico/catalogos");
      expect(bien.status).toBe(200);
      expect(bien.headers.get("cache-control")).toMatch(/^public/);
    },
  );

  it.each(CODIGOS)(
    "RNF-DIS-03: %s al reportar un aviso (bajo /publico, sin sesión) responde 503 sin caché",
    async (code) => {
      const anonimo = new Navegador(talento);
      const reportar = () =>
        anonimo.pedir(`/api/talento/publico/avisos/${crypto.randomUUID()}/reportes`, {
          method: "POST",
          headers: { "cf-connecting-ip": "203.0.113.9" },
          body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "posible_trata" }),
        });
      expect(await leer(await conLaBaseLenta(code, reportar))).toEqual(REPETIR);
    },
  );

  it("EX-04: un error que una ruta pública devuelve (404, ese aviso ya no existe) tampoco se guarda en el camino", async () => {
    const r = await n.pedir(`/api/talento/publico/avisos/${crypto.randomUUID()}`);
    expect(r.status).toBe(404);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
  });
});

describe("RNF-DIS-03: si falla leer quién entró, también responde 503 (P3)", () => {
  /** Esa base de PGlite rechaza toda consulta con code, como postgres.js con la base lenta. */
  async function conLaSesionLenta(pg: PGlite, code: string, pedir: () => Promise<Response>) {
    const query = pg.query.bind(pg);
    const transaction = pg.transaction.bind(pg);
    const falla = () => Promise.reject(Object.assign(deLaBase(code), { name: "PostgresError" }));
    Object.assign(pg, { query: falla, transaction: falla });
    try {
      return await pedir();
    } finally {
      Object.assign(pg, { query, transaction });
    }
  }

  it.each(CODIGOS)(
    "RNF-DIS-03: %s al leer la sesión en Talento responde 503, no 500",
    async (code) => {
      expect(
        await leer(await conLaSesionLenta(deTalento, code, () => n.pedir("/api/cuenta"))),
      ).toEqual(REPETIR);
      expect((await n.pedir("/api/cuenta")).status).toBe(200);
    },
  );

  it.each(CODIGOS)(
    "RNF-DIS-03: %s al leer la sesión en el sistema responde 503, no 500",
    async (code) => {
      expect(
        await leer(
          await conLaSesionLenta(delSistema, code, () => enElSistema.pedir("/api/cuenta")),
        ),
      ).toEqual(REPETIR);
      expect((await enElSistema.pedir("/api/cuenta")).status).toBe(200);
    },
  );
});

/** Su navegador en el Talento de esta prueba, el de la base que se puede poner lenta. */
async function enEstaApp(p: PersonaDelSistema): Promise<Navegador> {
  const nav = new Navegador(talento);
  await nav.entrar(google, p.p);
  return nav;
}

describe("RNF-DIS-03: abrir un negocio y entrar al único también dejan su línea en el registro", () => {
  it.each(CODIGOS)(
    "RNF-DIS-03: %s al abrir un negocio responde 503 y deja una línea con el prefijo",
    async (code) => {
      const dueña = await enEstaApp(await personaDeTalento(escenario));
      const pedido = negocioEnPeru(rucDePrueba());
      const { r, lineas } = await conSusLineas(() =>
        conLaBaseLenta(code, () =>
          dueña.pedir("/api/negocios", { method: "POST", body: JSON.stringify(pedido) }),
        ),
      );
      expect(await leer(r)).toEqual(REPETIR);
      expect(lineas).toHaveLength(1);
      expect(lineas[0]).toMatch(/^\[servidor\] 503 POST \/api\/negocios: /);
      expect(lineas[0]).toContain(code);
    },
  );

  it("RNF-DIS-03: si el negocio ya se abrió y falla anotarlo en la sesión, responde 503 y repetir con el mismo op_id da el mismo negocio", async () => {
    const dueña = await enEstaApp(await personaDeTalento(escenario));
    const ruc = rucDePrueba();
    const pedido = JSON.stringify(negocioEnPeru(ruc));
    despuesFallaCon = "57014";
    let primera: Response;
    try {
      primera = await dueña.pedir("/api/negocios", { method: "POST", body: pedido });
    } finally {
      despuesFallaCon = null;
      volverLaBase?.();
      volverLaBase = null;
    }
    expect(await leer(primera)).toEqual(REPETIR);
    const repetida = await dueña.pedir("/api/negocios", { method: "POST", body: pedido });
    expect(repetida.status).toBe(201);
    const { negocioId } = (await repetida.json()) as { negocioId: string };
    // El negocio que se confirmó en el primer pedido, no uno nuevo.
    const empresas = await escenario.dueno<{ tenant_id: string }>(
      "select tenant_id from nucleo.empresa where identificador_tributario = $1",
      [ruc],
    );
    expect(empresas.map((x) => x.tenant_id)).toEqual([negocioId]);
  });

  it("RNF-DIS-03: si falla entrar al único negocio, la cuenta responde sin negocio y queda una línea", async () => {
    const otraPestana = new Navegador(talento);
    await otraPestana.entrar(google, persona.p);
    // La primera transacción (el portero) pasa; la de entrar al negocio, no.
    pasanAntes = 1;
    const { r, lineas } = await conSusLineas(() =>
      conLaBaseLenta("57014", () => otraPestana.pedir("/api/cuenta")),
    );
    expect(r.status).toBe(200);
    expect(((await r.json()) as { negocioActivo: string | null }).negocioActivo).toBeNull();
    expect(lineas).toHaveLength(1);
    expect(lineas[0]).toMatch(/^\[servidor\] .*57014/);
    // El pedido siguiente entra.
    const despues = (await (await otraPestana.pedir("/api/cuenta")).json()) as {
      negocioActivo: string | null;
    };
    expect(despues.negocioActivo).not.toBeNull();
  });
});
