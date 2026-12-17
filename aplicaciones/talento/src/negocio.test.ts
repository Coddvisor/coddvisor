// Qué se le dice a quien pide algo del negocio y recibe 404 (RF-TAL-02,
// RF-TAL-18). El servidor elige el negocio al leer la cuenta, así que una
// sesión que aún no tenía ninguno puede recibirlo justo entonces.
import { afterEach, describe, expect, it, vi } from "vitest";
import { sinNegocio, YA_NO_TIENE_ACCESO } from "./negocio.ts";

const NEGOCIO = "0190f1f0-0000-7000-8000-000000000001";

function servidor(estadoDelNegocio: number) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL) =>
      new URL(String(entrada), "http://x").pathname === "/api/cuenta"
        ? Response.json({ id: "c", nombre: "n", correo: "x@example.com", negocioActivo: NEGOCIO })
        : Response.json({ clave: "identidad.errores.no_encontrado" }, { status: estadoDelNegocio }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RF-TAL-02: un 404 del negocio no siempre es «ya no tiene acceso»", () => {
  it("RF-TAL-02: si el negocio se acaba de elegir y ya responde, va a su cuenta", async () => {
    servidor(200);
    await expect(sinNegocio()).rejects.toMatchObject({ options: { to: "/cuenta" } });
  });

  it("RF-TAL-18: si sigue respondiendo 404, ya no tiene acceso", async () => {
    servidor(404);
    await expect(sinNegocio()).rejects.toThrow(YA_NO_TIENE_ACCESO);
  });

  it("RF-TAL-18: una caída no se dice como «ya no tiene acceso»", async () => {
    servidor(500);
    await expect(sinNegocio()).rejects.not.toThrow(YA_NO_TIENE_ACCESO);
  });
});
