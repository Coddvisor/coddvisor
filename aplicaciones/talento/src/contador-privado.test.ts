// RF-TAL-24: lo que sale con el pedido de la visita (salió de la revisión de
// privacidad de R13, solicitud 4a). El pedido no lleva la cookie de la sesión (quién) ni la dirección completa de la
// página en el Referer (qué aviso, qué búsqueda): fetch los manda si no se le
// dice lo contrario (credentials «same-origin» y la política
// «strict-origin-when-cross-origin», que en el mismo origen manda todo).
import { afterEach, describe, expect, it, vi } from "vitest";
import { enviarAlServidor } from "./contador.ts";

describe("RF-TAL-24: lo que sale con el pedido de la visita", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("RF-TAL-24: el pedido no lleva cookies ni la dirección de la página", async () => {
    const llamadas: RequestInit[] = [];
    vi.stubGlobal("fetch", (_url: string, init: RequestInit) => {
      llamadas.push(init);
      return Promise.resolve(new Response(null, { status: 204 }));
    });
    await enviarAlServidor({ pagina: "aviso", referente: null, marca: null });
    expect(llamadas[0]?.credentials).toBe("omit");
    expect(["no-referrer", "origin", "strict-origin"]).toContain(llamadas[0]?.referrerPolicy);
  });
});
