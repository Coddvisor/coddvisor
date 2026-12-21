// RNF-DIS-03: los cinco fallos de la base que se pueden repetir, dichos en un
// solo lugar. Dos pedidos se cruzaron (40P01, 40001), un candado no esperó
// (55P03), la base cortó la consulta por su tope (57014) o el pedido esperó
// demasiado una conexión libre (QUEUE_TIMEOUT). En los cinco la base no aplicó
// el paso, y repetirlo no hace daño.
//
// El error llega directo (postgres.js en las rutas de la app), envuelto por
// Drizzle (DrizzleQueryError, en las consultas de Better Auth) o envuelto
// además por Better Auth (APIError, al leer la sesión): tres niveles. Ninguno
// de los dos envoltorios trae el código: se lee en cada nivel.
//
// Que la lista no se repita en otro módulo lo revisa
// herramientas/fallos-de-la-base-en-un-lugar.test.ts, que corre siempre.
import { BASE_ERROR_CODES } from "@better-auth/core/error";
import { APIError } from "better-auth/api";
import { DrizzleQueryError } from "drizzle-orm/errors";
import { describe, expect, it } from "vitest";
import { seRepite } from "../servidor/fallos-de-la-base.ts";
import { resumenDelFallo } from "../servidor/registro.ts";

const CINCO = ["40P01", "40001", "55P03", "57014", "QUEUE_TIMEOUT"] as const;

/** Un error de la base, como lo da postgres.js: con su código y un mensaje que trae datos. */
const deLaBase = (code: string) =>
  Object.assign(new Error(`${code}: select ... where correo = 'ana@correo.pe'`), { code });
const deDrizzle = (causa: unknown) =>
  new DrizzleQueryError("select ...", ["ana@correo.pe"], causa as Error);
const deBetterAuth = (causa: unknown) =>
  APIError.from("INTERNAL_SERVER_ERROR", BASE_ERROR_CODES.FAILED_TO_GET_SESSION, { cause: causa });
/** Un envoltorio sin código, como los de arriba. */
const envuelto = (causa: unknown) => new Error("otro envoltorio", { cause: causa });

describe("RNF-DIS-03: seRepite reconoce los cinco fallos que se pueden repetir", () => {
  it.each(CINCO)("RNF-DIS-03: %s directo, como lo da postgres.js", (code) => {
    expect(seRepite(deLaBase(code))).toBe(true);
    // También un objeto suelto con su código, como lo arman algunas pruebas.
    expect(seRepite({ code })).toBe(true);
  });

  it.each(CINCO)("RNF-DIS-03: %s envuelto por Drizzle (2 niveles)", (code) => {
    expect(seRepite(deDrizzle(deLaBase(code)))).toBe(true);
  });

  it.each(CINCO)("RNF-DIS-03: %s envuelto por Better Auth sobre Drizzle (3 niveles)", (code) => {
    expect(seRepite(deBetterAuth(deDrizzle(deLaBase(code))))).toBe(true);
  });

  it.each(CINCO)("RNF-DIS-03: %s envuelto solo por Better Auth (2 niveles)", (code) => {
    expect(seRepite(deBetterAuth(deLaBase(code)))).toBe(true);
  });

  it("RNF-DIS-03: un 57014 en el cuarto nivel se reconoce", () => {
    expect(seRepite(envuelto(deBetterAuth(deDrizzle(deLaBase("57014")))))).toBe(true);
  });
});

describe("RNF-DIS-03: seRepite no reconoce lo que no se sabe si se guardó", () => {
  it("RNF-DIS-03: una unicidad (23505) no se repite", () => {
    expect(seRepite(deLaBase("23505"))).toBe(false);
    expect(seRepite(deBetterAuth(deDrizzle(deLaBase("23505"))))).toBe(false);
  });

  it("RNF-DIS-03: una conexión que se cerró a mitad (CONNECTION_CLOSED) no se repite: no se sabe si se confirmó", () => {
    expect(seRepite(deLaBase("CONNECTION_CLOSED"))).toBe(false);
    expect(seRepite(deDrizzle(deLaBase("CONNECTION_CLOSED")))).toBe(false);
  });

  it("RNF-DIS-03: un 57014 a más de 4 niveles no se reconoce", () => {
    expect(seRepite(envuelto(envuelto(deBetterAuth(deDrizzle(deLaBase("57014"))))))).toBe(false);
  });

  it("RNF-DIS-03: un código de un módulo (CV055, CV041) no es de esta lista", () => {
    expect(seRepite(deLaBase("CV055"))).toBe(false);
    expect(seRepite(deLaBase("CV041"))).toBe(false);
  });

  it("RNF-DIS-03: lo que no es un error, o un error sin código, no se repite", () => {
    expect(seRepite(undefined)).toBe(false);
    expect(seRepite(null)).toBe(false);
    expect(seRepite("57014")).toBe(false);
    expect(seRepite(new Error("57014"))).toBe(false);
    expect(seRepite({ code: 57014 })).toBe(false);
  });

  it("RNF-DIS-03: una cadena de causas circular termina y no se repite", () => {
    const a = new Error("a") as Error & { cause?: unknown };
    const b = new Error("b", { cause: a });
    a.cause = b;
    expect(seRepite(a)).toBe(false);
  });
});

describe("RNF-DIS-03: resumenDelFallo termina con cualquier cadena de causas", () => {
  it("RNF-DIS-03: una cadena circular se corta y no deja al pedido sin respuesta", () => {
    const a = Object.assign(new Error("a"), { code: "57014" }) as Error & { cause?: unknown };
    a.cause = new Error("b", { cause: a });
    const linea = resumenDelFallo(a);
    expect(linea.startsWith("Error 57014 (por Error (por Error 57014")).toBe(true);
    expect(linea).toContain("…");
  });

  it("RNF-DIS-03: una cadena corta sale entera, sin el mensaje", () => {
    expect(resumenDelFallo(deBetterAuth(deDrizzle(deLaBase("57014"))))).toBe(
      "APIError (por Error (por Error 57014))",
    );
  });
});
