// Lo que el servicio escribe en su registro cuando algo falla (registro.ts): solo
// nombres, nunca lo que escribió una persona. La prueba con errores de verdad de
// la base, por la función, está en supabase/functions/servicio/pruebas/index.test.ts.

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resumenDelFallo } from "../registro.ts";

const ESCRITO = "QuispeHuaman@ejemplo.test";

/** Un error como los de postgres.js: su clase, su código y lo que la base dijo, en campos propios. */
function deLaBase(campos: Record<string, unknown>): Error {
  return Object.assign(new Error(String(campos["message"] ?? "falló")), { name: "PostgresError" }, campos);
}

describe("el resumen de un fallo", () => {
  it("de un error de la base escribe su clase, su código y dónde falló, nunca el mensaje ni el detalle", () => {
    const fallo = deLaBase({
      message: 'duplicate key value violates unique constraint "cuentas_correo_key"',
      code: "23505",
      detail: `Key (correo)=(${ESCRITO}) already exists.`,
      where: `SQL statement "insert ..." ${ESCRITO}`,
      schema_name: "identidad",
      table_name: "cuentas",
      constraint_name: "cuentas_correo_key",
    });
    assert.equal(resumenDelFallo(fallo), "PostgresError 23505 en identidad.cuentas restricción cuentas_correo_key");
  });

  it("lo que la comunidad anotaba con el mensaje ya no lo lleva", () => {
    const fallo = Object.assign(new Error("new row violates check constraint"), { code: "23514", detail: "Failing row contains (texto secreto, cuenta)" });
    assert.equal(resumenDelFallo(fallo), "Error 23514");
  });

  it("una columna sin tabla se escribe sola", () => {
    assert.equal(resumenDelFallo(deLaBase({ code: "23502", column_name: "correo" })), "PostgresError 23502 columna correo");
  });

  it("una pieza que no tiene forma de nombre no se escribe, aunque esté donde va un nombre", () => {
    const fallo = Object.assign(new Error(ESCRITO), { name: `Error ${ESCRITO}`, code: ESCRITO, table_name: "cuentas; drop", constraint_name: "" });
    assert.equal(resumenDelFallo(fallo), "Error");
    assert.equal(resumenDelFallo(Object.assign(new Error("x"), { code: 503 })), "Error");
  });

  it("sigue la causa, y se detiene aunque la causa se cite a sí misma", () => {
    const deAdentro = deLaBase({ message: `invalid input syntax for type uuid: "${ESCRITO}"`, code: "22P02" });
    assert.equal(resumenDelFallo(new Error(ESCRITO, { cause: deAdentro })), "Error (por PostgresError 22P02)");
    const enRonda: Error & { cause?: unknown } = Object.assign(new Error("ronda"), { code: "ronda" });
    enRonda.cause = enRonda;
    const resumen = resumenDelFallo(enRonda);
    assert.equal(resumen.split("(por ").length - 1, 4);
    assert.ok(!resumen.includes(ESCRITO));
  });

  it("lo que no es un error se anota por su tipo, sin su contenido", () => {
    assert.equal(resumenDelFallo(ESCRITO), "string");
    assert.equal(resumenDelFallo(undefined), "undefined");
    assert.equal(resumenDelFallo(null), "object");
    assert.equal(resumenDelFallo({ code: "ECONNRESET", message: ESCRITO }), "objeto ECONNRESET");
  });
});
