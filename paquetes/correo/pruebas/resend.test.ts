// Resend por fetch (T1 de R47, la T21 de R44). Ninguna prueba sale a internet: el
// fetch llega de afuera. Los códigos y los nombres de los errores son los de su
// documentación, leída el 23-dic-2026 (resend.com/docs/api-reference/errors y
// /docs/dashboard/emails/idempotency-keys).
import { assert, describe, it, vi } from "vitest";
import { type CorreoPorEnviar, crearCorreo, ESPERA_MAXIMA_MS } from "../publico.ts";
import { LLAVES_MALAS } from "./apoyo.ts";

const CORREO: CorreoPorEnviar = {
  para: "persona@example.com",
  asunto: "Su código para entrar",
  html: "<p>hola</p>",
  texto: "hola",
  llave: "0193aaaa-0000-7000-8000-000000000001",
};
const OPCIONES = { llave: "re_de_prueba", remitente: "Talento <codigos@example.com>" };

type Pedido = { readonly url: string; readonly opciones: RequestInit };

/** Un Resend que responde lo que se le diga, y lo que se le pidió. */
function resend(responder: (p: Pedido) => Promise<Response> | Response) {
  const pedidos: Pedido[] = [];
  const correo = crearCorreo({
    ...OPCIONES,
    fetch: async (url, opciones = {}) => {
      const pedido = { url: String(url), opciones };
      pedidos.push(pedido);
      return responder(pedido);
    },
  });
  return { correo, pedidos };
}
const json = (estado: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
const falla = (estado: number, name: string, message = "no lo repita: persona@example.com") =>
  json(estado, { statusCode: estado, name, message });

describe("mandar un correo por Resend", () => {
  it("RF-TAL-55, RF-TAL-52: manda la llave de idempotencia, el remitente y las dos versiones", async () => {
    const { correo, pedidos } = resend(() => json(200, { id: "49a3999c" }));
    assert.deepEqual(await correo.enviar(CORREO), { salio: true, id: "49a3999c" });
    assert.equal(pedidos.length, 1);
    const [{ url, opciones } = { url: "", opciones: {} }] = pedidos;
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(opciones.method, "POST");
    const encabezados = new Headers(opciones.headers);
    assert.equal(encabezados.get("idempotency-key"), CORREO.llave);
    assert.equal(encabezados.get("authorization"), "Bearer re_de_prueba");
    assert.deepEqual(JSON.parse(String(opciones.body)), {
      from: OPCIONES.remitente,
      to: [CORREO.para],
      subject: CORREO.asunto,
      html: CORREO.html,
      text: CORREO.texto,
    });
  });

  it("RF-TAL-55, RF-TAL-52: sin respuesta en 5 segundos lo dice, y repetirlo no lo duplica", async () => {
    assert.equal(ESPERA_MAXIMA_MS, 5000);
    vi.useFakeTimers();
    try {
      const correo = crearCorreo({
        ...OPCIONES,
        // Como el fetch de verdad: no responde nunca, y se corta con la señal.
        fetch: (_, o) =>
          new Promise((_resolver, rechazar) => {
            o?.signal?.addEventListener("abort", () => rechazar(o.signal?.reason));
          }),
      });
      let envio: unknown = null;
      void correo.enviar(CORREO).then((e) => {
        envio = e;
      });
      await vi.advanceTimersByTimeAsync(ESPERA_MAXIMA_MS - 1);
      assert.isNull(envio);
      await vi.advanceTimersByTimeAsync(1);
      assert.deepEqual(envio, {
        salio: false,
        motivo: "sin_respuesta",
        sePuedeRepetir: true,
        codigo: null,
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("RF-TAL-55: si la respuesta se corta a la mitad, no se da por enviado", async () => {
    const { correo } = resend(
      () =>
        new Response(
          new ReadableStream({
            start: (c) => c.error(new TypeError("se cortó")),
          }),
          { status: 200 },
        ),
    );
    assert.deepInclude(await correo.enviar(CORREO), {
      salio: false,
      motivo: "sin_respuesta",
      sePuedeRepetir: true,
    });
  });

  const CASOS = [
    [429, "daily_quota_exceeded", "sin_cupo", true],
    [429, "monthly_quota_exceeded", "sin_cupo", true],
    [429, "rate_limit_exceeded", "muy_seguido", true],
    [409, "concurrent_idempotent_requests", "sin_respuesta", true],
    // La misma llave con otro contenido: uno anterior ya se recibió.
    [409, "invalid_idempotent_request", "llave_usada", false],
    [409, "resource_locked", "fallo", true],
    [400, "validation_error", "rechazado", false],
    [422, "missing_required_field", "rechazado", false],
    // La dirección de donde sale está mal: no es de quien recibe.
    [422, "invalid_from_address", "sin_permiso", true],
    // La llave o el dominio están mal: sale cuando alguien lo corrige.
    [401, "missing_api_key", "sin_permiso", true],
    [403, "suspended_api_key", "sin_permiso", true],
    // Se cayó de su lado: no se sabe si alcanzó a salir.
    [500, "application_error", "sin_respuesta", true],
    [503, "service_unavailable", "sin_respuesta", true],
  ] as const;
  it.each(CASOS)("RF-TAL-55: %s %s es «%s»", async (estado, codigo, motivo, sePuedeRepetir) => {
    const { correo } = resend(() => falla(estado, codigo));
    assert.deepEqual(await correo.enviar(CORREO), {
      salio: false,
      motivo,
      sePuedeRepetir,
      codigo,
    });
  });

  it("RNF-PRI-03: lo que falla nunca repite el correo de la persona ni la llave", async () => {
    const mal = [
      () => falla(422, "missing_required_field"),
      () => json(500, { name: "persona@example.com re_de_prueba" }),
      () => new Response("<html>persona@example.com</html>", { status: 502 }),
      () => Promise.reject(new TypeError("persona@example.com re_de_prueba")),
    ];
    for (const responder of mal) {
      const envio = JSON.stringify(await resend(responder).correo.enviar(CORREO));
      assert.notInclude(envio, "persona@example.com");
      assert.notInclude(envio, "re_de_prueba");
    }
  });

  it("RF-TAL-55: si no se sabe si salió, lo dice", async () => {
    const dudosas = [
      () => json(200, {}),
      () => new Response("<html>Bad gateway</html>", { status: 502 }),
      () => new Response("", { status: 504 }),
    ];
    for (const responder of dudosas)
      assert.deepInclude(await resend(responder).correo.enviar(CORREO), {
        salio: false,
        motivo: "sin_respuesta",
        sePuedeRepetir: true,
      });
  });

  it("RF-TAL-55: una llave de Resend mal pegada no culpa al correo: se repite al corregirla", async () => {
    const { correo } = resend(() => falla(400, "validation_error", "API key is invalid"));
    assert.deepInclude(await correo.enviar(CORREO), {
      motivo: "sin_permiso",
      sePuedeRepetir: true,
    });
    // Con un salto de línea en medio no cabe en un encabezado: ni se intenta.
    const roto = crearCorreo({
      ...OPCIONES,
      llave: "re_de\nprueba",
      fetch: () => {
        throw new Error("salió a internet con una llave rota");
      },
    });
    assert.isFalse(roto.encendido);
    assert.deepInclude(await roto.enviar(CORREO), { motivo: "sin_permiso", sePuedeRepetir: true });
  });

  it("RF-TAL-55: una llave de idempotencia que no cabe en un encabezado no sale", async () => {
    const { correo, pedidos } = resend(() => json(200, { id: "x" }));
    for (const llave of LLAVES_MALAS)
      assert.deepInclude(await correo.enviar({ ...CORREO, llave }), {
        salio: false,
        motivo: "rechazado",
        sePuedeRepetir: false,
      });
    assert.equal(pedidos.length, 0);
  });
});
