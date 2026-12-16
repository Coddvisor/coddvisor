// Revisión de base de T15 (R13): empleo.cifras_de_talento y su apertura sin
// negocio. Cada prueba es un hallazgo y falla mientras siga abierto.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, comoSuperusuario } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  equipo,
  negocioNuevo,
  postulacionCon,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let revisa: Equipo;
let cifras: Equipo;
const ZONA = "America/Lima";

interface Cifras {
  serie: { inicio: string; postulaciones: number }[];
  avisosAbiertos: number;
}

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  revisa = await equipo(db);
  cifras = await equipo(db, "solo_cifras");
});
afterAll(async () => {
  await db.close();
});

async function hoyMenos(n: number): Promise<string> {
  await comoSuperusuario(db);
  const r = await db.query<{ d: string }>(
    "select ((pg_catalog.now() at time zone $1)::date - $2::int)::text as d",
    [ZONA, n],
  );
  return r.rows[0]?.d as string;
}

function pedir(desde: string, hasta: string, unidad: "dia" | "hora" = "dia"): Promise<Cifras> {
  return enEquipo(db, cifras, async () => {
    const r = await db.query<{ c: Cifras }>(
      "select empleo.cifras_de_talento('XA', $1::date, $2::date, $3) as c",
      [desde, hasta, unidad],
    );
    return r.rows[0]?.c as Cifras;
  });
}

const sumaDe = (c: Cifras) => c.serie.reduce((s, p) => s + p.postulaciones, 0);

describe("RF-TAL-24: revisión de T15, los conteos siguen BD-18 (inactivo no cuenta en los reportes)", () => {
  it("RF-TAL-24, BD-18: un aviso público inactivo no cuenta entre los avisos abiertos", async () => {
    const hoy = await hoyMenos(0);
    const g = await negocioNuevo(db);
    const aviso = await avisoVisible(db, g, revisa);
    const antes = await pedir(hoy, hoy);
    await comoSuperusuario(db);
    await db.query("update empleo.aviso_publicado set estado = 'inactivo' where id = $1", [aviso]);
    const despues = await pedir(hoy, hoy);
    assert.equal(despues.avisosAbiertos, antes.avisosAbiertos - 1);
  });

  it("RF-TAL-24, BD-18: una postulación inactiva no cuenta en la serie", async () => {
    const hoy = await hoyMenos(0);
    const caso = await postulacionCon(db, revisa, null);
    const antes = sumaDe(await pedir(hoy, hoy));
    await comoSuperusuario(db);
    await db.query("update empleo.postulacion set estado = 'inactivo' where id = $1", [caso.id]);
    assert.equal(sumaDe(await pedir(hoy, hoy)), antes - 1);
  });
});

describe("RF-TAL-24: revisión de T15, el plan de la consulta", () => {
  it("RF-TAL-24, decisión 5: pedir un año por día no cuesta mucho más que un mes, con las mismas postulaciones", async () => {
    // 20.000 postulaciones en los últimos 28 días: el mes y el año leen las mismas filas.
    const caso = await postulacionCon(db, revisa, null);
    await comoSuperusuario(db);
    await db.query(
      `insert into empleo.postulacion (id, cuenta_id, aviso_publicado_id, opcion_publicada_id, numero_de_version_del_aviso,
         consentimiento_version, tiene_la_edad_minima, situacion, enviada_en, vence_en)
       select gen_random_uuid(), null, p.aviso_publicado_id, p.opcion_publicada_id, p.numero_de_version_del_aviso,
              p.consentimiento_version, true, 'enviada', now() - g * interval '2 minutes',
              now() - g * interval '2 minutes' + interval '10 days'
         from empleo.postulacion p, generate_series(1, 20000) g where p.id = $1`,
      [caso.id],
    );
    await db.exec("analyze empleo.postulacion");
    const hoy = await hoyMenos(0);
    const mes = await hoyMenos(30);
    const anio = await hoyMenos(366);
    const medir = async (desde: string) => {
      let mejor = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 2; i++) {
        const t = performance.now();
        await pedir(desde, hoy);
        mejor = Math.min(mejor, performance.now() - t);
      }
      return mejor;
    };
    const tMes = await medir(mes);
    const tAnio = await medir(anio);
    // Con una suma por período (group by) el año cuesta casi lo mismo; con una
    // subconsulta por período sobre la CTE entera, crece con cada período.
    assert.isBelow(
      tAnio / tMes,
      3,
      `un año (367 períodos) tardó ${tAnio.toFixed(0)} ms y un mes (31), ${tMes.toFixed(0)} ms`,
    );
  }, 120_000);
});

describe("RF-TAL-24: revisión de T15, la cuarta apertura sin negocio, a la vista", () => {
  it("BD-14, 06: el comentario de nucleo.abrir_puerta_sin_negocio nombra las cifras del equipo", async () => {
    // Lo que dice 02-base-de-datos.md lo revisa herramientas/aperturas-sin-negocio.test.ts:
    // está fuera de este paquete, y su memoria no lo vería cambiar.
    await comoSuperusuario(db);
    const c = (
      await db.query<{ c: string }>(
        "select obj_description('nucleo.abrir_puerta_sin_negocio(text)'::regprocedure, 'pg_proc') as c",
      )
    ).rows[0]?.c;
    assert.match(c ?? "", /cifras/, "el comentario sigue diciendo retirar, olvidar y anonimizar");
  });
});
