// RF-TAL-24: los catálogos del contador de visitas (R13, solicitud 2, T12). Plan:
// arquitectura/talento/rondas/r13-el-panel-del-equipo, fila I. Qué páginas se
// cuentan, de dónde llega una visita y qué navegador es un robot son datos con
// fecha, que cambia un administrador del repositorio: el código no los nombra.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const vigentes = async (tabla: string, columna: string) =>
  (
    await db.query<{ c: string }>(
      `select ${columna} as c from empleo.${tabla}
        where estado = 'activo' and vigente_desde <= now() and (vigente_hasta is null or now() < vigente_hasta)
        order by ${columna}`,
    )
  ).rows.map((f) => f.c);

/** El código de error de una sentencia, en una transacción que se deshace. */
async function errorEn(sql: string): Promise<string | null> {
  await db.exec("begin");
  try {
    return await codigoDeError(db, sql);
  } finally {
    await db.exec("rollback");
  }
}

/** Si algún patrón vigente de robot aparece en el navegador. */
const esRobot = async (navegador: string) =>
  (
    await db.query<{ r: boolean }>(
      `select exists (select 1 from empleo.patron_de_robot p
         where p.estado = 'activo' and p.vigente_desde <= now() and (p.vigente_hasta is null or now() < p.vigente_hasta)
           and strpos(lower($1), p.texto) > 0) as r`,
      [navegador],
    )
  ).rows[0]?.r;

describe("RF-TAL-24: los catálogos del contador", () => {
  it("RF-TAL-24: las páginas que se cuentan son las del panel de la maqueta, y «otra»", async () => {
    assert.sameMembers(await vigentes("tipo_de_pagina", "codigo"), [
      "aviso",
      "avisos",
      "cv",
      "otra",
      "para_negocios",
      "portada",
      "publicar_aviso",
    ]);
  });

  it("RF-TAL-29, RF-TAL-24: una visita al CV a toques se cuenta como «cv», no como otra página", async () => {
    await db.exec("begin");
    try {
      await db.query(
        `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, norma_fuente)
           values ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', 'America/Lima', 'zona de prueba')`,
      );
      await db.query(
        "select empleo.anotar_visita('XA', 'cv', 'directo', 'celular', 'Mozilla/5.0')",
      );
      const r = await db.query<{ tipo: string; n: number }>(
        `select tipo_de_pagina_codigo as tipo, entradas::int as n from control.visita_por_hora
          where pais_codigo = 'XA'`,
      );
      assert.deepEqual(r.rows, [{ tipo: "cv", n: 1 }]);
    } finally {
      await db.exec("rollback");
    }
  });

  it("RF-TAL-24: de dónde llegan: directo, WhatsApp, el cartel, buscadores, Facebook y otro sitio", async () => {
    assert.sameMembers(await vigentes("origen_de_visita", "codigo"), [
      "buscadores",
      "cartel",
      "directo",
      "facebook",
      "otro_sitio",
      "whatsapp",
    ]);
    const r = await db.query<{ codigo: string }>(
      "select codigo from empleo.origen_de_visita where 'wa.me' = any (dominios)",
    );
    assert.deepEqual(
      r.rows.map((f) => f.codigo),
      ["whatsapp"],
    );
    const cartel = await db.query<{ codigo: string }>(
      "select codigo from empleo.origen_de_visita where marca = 'cartel'",
    );
    assert.deepEqual(
      cartel.rows.map((f) => f.codigo),
      ["cartel"],
    );
  });

  it("RF-TAL-24: un buscador o un programa es robot; un celular, aunque su marca diga «bot», no", async () => {
    assert.isTrue(
      await esRobot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"),
    );
    assert.isTrue(
      await esRobot("Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/131.0 Safari/537.36"),
    );
    assert.isTrue(await esRobot("curl/8.5.0"));
    assert.isFalse(
      await esRobot(
        "Mozilla/5.0 (Linux; Android 14; SM-A155M) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36",
      ),
    );
    assert.isFalse(
      await esRobot(
        "Mozilla/5.0 (Linux; Android 13; CUBOT_X30 Build/TP1A) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36",
      ),
    );
  });

  it("RF-TAL-24: nada de los catálogos se borra; cambiar es cerrar su vigencia", async () => {
    for (const tabla of ["tipo_de_pagina", "origen_de_visita", "patron_de_robot"]) {
      assert.isNotNull(await errorEn(`delete from empleo.${tabla}`), tabla);
    }
  });

  it("RF-TAL-24: un patrón de robot se busca en minúsculas, y una vigencia no termina antes de empezar", async () => {
    assert.isNotNull(
      await errorEn(
        "insert into empleo.patron_de_robot (texto, vigente_desde) values ('Bot/', now())",
      ),
    );
    assert.isNotNull(
      await errorEn(
        "insert into empleo.tipo_de_pagina (codigo, clave_de_texto, orden, vigente_desde, vigente_hasta) values ('prueba', 'x.y', 9, now(), now() - interval '1 day')",
      ),
    );
  });
});
