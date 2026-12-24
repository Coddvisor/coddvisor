// Lo que la base responde a mitad de un pedido del sistema, y cómo lo dice la
// ruta (revisión adversaria de «Entrar con Google», carreras). Si un negocio
// pierde el sistema a mitad de un pedido, la base frena con CV148; si dos
// cambios que acortan sesiones se esperan en círculo, con 40P01. Ninguno de
// los dos es una falla del servidor.
//
// Desde 2026-12-20 (RNF-DIS-03, «Los errores de la base se traducen en un solo
// lugar») identidad no traduce los cinco fallos de la base que se repiten
// (40P01, 40001, 55P03, 57014, QUEUE_TIMEOUT): falloDeIdentidad devuelve null,
// el error sube y alFallar, en el servidor, responde 503 intente_de_nuevo.
// Entrar al único negocio pregunta además seRepite, para responder lo mismo
// que antes (la cuenta, sin negocio). Abrir uno ya no: los cinco suben a
// alFallar, que responde el mismo 503 y deja la línea en el registro
// (base-lenta.test.ts, por HTTP).
import { describe, expect, it } from "vitest";
import { entrarAlUnicoEsperaOtroPedido } from "../servidor/rutas.ts";
import { falloDeIdentidad } from "../servidor/rutas-de-integrantes.ts";

const CINCO = ["40P01", "40001", "55P03", "57014", "QUEUE_TIMEOUT"] as const;
/** Un error de la base envuelto sin su código, como lo deja Drizzle. */
const envuelto = (code: string) => new Error("envoltorio", { cause: { code } });

describe("RF-NEG-01: lo que la base frena a mitad de un pedido no es un 500", () => {
  it("RF-NEG-01: un negocio que perdió el sistema a mitad del pedido (CV148) responde 404, como lo ajeno", () => {
    expect(falloDeIdentidad({ code: "CV148" })).toEqual({
      status: 404,
      clave: "identidad.errores.no_encontrado",
    });
  });

  it("RF-NEG-13: dos cambios que se esperan en círculo (40P01) no los traduce identidad: suben a alFallar, que responde 503", () => {
    expect(falloDeIdentidad({ code: "40P01" })).toBeNull();
  });

  it("RNF-DIS-03: una consulta que la base cortó por su tope de tiempo (57014) no la traduce identidad: sube a alFallar", () => {
    expect(falloDeIdentidad({ code: "57014" })).toBeNull();
  });

  it("RNF-DIS-03: un pedido que esperó demasiado una conexión libre (QUEUE_TIMEOUT) no lo traduce identidad: sube a alFallar", () => {
    expect(falloDeIdentidad({ code: "QUEUE_TIMEOUT" })).toBeNull();
  });

  it.each(CINCO)("RNF-DIS-03: identidad suelta %s: ningún módulo repite la lista", (code) => {
    expect(falloDeIdentidad({ code })).toBeNull();
  });

  it("RNF-DIS-03: lo propio de identidad sigue en 503: CV041 y CV070 (falta un dato con fecha) y CV055", () => {
    for (const code of ["CV041", "CV070", "CV055"])
      expect(falloDeIdentidad({ code }), code).toEqual({
        status: 503,
        clave: "identidad.errores.intente_de_nuevo",
      });
  });
});

describe("RNF-DIS-03: entrar al único negocio responde lo mismo que antes (P5)", () => {
  it.each([...CINCO, "CV090"])(
    "RNF-DIS-03: entrar al único negocio con %s: la cuenta responde sin negocio",
    (code) => {
      expect(entrarAlUnicoEsperaOtroPedido({ code })).toBe(true);
    },
  );

  it("RNF-DIS-03: entrar al único negocio con un cruce envuelto por Drizzle: la cuenta responde sin negocio", () => {
    expect(entrarAlUnicoEsperaOtroPedido(envuelto("40P01"))).toBe(true);
  });

  it("RNF-DIS-03: entrar al único negocio con un error del servidor: no se traga, sube a alFallar", () => {
    expect(entrarAlUnicoEsperaOtroPedido(new Error("otra cosa"))).toBe(false);
    expect(entrarAlUnicoEsperaOtroPedido({ code: "23505" })).toBe(false);
  });
});
