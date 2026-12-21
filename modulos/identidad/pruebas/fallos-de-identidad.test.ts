// Lo que la base responde a mitad de un pedido del sistema, y cómo lo dice la
// ruta (revisión adversaria de «Entrar con Google», carreras). Si un negocio
// pierde el sistema a mitad de un pedido, la base frena con CV148; si dos
// cambios que acortan sesiones se esperan en círculo, con 40P01. Ninguno de
// los dos es una falla del servidor.
import { describe, expect, it } from "vitest";
import { falloDeIdentidad } from "../servidor/rutas-de-integrantes.ts";

describe("RF-NEG-01: lo que la base frena a mitad de un pedido no es un 500", () => {
  it("RF-NEG-01: un negocio que perdió el sistema a mitad del pedido (CV148) responde 404, como lo ajeno", () => {
    expect(falloDeIdentidad({ code: "CV148" })).toEqual({
      status: 404,
      clave: "identidad.errores.no_encontrado",
    });
  });

  it("RF-NEG-13: dos cambios que se esperan en círculo (40P01) responden 503 y se pueden repetir", () => {
    expect(falloDeIdentidad({ code: "40P01" })?.status).toBe(503);
  });

  it("RNF-DIS-03: una consulta que la base cortó por su tope de tiempo (57014) responde 503 y se puede repetir", () => {
    expect(falloDeIdentidad({ code: "57014" })).toEqual({
      status: 503,
      clave: "identidad.errores.intente_de_nuevo",
    });
  });

  it("RNF-DIS-03: un pedido que esperó demasiado una conexión libre (QUEUE_TIMEOUT) responde 503 y se puede repetir", () => {
    expect(falloDeIdentidad({ code: "QUEUE_TIMEOUT" })).toEqual({
      status: 503,
      clave: "identidad.errores.intente_de_nuevo",
    });
  });
});
