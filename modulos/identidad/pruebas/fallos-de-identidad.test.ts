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
import { texto } from "@coddvisor/textos";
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

  it("RNF-DIS-03: lo propio de identidad sigue en 503: CV041 (falta un dato con fecha) y CV055", () => {
    for (const code of ["CV041", "CV055"])
      expect(falloDeIdentidad({ code }), code).toEqual({
        status: 503,
        clave: "identidad.errores.intente_de_nuevo",
      });
  });
});

describe("RF-NEG-15: lo que la base dice de la app de códigos no es un 500", () => {
  it.each([
    ["CV360", 403, "app_que_falta"],
    ["CV361", 403, "app_en_espera"],
    ["CV362", 403, "app_en_un_caso"],
    ["CV363", 403, "falta_probar_quien_es"],
    ["CV364", 409, "app_ya_vale"],
    ["CV365", 409, "app_cambio"],
    ["CV366", 403, "app_sin_confirmar"],
    ["CV367", 403, "es_lo_propio"],
    ["CV368", 409, "invitacion_en_pausa"],
    ["CV369", 409, "caso_ya_resuelto"],
  ])(
    "RF-NEG-15, EX-04: %s responde %i, con una frase que se entiende sola",
    (code, status, fin) => {
      const clave = `identidad.errores.${fin}`;
      expect(falloDeIdentidad({ code })).toEqual({ status, clave });
      // Quien la muestre sin el dato no deja un hueco a la vista.
      expect(texto(clave)).not.toMatch(/[{}]/);
    },
  );

  it("RF-NEG-15, EX-19: la espera (CV361) dice desde cuándo, en el detalle", () => {
    expect(falloDeIdentidad({ code: "CV361", detail: "2027-01-20T15:00:00Z" })).toEqual({
      status: 403,
      clave: "identidad.errores.app_en_espera",
      detalle: ["2027-01-20T15:00:00Z"],
    });
  });

  it("RF-NEG-15: la espera sin fecha todavía (quien recién puede dar accesos) no manda un detalle vacío", () => {
    expect(falloDeIdentidad({ code: "CV361", detail: "" })).toEqual({
      status: 403,
      clave: "identidad.errores.app_en_espera",
    });
  });

  it("RF-NEG-15: el detalle de otro error de la base no sale", () => {
    expect(falloDeIdentidad({ code: "CV360", detail: "interno" })).not.toHaveProperty("detalle");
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
