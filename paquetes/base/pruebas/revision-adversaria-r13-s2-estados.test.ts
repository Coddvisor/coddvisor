// Revisión adversaria de R13, solicitud 2 (RF-TAL-24): estados que no deberían
// existir en el contador y en las cifras. Cada prueba falla mientras el
// hallazgo siga abierto.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  baseMigrada,
  codigoDeError,
  comoRol,
  comoSuperusuario,
  enTransaccion,
  MIGRADOR,
} from "./apoyo.ts";
import { type Equipo, enEquipo, equipo, postulacionCon, sembrarTalento } from "./talento.ts";

let db: PGlite;
let revisa: Equipo;
let cifras: Equipo;

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  revisa = await equipo(db);
  cifras = await equipo(db, "solo_cifras");
});
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-24: el catálogo de orígenes", () => {
  it("un subdominio de un dominio de otro origen no entra (los subdominios cuentan: sería de dos orígenes)", async () => {
    // facebook.com ya es de «facebook» y «también cuentan sus subdominios»:
    // l.facebook.com en otro origen hace que el mismo referente sea de los dos,
    // y la ruta elige con find() sobre una consulta sin orden.
    const r = await enTransaccion(db, async () => {
      await comoRol(db, MIGRADOR);
      return codigoDeError(
        db,
        `insert into empleo.origen_de_visita (codigo, clave_de_texto, orden, dominios, vigente_desde)
           values ('facebook_enlaces', 'x.y', 7, '{l.facebook.com}', now())`,
      );
    });
    assert.equal(r, "23P01", "entró l.facebook.com en un segundo origen");
  });

  it("cerrar el origen sin enlace sin abrir otro no deja el catálogo sin él", async () => {
    // Sin un origen sin_enlace vigente, origenDeLaVisita devuelve undefined y
    // toda visita directa se pierde en silencio.
    const r = await enTransaccion(db, async () => {
      await comoRol(db, MIGRADOR);
      const error = await codigoDeError(
        db,
        "update empleo.origen_de_visita set vigente_hasta = now() where codigo = 'directo' and vigente_hasta is null",
      );
      const quedan = await db.query<{ n: number }>(
        `select count(*)::int as n from empleo.origen_de_visita
          where forma_de_reconocer = 'sin_enlace' and estado = 'activo'
            and vigente_desde <= now() and (vigente_hasta is null or now() < vigente_hasta)`,
      );
      return { error, quedan: quedan.rows[0]?.n };
    });
    assert.isTrue(
      r.error !== null || r.quedan === 1,
      "el catálogo quedó sin origen sin enlace vigente",
    );
  });
});

describe("RF-TAL-24: la zona del país se consulta con la fecha del país", () => {
  it("anotar_visita usa la zona vigente en la fecha del país, no en la fecha de UTC", async () => {
    // nucleo.parametro_legal.vigente_desde es «el primer día en que rige, en la
    // fecha del país». La puerta lo busca con (now() at time zone 'UTC')::date.
    // Se arma un país cuya fecha, con su zona vieja y con la nueva, es otra que
    // la de UTC, para que la prueba no dependa de la hora en que corre.
    const r = await enTransaccion(db, async () => {
      const h = (
        await db.query<{ h: number }>(
          "select extract(hour from now() at time zone 'UTC')::int as h",
        )
      ).rows[0]?.h as number;
      // Antes de las 11 UTC: zonas detrás (UTC-12 y UTC-11), el país sigue en el día
      // anterior a UTC y la zona nueva, que rige desde la fecha de UTC, aún no rige.
      // Desde las 11 UTC: zonas delante (UTC+14 y UTC+13), el país ya está en el día
      // siguiente, y la zona nueva, que rige desde ese día, ya rige.
      const atras = h < 11;
      const vieja = atras ? "Etc/GMT+12" : "Etc/GMT-14";
      const nueva = atras ? "Etc/GMT+11" : "Etc/GMT-13";
      const desdeNueva = atras ? "0" : "1";
      const esperada = atras ? vieja : nueva;
      await db.query(
        `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, norma_fuente) values
           ('XB', 'pais.zona_horaria', '2000-01-01', 'texto', $1, 'prueba'),
           ('XB', 'pais.zona_horaria', (now() at time zone 'UTC')::date + $3::int, 'texto', $2, 'prueba')`,
        [vieja, nueva, desdeNueva],
      );
      await comoRol(db, "coddvisor_app");
      await db.query(
        "select empleo.anotar_visita('XB', 'avisos', 'directo', 'celular', 'Mozilla/5.0 (Linux; Android 14) Mobile')",
      );
      await comoSuperusuario(db);
      const fila = (
        await db.query<{ dia: string; hora: number; dia_e: string; hora_e: number }>(
          `select v.fecha_local::text as dia, v.hora::int as hora,
                  (now() at time zone $1)::date::text as dia_e,
                  extract(hour from now() at time zone $1)::int as hora_e
             from control.visita_por_hora v where v.pais_codigo = 'XB'`,
          [esperada],
        )
      ).rows[0];
      return { fila, esperada };
    });
    assert.isDefined(r.fila);
    assert.deepEqual(
      { dia: r.fila?.dia, hora: r.fila?.hora },
      { dia: r.fila?.dia_e, hora: r.fila?.hora_e },
      `la visita no quedó en la hora de la zona vigente en la fecha del país (${r.esperada})`,
    );
  });

  it("cifras_de_talento cuenta un día pasado con la zona de ese día, no con la de hoy", async () => {
    // «Se consultan con la fecha del hecho, nunca con hoy» (nucleo.parametro_legal).
    // Una postulación a las 22:00 de Lima del día D es del día D; si después la
    // zona del país cambia, las visitas de D ya quedaron anotadas con la zona
    // vieja, y la postulación pasa a otro día: la serie de D deja de cuadrar.
    await comoSuperusuario(db);
    const d = (
      await db.query<{ d: string }>(
        "select ((now() at time zone 'America/Lima')::date - 5)::text as d",
      )
    ).rows[0]?.d as string;
    const caso = await postulacionCon(db, revisa, null);
    await comoSuperusuario(db);
    await db.query(
      `update empleo.postulacion
          set enviada_en = ($2::date + time '22:00') at time zone 'America/Lima',
              vence_en = (($2::date + time '22:00') at time zone 'America/Lima') + interval '7 days'
        where id = $1`,
      [caso.id, d],
    );
    // La visita del mismo instante, como la anotó la puerta con la zona de entonces.
    await db.query(
      `insert into control.visita_por_hora (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas)
         values ('XA', $1::date, 22, 'avisos', 'directo', 'celular', 1)`,
      [d],
    );
    // Dos días después, el país cambia de zona.
    await db.query(
      `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, norma_fuente)
         values ('XA', 'pais.zona_horaria', $1::date + 2, 'texto', 'UTC', 'prueba')`,
      [d],
    );
    const c = await enEquipo(db, cifras, async () => {
      const r = await db.query<{
        c: { serie: { inicio: string; visitas: number; postulaciones: number }[] };
      }>("select empleo.cifras_de_talento('XA', $1::date, $1::date, 'dia') as c", [d]);
      return r.rows[0]?.c;
    });
    assert.deepEqual(
      c?.serie.map((p) => ({ v: p.visitas, p: p.postulaciones })),
      [{ v: 1, p: 1 }],
      "la visita y la postulación del mismo instante no caen en el mismo día",
    );
  });
});
