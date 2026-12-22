// RNF-DIS-03: el servidor no lee un cuerpo más largo que su tope
// (LARGO_MAXIMO_DEL_CUERPO). Lo encontró la revisión de seguridad del
// 22-dic-2026: un pedido de muchos megas se leía entero antes de responder que
// no servía. Ahora sale 413 con la clave de «revise los datos», sin leer más
// que el tope y sin guardarse en el camino, en toda ruta: también en las de
// Better Auth, que leen el pedido por su cuenta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { LARGO_MAXIMO_DEL_CUERPO } from "../src/app.ts";
import { ORIGEN, type Servidor, servidorEnPGlite } from "./apoyo.ts";
import {
  cuerpoQueCuenta,
  cuerpoQueSeCorta,
  DEMASIADO_LARGO,
  rechazo,
  TROZO,
} from "./tope-apoyo.ts";

let s: Servidor & { pg: PGlite };

beforeAll(async () => {
  s = await servidorEnPGlite();
});
afterAll(async () => {
  await s.pg.close();
});

const MUY_LARGO = 20 * LARGO_MAXIMO_DEL_CUERPO;

/** Un POST desde la web de Talento, con el cuerpo y los encabezados que se pasen. */
function enviar(
  camino: string,
  cuerpo: RequestInit["body"],
  encabezados: Record<string, string> = {},
): Promise<Response> {
  return Promise.resolve(
    s.app.fetch(
      new Request(new URL(camino, ORIGEN), {
        method: "POST",
        headers: { origin: ORIGEN, "content-type": "application/json", ...encabezados },
        body: cuerpo,
        duplex: "half",
      } as RequestInit),
    ),
  );
}

describe("RNF-DIS-03: el servidor no lee un cuerpo más largo que su tope", () => {
  const relleno = "a".repeat(LARGO_MAXIMO_DEL_CUERPO);
  for (const [camino, cuerpo] of [
    ["/api/talento/visitas", { pagina: "avisos", referente: relleno }],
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
      const vacio = JSON.stringify({ pagina: "avisos", relleno: "" });
      return JSON.stringify({ pagina: "avisos", relleno: "a".repeat(largo - vacio.length) });
    };
    const justo = conLargo(LARGO_MAXIMO_DEL_CUERPO);
    expect(new TextEncoder().encode(justo).byteLength).toBe(LARGO_MAXIMO_DEL_CUERPO);
    const leido = await enviar("/api/talento/visitas", justo);
    expect(leido.status).not.toBe(413);
    await leido.body?.cancel();
    const r = await enviar("/api/talento/visitas", conLargo(LARGO_MAXIMO_DEL_CUERPO + 1));
    expect(await rechazo(r)).toEqual(DEMASIADO_LARGO);
  });

  it("RNF-DIS-03: con un largo declarado de más, responde sin leer nada", async () => {
    const { cuerpo, leidos } = cuerpoQueCuenta(MUY_LARGO);
    const r = await enviar("/api/talento/visitas", cuerpo, { "content-length": String(MUY_LARGO) });
    expect(await rechazo(r)).toEqual(DEMASIADO_LARGO);
    expect(leidos()).toBe(0);
  });

  it("RNF-DIS-03: sin largo declarado (por partes), deja de leer apenas pasa el tope", async () => {
    const { cuerpo, leidos } = cuerpoQueCuenta(MUY_LARGO);
    const r = await enviar("/api/talento/visitas", cuerpo);
    expect(await rechazo(r)).toEqual(DEMASIADO_LARGO);
    expect(leidos()).toBeLessThanOrEqual(LARGO_MAXIMO_DEL_CUERPO + 2 * TROZO);
  });

  it("RNF-DIS-03: un cuerpo por partes que se corta a mitad sale 400 con «revise los datos», no 500, y no deja una línea de error", async () => {
    // Lo encontró la revisión de seguridad del tope del sistema (22-dic-2026):
    // el error de leer llegaba a alFallar como una falla del servidor.
    const anotado = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const r = await enviar("/api/talento/visitas", cuerpoQueSeCorta());
      expect(await rechazo(r)).toEqual({ ...DEMASIADO_LARGO, estado: 400 });
      expect(anotado).not.toHaveBeenCalled();
    } finally {
      anotado.mockRestore();
    }
  });

  it("RNF-DIS-03: lo que cabe en el tope sigue igual: una visita con su referente largo responde 204", async () => {
    const r = await enviar(
      "/api/talento/visitas",
      JSON.stringify({ pagina: "avisos", referente: "a".repeat(2000) }),
    );
    expect(r.status).toBe(204);
  });
});
