// RF-TAL-17 y BD-03 (R10, T13): reportar un aviso no deja marca en lo que lee
// el negocio. Una clave foránea traba la fila a la que apunta, y Postgres
// anota en ella qué transacción la trabó (su xmax): quien lee el aviso vería
// cuándo alguien lo reportó. Por eso el reporte no lleva claves hacia el aviso,
// su cara pública, sus versiones ni los motivos: la puerta ya los valida.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  equipo,
  type Negocio,
  negocioNuevo,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let t: Equipo;
let g: Negocio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  t = await equipo(db);
  g = await negocioNuevo(db);
}, 120_000);
afterAll(async () => {
  await db.close();
});

/** El xmax de cada fila que lee el negocio y que un reporte tocaría: aviso, su cara, sus versiones y su motivo. */
async function marcas(aviso: string, motivo: string): Promise<string[]> {
  const r = await db.query<{ donde: string; marca: string }>(
    `select 'aviso' as donde, xmax::text as marca from empleo.aviso where id = $1
     union all select 'cara', xmax::text from empleo.aviso_publicado where id = $1
     union all select 'version', string_agg(xmax::text, ',' order by numero) from empleo.aviso_version where aviso_id = $1
     union all select 'motivo', xmax::text from empleo.motivo_de_reporte where codigo = $2
     order by 1`,
    [aviso, motivo],
  );
  return r.rows.map((f) => `${f.donde}=${f.marca}`);
}

describe("RF-TAL-17: un reporte no deja marca en lo que lee el negocio", () => {
  it("RF-TAL-17: reportar un aviso no cambia el xmax del aviso, de su cara, de sus versiones ni del motivo", async () => {
    const aviso = await avisoVisible(db, g, t);
    const motivo = (
      await db.query<{ codigo: string }>(
        "select codigo from empleo.motivo_de_reporte where estado = 'activo' order by codigo limit 1",
      )
    ).rows[0]?.codigo as string;
    const antes = await marcas(aviso, motivo);
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    const c = await codigoDeError(db, "select empleo.reportar_aviso($1, $2, $3)", [
      crypto.randomUUID(),
      aviso,
      motivo,
    ]);
    await db.exec("commit");
    assert.isNull(c);
    assert.deepStrictEqual(await marcas(aviso, motivo), antes);
  });

  it("BD-03: el reporte, su resumen del día y las versiones del caso no tienen clave hacia el aviso, su cara, sus versiones ni los motivos", async () => {
    const tablas = [
      "reporte_de_aviso",
      "reportes_del_dia",
      "revision_del_equipo",
      "version_del_caso",
    ];
    const hay = await db.query<{ t: string }>(
      "select tabla as t from nucleo.tabla_registrada where esquema = 'control' and tabla = any($1) order by 1",
      [tablas],
    );
    assert.deepStrictEqual(
      hay.rows.map((f) => f.t),
      tablas,
    );
    const claves = (
      await db.query<{ clave: string }>(
        `
        select k.conname as clave
        from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
        where k.contype = 'f' and n.nspname = 'control'
          and c.relname = any($1)
          and k.confrelid in ('empleo.aviso'::regclass, 'empleo.aviso_publicado'::regclass,
                              'empleo.aviso_version'::regclass, 'empleo.motivo_de_reporte'::regclass)
        order by 1`,
        [tablas],
      )
    ).rows.map((f) => f.clave);
    assert.deepStrictEqual(claves, []);
  });
});
