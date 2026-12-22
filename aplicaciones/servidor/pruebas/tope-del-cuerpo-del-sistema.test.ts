// RNF-DIS-03: el servidor del sistema no lee un cuerpo más largo que su tope
// (LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA). Lo encontró la revisión independiente
// de la solicitud 634 (22-dic-2026): crearAppDelSistema no montaba ninguno, y
// con la web nueva encendida un pedido de muchos megas se leía entero antes de
// responder, como en Talento antes de esa solicitud. Ahora sale 413 con la clave
// de «revise los datos», sin leer más que el tope y sin guardarse en el camino,
// en toda ruta: también en las de Better Auth, que leen el pedido por su
// cuenta. El pedido más largo que admiten las rutas del sistema, ordenar los
// medios de cobro, sigue llegando a la base.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { OrdenarMedios } from "@coddvisor/tesoreria/contratos";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { LARGO_MAXIMO_DEL_CUERPO } from "../src/app.ts";
import { LARGO_MAXIMO_DEL_CUERPO_DEL_SISTEMA as TOPE } from "../src/sistema.ts";
import { problema } from "./postulaciones-apoyo.ts";
import {
  escenarioDelSistemaEnPGlite,
  NavegadorDelSistema,
  negocioDelSistema,
} from "./sistema-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioDelSistemaEnPGlite>>;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioDelSistemaEnPGlite(google);
});
afterAll(async () => {
  await e?.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

const TROZO = 16 * 1024;
const MUY_LARGO = 20 * TOPE;
const ORDENAR = "/api/tesoreria/medios/orden";

/** Un cuerpo por partes de `total` bytes, que cuenta cuántos se leyeron. */
function cuerpoQueCuenta(total: number): {
  cuerpo: ReadableStream<Uint8Array>;
  leidos: () => number;
} {
  let entregados = 0;
  const cuerpo = new ReadableStream<Uint8Array>(
    {
      pull(control) {
        if (entregados >= total) {
          control.close();
          return;
        }
        const largo = Math.min(TROZO, total - entregados);
        entregados += largo;
        control.enqueue(new Uint8Array(largo).fill(0x61));
      },
    },
    { highWaterMark: 0 },
  );
  return { cuerpo, leidos: () => entregados };
}

/** Un cuerpo por partes que se corta a mitad, como cuando quien pide cierra la conexión. */
function cuerpoQueSeCorta(): ReadableStream<Uint8Array> {
  let entregados = 0;
  return new ReadableStream<Uint8Array>(
    {
      pull(control) {
        entregados += 1;
        if (entregados > 2) control.error(new TypeError("la conexión se cortó"));
        else control.enqueue(new Uint8Array(TROZO).fill(0x61));
      },
    },
    { highWaterMark: 0 },
  );
}

/** Un POST sin sesión desde la web del sistema, con el cuerpo y los encabezados que se pasen. */
function enviar(
  camino: string,
  cuerpo: RequestInit["body"],
  encabezados: Record<string, string> = {},
): Promise<Response> {
  return new NavegadorDelSistema(e.app).pedir(camino, {
    method: "POST",
    headers: encabezados,
    body: cuerpo,
    duplex: "half",
  } as RequestInit);
}

/** Lo que se ve de un rechazo: su estado, la clave de su texto y si se guarda en el camino. */
async function rechazo(
  r: Response,
): Promise<{ estado: number; clave: unknown; cache: string | null }> {
  const cuerpo = (await r.json()) as { clave?: unknown };
  return { estado: r.status, clave: cuerpo.clave, cache: r.headers.get("cache-control") };
}

const DEMASIADO_LARGO = {
  estado: 413,
  clave: "identidad.errores.datos_invalidos",
  cache: "private, no-store",
};

describe("RNF-DIS-03: el servidor del sistema no lee un cuerpo más largo que su tope", () => {
  const relleno = "a".repeat(TOPE);
  for (const [camino, cuerpo] of [
    [ORDENAR, { opId: crypto.randomUUID(), version: 1, medios: [], relleno }],
    [
      "/api/auth/sign-in/social",
      { provider: "google", callbackURL: "/", disableRedirect: true, relleno },
    ],
  ] as const) {
    it(`RNF-DIS-03: ${camino}: un cuerpo de más del tope sale 413 con «revise los datos» y sin guardarse en el camino`, async () => {
      const r = await enviar(camino, JSON.stringify(cuerpo));
      expect(await rechazo(r)).toEqual(DEMASIADO_LARGO);
    });
  }

  it("RNF-DIS-03: el borde: un cuerpo de justo el tope se lee, y uno de un byte más no", async () => {
    const conLargo = (largo: number): string => {
      const vacio = JSON.stringify({ relleno: "" });
      return JSON.stringify({ relleno: "a".repeat(largo - vacio.length) });
    };
    const justo = conLargo(TOPE);
    expect(new TextEncoder().encode(justo).byteLength).toBe(TOPE);
    const leido = await enviar(ORDENAR, justo);
    expect(leido.status).not.toBe(413);
    await leido.body?.cancel();
    const r = await enviar(ORDENAR, conLargo(TOPE + 1));
    expect(await rechazo(r)).toEqual(DEMASIADO_LARGO);
  });

  it("RNF-DIS-03: con un largo declarado de más, responde sin leer nada", async () => {
    const { cuerpo, leidos } = cuerpoQueCuenta(MUY_LARGO);
    const r = await enviar(ORDENAR, cuerpo, { "content-length": String(MUY_LARGO) });
    expect(await rechazo(r)).toEqual(DEMASIADO_LARGO);
    expect(leidos()).toBe(0);
  });

  it("RNF-DIS-03: sin largo declarado (por partes), deja de leer apenas pasa el tope", async () => {
    for (const camino of [ORDENAR, "/api/auth/sign-in/social"]) {
      const { cuerpo, leidos } = cuerpoQueCuenta(MUY_LARGO);
      const r = await enviar(camino, cuerpo);
      expect(await rechazo(r), camino).toEqual(DEMASIADO_LARGO);
      expect(leidos(), camino).toBeLessThanOrEqual(TOPE + 2 * TROZO);
    }
  });

  it("RNF-DIS-03: un cuerpo por partes que se corta a mitad sale 400 con «revise los datos», no 500, y no deja una línea de error", async () => {
    // Lo encontró la revisión de seguridad de este tope: el error de leer
    // llegaba a alFallar como una falla del servidor.
    const anotado = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const r = await enviar(ORDENAR, cuerpoQueSeCorta());
      expect(await rechazo(r)).toEqual({ ...DEMASIADO_LARGO, estado: 400 });
      expect(anotado).not.toHaveBeenCalled();
    } finally {
      anotado.mockRestore();
    }
  });

  it("RNF-DIS-03: el pedido más largo de hoy, ordenar los medios con todos los identificadores que admite su contrato, pasa el tope y lo responde la base", async () => {
    const g = await negocioDelSistema(e);
    const medios = z.toJSONSchema(OrdenarMedios).properties?.medios;
    const maximo = typeof medios === "object" ? (medios.maxItems ?? 0) : 0;
    expect(maximo, "el contrato pone un máximo a los identificadores").toBeGreaterThan(0);
    // La versión más larga que admite el contrato: la base dice que los medios cambiaron.
    const cuerpo = JSON.stringify({
      opId: crypto.randomUUID(),
      negocioId: g.negocioId,
      version: 2 ** 31 - 1,
      medios: Array.from({ length: maximo }, () => crypto.randomUUID()),
    });
    // Más que el tope de Talento: por eso el sistema tiene el suyo.
    expect(new TextEncoder().encode(cuerpo).byteLength).toBeGreaterThan(LARGO_MAXIMO_DEL_CUERPO);
    const r = await g.n.pedir(ORDENAR, { method: "POST", body: cuerpo });
    expect([r.status, (await problema(r)).clave]).toEqual([
      409,
      "tesoreria.errores.medios_cambiaron",
    ]);
  });
});
