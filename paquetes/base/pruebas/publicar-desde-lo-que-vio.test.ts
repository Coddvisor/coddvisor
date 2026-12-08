// Publicar desde lo que vio la persona (RF-TAL-04), lo que encontró la
// revisión de base de 20261214090000: repetir un op_id ya hecho no le
// responde a quien ya no puede publicar (RF-TAL-18), y una situación vacía
// es el mismo error que una que no llegó. Corre con PGlite (PostgreSQL 17)
// y cambia a coddvisor_app para todo lo que hace la aplicación.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enNegocio,
  equipo,
  integrante,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
});
afterAll(async () => {
  await db.close();
});

const OPCIONES = JSON.stringify([
  { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
]);

describe("empleo: publicar desde lo que vio la persona", () => {
  it("RF-TAL-18: repetir el op_id de una publicación no le responde a quien no puede publicar en el local", async () => {
    const g = await negocioNuevo(db);
    const x = crypto.randomUUID();
    const op = crypto.randomUUID();
    await enNegocio(db, g, async () => {
      await db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'activo_y_habido', false, 'prueba', clock_timestamp())",
      );
      await db.query(
        "select empleo.guardar_aviso($1, $2, $3, 'cocina', 'Ayudante de cocina', 'Tareas', false, $4::jsonb, null)",
        [crypto.randomUUID(), x, g.local, OPCIONES],
      );
      await db.query("select empleo.publicar_aviso($1, $2, 'borrador')", [op, x]);
    });
    // Un vendedor del mismo negocio no publica avisos: repetir el pedido de la
    // dueña no le dice cómo quedó el aviso.
    const vendedor = await integrante(db, g, "vendedor");
    const codigo = await enNegocio(
      db,
      g,
      () => codigoDeError(db, "select empleo.publicar_aviso($1, $2, 'borrador')", [op, x]),
      vendedor,
    );
    assert.strictEqual(codigo, "CV044");
  });

  it("RF-TAL-04: publicar desde una situación vacía es el mismo error que sin situación, no un «ya cambió»", async () => {
    const g = await negocioNuevo(db);
    const x = await avisoVisible(db, g, t);
    const codigo = await enNegocio(db, g, () =>
      codigoDeError(db, "select empleo.publicar_aviso($1, $2, '')", [crypto.randomUUID(), x]),
    );
    assert.strictEqual(codigo, "22004");
  });
});
