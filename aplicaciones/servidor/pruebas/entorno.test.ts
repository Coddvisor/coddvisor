// El servidor no arranca con una llave de menos, y no la dice en voz alta.
import { describe, expect, it } from "vitest";
import { arrancar } from "../src/arranque.ts";
import { leerEntorno } from "../src/entorno.ts";
import { entornoDePrueba } from "./apoyo.ts";

const comoTexto = (e: ReturnType<typeof entornoDePrueba>) =>
  Object.fromEntries(Object.entries(e).map(([k, v]) => [k, String(v)]));

describe("RNF-SEG-02: las llaves vienen del entorno", () => {
  it("RNF-SEG-02: el servidor no arranca si falta una llave del entorno", async () => {
    const completo = comoTexto(entornoDePrueba());
    expect(leerEntorno(completo).TALENTO_ORIGEN).toBe(completo.TALENTO_ORIGEN);
    for (const llave of [
      "TALENTO_ORIGEN",
      "AUTENTICACION_SECRETO",
      "GOOGLE_CLIENTE_ID",
      "GOOGLE_CLIENTE_SECRETO",
      "PORTERO_LLAVE",
      "SEGUNDO_PASO_LLAVE",
      "BASE_DE_DATOS_URL",
      "BASE_DE_DATOS_URL_AUTENTICACION",
    ]) {
      const { [llave]: _quitada, ...sinUna } = completo;
      expect(() => leerEntorno(sinUna), llave).toThrow(llave);
      await expect(arrancar(sinUna), llave).rejects.toThrow(llave);
    }
  });

  it("RNF-SEG-02: el error dice qué llave falta o está mal, nunca su valor", () => {
    const completo = comoTexto(entornoDePrueba());
    const corto = {
      ...completo,
      AUTENTICACION_SECRETO: "corto",
      TALENTO_ORIGEN: "http://inseguro.test",
    };
    let mensaje = "";
    try {
      leerEntorno(corto);
    } catch (e) {
      mensaje = (e as Error).message;
    }
    expect(mensaje).toContain("AUTENTICACION_SECRETO");
    expect(mensaje).toContain("TALENTO_ORIGEN");
    expect(mensaje).not.toContain(completo.PORTERO_LLAVE);
    expect(mensaje).not.toContain("corto");
  });

  it("RF-TAL-17: el encabezado de la IP de quien reporta viene del entorno, con el del borde de hoy por defecto", () => {
    const { CABECERA_DE_LA_IP: _sin, ...completo } = comoTexto(entornoDePrueba());
    expect(leerEntorno(completo).CABECERA_DE_LA_IP).toBe("cf-connecting-ip");
    expect(
      leerEntorno({ ...completo, CABECERA_DE_LA_IP: "x-ip-del-borde" }).CABECERA_DE_LA_IP,
    ).toBe("x-ip-del-borde");
    expect(() => leerEntorno({ ...completo, CABECERA_DE_LA_IP: "no vale: esto" })).toThrow(
      "CABECERA_DE_LA_IP",
    );
  });
});
