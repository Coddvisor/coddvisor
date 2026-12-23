// El correo apagado, para antes de contratar, y el falso, para las pruebas de los
// demás: ninguno manda nada a una persona real.
import { assert, describe, it } from "vitest";
import { correoFalso } from "../falso.ts";
import { type CorreoPorEnviar, crearCorreo } from "../publico.ts";

const CORREO: CorreoPorEnviar = {
  para: "persona@example.com",
  asunto: "Asunto",
  html: "<p>hola</p>",
  texto: "hola",
  llave: "una-llave",
};

describe("el correo apagado", () => {
  const nadieLlama = () => {
    throw new Error("el correo apagado salió a internet");
  };
  it.each([
    ["sin llave", { llave: undefined, remitente: "a@example.com" }],
    ["con la llave vacía", { llave: "", remitente: "a@example.com" }],
    ["sin remitente", { llave: "re_x", remitente: undefined }],
    ["con el remitente en blanco", { llave: "re_x", remitente: "  " }],
  ])("RF-TAL-55: %s está apagado y no envía", async (_, opciones) => {
    const correo = crearCorreo({ ...opciones, fetch: nadieLlama });
    assert.isFalse(correo.encendido);
    assert.deepEqual(await correo.enviar(CORREO), {
      salio: false,
      motivo: "apagado",
      sePuedeRepetir: true,
      codigo: null,
    });
  });
  it("RF-TAL-55: con las dos está encendido", () => {
    assert.isTrue(crearCorreo({ llave: "re_x", remitente: "a@example.com" }).encendido);
  });
});

describe("el correo falso", () => {
  it("RF-TAL-55: guarda lo que se mandó, y repetir la llave no manda dos", async () => {
    const correo = correoFalso();
    const uno = await correo.enviar(CORREO);
    assert.isTrue(uno.salio);
    assert.deepEqual(await correo.enviar(CORREO), uno);
    assert.deepEqual(correo.enviados, [CORREO]);
  });
  it("RF-TAL-55: la misma llave con otro contenido falla, como en Resend", async () => {
    const correo = correoFalso();
    await correo.enviar(CORREO);
    assert.deepInclude(await correo.enviar({ ...CORREO, asunto: "Otro" }), {
      salio: false,
      motivo: "fallo",
      sePuedeRepetir: false,
    });
    assert.equal(correo.enviados.length, 1);
  });
  it("RF-TAL-55: falla como se le pida, y vuelve a andar", async () => {
    const correo = correoFalso();
    correo.fallaCon("sin_respuesta");
    assert.deepInclude(await correo.enviar(CORREO), { salio: false, motivo: "sin_respuesta" });
    assert.deepEqual(correo.enviados, []);
    correo.fallaCon(null);
    assert.isTrue((await correo.enviar(CORREO)).salio);
  });
});
