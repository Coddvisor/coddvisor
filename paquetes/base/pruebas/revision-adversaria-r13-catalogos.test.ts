// Revisión de T12 (RF-TAL-24): pruebas de los hallazgos de revisor-de-base
// sobre 20261218100000_catalogos_del_contador.sql. Cada una fallaba con la
// primera versión de la migración. Un pedido sin navegador no es un texto del
// catálogo: lo prueba contador.test.ts, con la puerta (T13). Los cambios los hace el migrador, como una migración
// futura: un catálogo solo lo cambia una migración.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion, MIGRADOR } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

/** El código de error de una sentencia como el migrador, en una transacción que se deshace. */
const comoMigracion = (sql: string) =>
  enTransaccion(db, async () => {
    await comoRol(db, MIGRADOR);
    return codigoDeError(db, sql);
  });

/** Si algún patrón vigente aparece en el navegador, como lo busca la prueba de T12. */
const esRobot = async (navegador: string) =>
  (
    await db.query<{ r: boolean }>(
      `select exists (select 1 from empleo.patron_de_robot p
         where p.estado = 'activo' and p.vigente_desde <= now() and (p.vigente_hasta is null or now() < p.vigente_hasta)
           and strpos(lower($1), p.texto) > 0) as r`,
      [navegador],
    )
  ).rows[0]?.r;

describe("RF-TAL-24: revisión de T12, el arreglo dominios y su regla", () => {
  it("un dominio vacío no entra (con dominio '' todo host con punto sería de ese origen)", async () => {
    assert.isNotNull(
      await comoMigracion(
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, vigente_desde)
           values ('prueba', 'x.y', 9, '{""}', now())`,
      ),
    );
  });

  it("un elemento nulo no entra (array_to_string se lo salta)", async () => {
    assert.isNotNull(
      await comoMigracion(
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, vigente_desde)
           values ('prueba', 'x.y', 9, array['wa.me', null]::text[], now())`,
      ),
    );
  });

  it("un elemento con espacio no entra (la regla lo lee como dos dominios)", async () => {
    assert.isNotNull(
      await comoMigracion(
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, vigente_desde)
           values ('prueba', 'x.y', 9, array['wa.me whatsapp.com'], now())`,
      ),
    );
  });

  it("un dominio sin punto (un dominio de primer nivel) no entra: 'com' se tragaría todo .com", async () => {
    assert.isNotNull(
      await comoMigracion(
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, vigente_desde)
           values ('prueba', 'x.y', 9, '{com}', now())`,
      ),
    );
  });

  it("un dominio con «www.» no entra, como dice su comentario", async () => {
    assert.isNotNull(
      await comoMigracion(
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, vigente_desde)
           values ('prueba', 'x.y', 9, '{www.facebook.com}', now())`,
      ),
    );
  });

  it("un dominio no es de dos orígenes a la vez: si no, no se sabría de cuál es", async () => {
    assert.isNotNull(
      await comoMigracion(
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, vigente_desde)
           values ('prueba', 'x.y', 2, '{google.com}', now())`,
      ),
    );
  });
});

describe("RF-TAL-24: revisión de T12, las vigencias", () => {
  it("cambiar los dominios de un origen es cerrar su vigencia y abrir otra con el mismo código", async () => {
    // Lo que promete el comentario de la migración. Con la clave (codigo) choca: 23505.
    const r = await enTransaccion(db, async () => {
      await comoRol(db, MIGRADOR);
      await db.query(
        "update empleo.origen_de_visita set vigente_hasta = now() where codigo = 'whatsapp' and vigente_hasta is null",
      );
      return codigoDeError(
        db,
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, vigente_desde)
           values ('whatsapp', 'talento.equipo.origenes.whatsapp', 2, '{wa.me,whatsapp.com,com.whatsapp}', now())`,
      );
    });
    assert.isNull(r, `abrir la vigencia nueva falló con ${r}`);
  });

  it("un patrón no tiene dos vigencias que se cruzan (cerrar una dejaría la otra viva)", async () => {
    assert.isNotNull(
      await comoMigracion(
        "insert into empleo.patron_de_robot (texto, vigente_desde) values ('bot/', timestamptz '2026-12-05 00:00:00+00')",
      ),
    );
  });
});

describe("RF-TAL-24: revisión de T12, lo que el código tendría que nombrar", () => {
  it("directo y otro sitio se distinguen por cómo se reconocen, y hay uno de cada uno", async () => {
    const r = await db.query<{ se: string; n: number }>(
      `select forma_de_reconocer as se, count(*)::int as n from empleo.origen_de_visita
        where estado = 'activo' and cardinality(dominios) = 0 and marca is null
          and vigente_desde <= now() and (vigente_hasta is null or now() < vigente_hasta)
        group by forma_de_reconocer order by forma_de_reconocer`,
    );
    assert.deepEqual(r.rows, [
      { se: "el_resto", n: 1 },
      { se: "sin_enlace", n: 1 },
    ]);
    assert.isNotNull(
      await comoMigracion(
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, forma_de_reconocer, vigente_desde)
           values ('prueba', 'x.y', 9, 'sin_enlace', now())`,
      ),
      "entró un segundo origen sin enlace",
    );
  });
});

describe("RF-TAL-24: revisión de T12, robots que la lista deja pasar", () => {
  const robots: Array<[string, string]> = [
    [
      "AdsBot de Google para celular (ejecuta JavaScript)",
      "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; AdsBot-Google-Mobile; +http://www.google.com/mobile/adsbot.html)",
    ],
    [
      "La herramienta de inspección de Google (ejecuta JavaScript)",
      "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0;)",
    ],
    [
      "Storebot de Google (ejecuta JavaScript)",
      "Mozilla/5.0 (X11; Linux x86_64; Storebot-Google/1.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    ],
    [
      "DuckDuckBot-Https",
      "Mozilla/5.0 (compatible; DuckDuckBot-Https/1.1; https://duckduckgo.com/duckduckbot)",
    ],
    ["Telegram", "TelegramBot (like TwitterBot)"],
    ["Slack", "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)"],
    ["Python urllib", "Python-urllib/3.12"],
    ["axios", "axios/1.7.2"],
    ["node-fetch", "node-fetch/1.0 (+https://github.com/bitinn/node-fetch)"],
    ["Scrapy", "Scrapy/2.11.2 (+https://scrapy.org)"],
    ["Postman", "PostmanRuntime/7.39.0"],
  ];
  for (const [nombre, navegador] of robots) {
    it(`${nombre} es robot`, async () => {
      assert.isTrue(await esRobot(navegador), navegador);
    });
  }
});
