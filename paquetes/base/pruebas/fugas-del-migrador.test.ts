// Revisión adversaria de R9 s4 (fugas). Esta prueba FALLA hoy: demuestra que el
// migrador repite en su mensaje (que va al registro PÚBLICO de GitHub) un valor
// de una fila cuando el error de la base trae ese valor en su primera línea.
import { assert, describe, it } from "vitest";
import { migrar } from "../migrar.ts";
import {
  baseSinMigrar,
  candadoDe,
  conjuntoPequeno,
  ejecutorDePGlite,
  REGISTRO,
} from "./migrar-apoyo.ts";

const CORREO = "ana.secreta@example.com";

describe("fuga: el migrador no repite un valor de una fila de la base", () => {
  it("una migración que convierte el tipo de una columna con correos no deja el correo en el mensaje", async () => {
    const db = await baseSinMigrar();
    const ejecutor = ejecutorDePGlite(db);
    const base = [
      ...conjuntoPequeno(),
      {
        nombre: "20270101120000_contacto.sql",
        sql: "create table control.contacto (correo text not null);",
      },
    ];
    await migrar({
      migraciones: base,
      candado: candadoDe(base),
      ejecutor,
      migracionDelRegistro: REGISTRO,
      informar: () => {},
    });
    await db.exec(`insert into control.contacto (correo) values ('${CORREO}')`);

    const conCambio = [
      ...base,
      {
        nombre: "20270101130000_cambia_tipo.sql",
        sql: "alter table control.contacto alter column correo type integer using correo::integer;",
      },
    ];
    let mensaje = "";
    try {
      await migrar({
        migraciones: conCambio,
        candado: candadoDe(conCambio),
        ejecutor,
        migracionDelRegistro: REGISTRO,
        informar: () => {},
      });
    } catch (e) {
      mensaje = (e as Error).message;
    }
    assert.notStrictEqual(mensaje, "", "debió fallar la migración");
    assert.notInclude(mensaje, CORREO, "el mensaje público trae el correo de una fila");
  });
});
