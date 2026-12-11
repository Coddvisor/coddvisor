// Revisión adversaria (fugas) de R13, solicitud 2: el contador y las cifras.
// Cada prueba falla mientras la fuga siga abierta. PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  enNegocio,
  equipo,
  leer,
  negocioNuevo,
  personaConPerfil,
  postularComo,
  responder,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
const NAVEGADOR =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-24: revisión de la solicitud 2, el contador no guarda el instante de una visita", () => {
  it("RF-TAL-24, decisión 1: una visita sola no deja su instante en creado_en ni en actualizado_en", async () => {
    // Una combinación que nadie más usa en esta base: la primera y la última
    // visita de la hora son la misma, y su instante queda al microsegundo.
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    await db.query("select empleo.anotar_visita('XA', 'publicar_aviso', 'cartel', 'tableta', $1)", [
      NAVEGADOR,
    ]);
    await db.exec("commit");
    await comoSuperusuario(db);
    const r = await db.query<{ creado: string; actualizado: string; truncado: string }>(
      `select creado_en::text as creado, actualizado_en::text as actualizado,
              date_trunc('hour', creado_en)::text as truncado
         from control.visita_por_hora
        where tipo_de_pagina_codigo = 'publicar_aviso' and origen_codigo = 'cartel' and equipo = 'tableta'`,
    );
    const f = r.rows[0];
    assert.isDefined(f);
    // Se cruza con el registro del servidor (hora del POST /api/talento/visitas
    // e IP) y dice qué IP llegó por el cartel, a qué página y desde qué equipo.
    assert.equal(f?.creado, f?.truncado, `creado_en guarda ${f?.creado}: el instante de la visita`);
    assert.equal(f?.actualizado, f?.truncado, `actualizado_en guarda ${f?.actualizado}`);
  });
});

describe("RF-TAL-24: revisión de la solicitud 2, las cifras y el sistema del rol (hueco anotado en 20261218090000_acceso_entre_sistemas.sql)", () => {
  // Falla esperada: identidad.equipo_puede no mira el sistema todavía. Es el
  // hueco ya anotado del acceso entre sistemas (RF-NEG-12); se cierra allí.
  it.fails("RF-TAL-24, RF-NEG-12: una persona del equipo de otro sistema, con un rol que ve «cifras» allí, no recibe las de Talento", async () => {
    await comoSuperusuario(db);
    // Un rol del sistema de gestión con su propia parte «cifras», como podría
    // traerlo una migración para el panel de ese sistema.
    await db.exec("begin");
    await db.exec(
      `insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema)
         values ('cifras_del_sistema', 'x', 9, now() - interval '2 hours', 'sistema');
       insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde)
         values ('cifras_del_sistema', 'cifras', now() - interval '2 hours');`,
    );
    await db.exec("commit");
    const deOtroSistema: Equipo = await equipo(db, "cifras_del_sistema", true, "sistema");
    const codigo = await enEquipo(db, deOtroSistema, () =>
      codigoDeError(db, "select empleo.cifras_de_talento('XA', current_date, current_date, 'dia')"),
    );
    assert.equal(codigo, "CV052", "recibió las cifras de Talento sin tener un rol de Talento");
  });
});
