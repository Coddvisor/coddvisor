// Revisión adversaria de R9 s4. FALLA hoy: postgres.js toma el servidor de
// «?host=» de la cadena antes que el de su parte de servidor, y la regla del
// ensayo (solo una base de esta computadora) lee solo la parte de servidor.
import { assert, describe, it } from "vitest";
import { conexionDeTalento } from "../src/conexion-de-talento.ts";

describe("conexion: el ensayo solo vale con una base de esta computadora", () => {
  it("una cadena con ?host= hacia afuera no pasa como de esta computadora", () => {
    const afuera =
      "postgresql://postgres:x@localhost:5432/postgres?host=db.abcdefghijklmnopqrst.supabase.co";
    assert.throws(
      () => conexionDeTalento({ TALENTO_MIGRAR_CONEXION: afuera }, true),
      /esta computadora|no es una cadena|parámetro que cambia a dónde se conecta/,
    );
  });
});
