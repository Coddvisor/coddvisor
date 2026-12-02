// Los rubros que se ofrecen al abrir un negocio (decisión del fundador del
// 28-nov-2026), contra la base en memoria y con el rol de entrada del servicio:
// el catálogo con sus trece rubros y «servicios» archivado, el orden de cada
// país con RUC y sin RUC, el orden general para un país que no tiene el suyo, y
// el libro de lo que se escribe al elegir «Otro»: su largo es el de LIMITES, la
// aplicación no lo escribe y nadie lo edita.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { Transaccion } from "#nucleo";
import { LIMITES_DE_CONFIGURACION, listarRubros } from "#modulos/configuracion";
import { codigoDeError, comoServicio, crearBase, transaccionDe, type Base } from "../../identidad/pruebas/apoyo.ts";

const SIN_PERMISO = "42501";
const UN_LIBRO_SOLO_SE_ANEXA = "CV002";

let db: Base;

before(async () => {
  db = await crearBase();
});
after(async () => {
  await db.close();
});

/** Como el servicio, con estas filas cargadas antes por quien migra, dentro de una transacción que se deshace. */
async function conDatos<R>(sentencias: readonly (readonly [string, readonly unknown[]])[], accion: (t: Transaccion) => Promise<R>): Promise<R> {
  await db.exec("begin");
  try {
    for (const [texto, parametros] of sentencias) await db.query(texto, parametros);
    await db.exec("set local role coddvisor_entrada");
    return await accion(transaccionDe(db));
  } finally {
    await db.exec("rollback");
  }
}

const codigos = async (t: Transaccion, pais: string, conRuc: boolean): Promise<string[]> => (await listarRubros(t, pais, conRuc)).map((r) => r.codigo);

const CON_RUC_EN_EL_PERU = ["bodega", "restaurante", "libreria", "distribuidora", "ropa_y_calzado", "taller_que_fabrica", "venta_por_redes", "taller_mecanico", "ferreteria", "puesto_de_mercado", "peluqueria", "botica", "otro"];
const SIN_RUC_EN_EL_PERU = ["bodega", "restaurante", "venta_por_redes", "puesto_de_mercado", "ropa_y_calzado", "taller_que_fabrica", "peluqueria", "libreria", "taller_mecanico", "ferreteria", "botica", "distribuidora", "otro"];
/** El orden general, sin «servicios», que está archivado: lo que ve un país sin orden propio. */
const ORDEN_GENERAL = ["bodega", "ferreteria", "ropa_y_calzado", "restaurante", "botica", "libreria", "distribuidora", "taller_que_fabrica", "venta_por_redes", "taller_mecanico", "puesto_de_mercado", "peluqueria", "otro"];

const PAIS_DE_PRUEBA: readonly [string, readonly unknown[]] = ["insert into nucleo.pais (codigo, nombre) values ('ZZ', 'País de prueba')", []];

describe("el catálogo de rubros", () => {
  it("trae los trece de la decisión y «servicios», archivado: nada se borra", async () => {
    const { rows } = await db.query("select codigo, archivado_en is not null as archivado from configuracion.rubro order by orden");
    assert.equal(rows.length, 14);
    assert.deepEqual(rows.filter((f) => f["archivado"] === true).map((f) => f["codigo"]), ["servicios"]);
  });

  it("solo «Otro» deja escribir a qué se dedica, y va al final del orden general", async () => {
    const { rows } = await db.query("select codigo from configuracion.rubro where permite_detalle");
    assert.deepEqual(rows.map((f) => f["codigo"]), ["otro"]);
    const [ultimo] = (await db.query("select codigo from configuracion.rubro order by orden desc limit 1")).rows;
    assert.equal(ultimo?.["codigo"], "otro");
  });
});

describe("listarRubros", () => {
  it("en el Perú, con RUC y sin RUC, cada lista en el orden de la decisión", async () => {
    await comoServicio(db, async (t) => {
      assert.deepEqual(await codigos(t, "PE", true), CON_RUC_EN_EL_PERU);
      assert.deepEqual(await codigos(t, "PE", false), SIN_RUC_EN_EL_PERU);
    });
  });

  it("cada rubro dice si deja escribir a qué se dedica: lo dice el dato, no el código", async () => {
    await comoServicio(db, async (t) => {
      for (const conRuc of [true, false]) {
        const lista = await listarRubros(t, "PE", conRuc);
        assert.deepEqual(lista.filter((r) => r.pideDetalle).map((r) => r.codigo), ["otro"]);
      }
    });
    await conDatos([["update configuracion.rubro set permite_detalle = true where codigo = 'bodega'", []]], async (t) => {
      assert.equal((await listarRubros(t, "PE", true)).find((r) => r.codigo === "bodega")?.pideDetalle, true);
    });
  });

  it("un país sin orden propio ofrece todos los no archivados, por el orden general", async () => {
    await conDatos([PAIS_DE_PRUEBA], async (t) => {
      assert.deepEqual(await codigos(t, "ZZ", true), ORDEN_GENERAL);
      assert.deepEqual(await codigos(t, "ZZ", false), ORDEN_GENERAL);
    });
  });

  it("un país con orden para una sola condición: esa usa el suyo, la otra el general; un archivado no sale nunca", async () => {
    const fila = "insert into configuracion.orden_del_rubro (pais_codigo, tiene_numero_tributario, rubro_codigo, orden) values ('ZZ', true, $1, $2)";
    await conDatos([PAIS_DE_PRUEBA, [fila, ["otro", 1]], [fila, ["servicios", 2]], [fila, ["botica", 3]]], async (t) => {
      assert.deepEqual(await codigos(t, "ZZ", true), ["otro", "botica"]);
      assert.deepEqual(await codigos(t, "ZZ", false), ORDEN_GENERAL);
    });
  });

  it("un rubro archivado deja de ofrecerse también en el orden del país", async () => {
    await conDatos([["update configuracion.rubro set archivado_en = now(), estado = 'inactivo' where codigo = 'botica'", []]], async (t) => {
      assert.deepEqual(await codigos(t, "PE", true), CON_RUC_EN_EL_PERU.filter((c) => c !== "botica"));
    });
  });

  it("trae a lo más el tope de opciones", async () => {
    const muchos = Array.from({ length: LIMITES_DE_CONFIGURACION.maximoDeOpciones + 5 }, (_, i) => [
      "insert into configuracion.rubro (codigo, orden) values ($1, $2)", [`de_prueba_${String(i)}`, 1000 + i],
    ] as const);
    await conDatos([PAIS_DE_PRUEBA, ...muchos], async (t) => {
      assert.equal((await listarRubros(t, "ZZ", true)).length, LIMITES_DE_CONFIGURACION.maximoDeOpciones);
    });
  });

  it("la aplicación lee el orden de los países, pero no lo cambia", async () => {
    await comoServicio(db, async () => {
      assert.equal(await codigoDeError(db, async () => await db.query("insert into configuracion.orden_del_rubro (pais_codigo, tiene_numero_tributario, rubro_codigo, orden) values ('PE', true, 'servicios', 99)")), SIN_PERMISO);
      assert.equal(await codigoDeError(db, async () => await db.query("update configuracion.orden_del_rubro set orden = orden + 100")), SIN_PERMISO);
    });
  });
});

describe("el libro de lo que se escribe al elegir «Otro»", () => {
  /** El check del texto, tal como lo guarda la base: una expresión sobre la columna texto. */
  async function checkDelTexto(): Promise<string> {
    const { rows } = await db.query(
      "select pg_get_expr(k.conbin, k.conrelid) as d from pg_constraint k where k.conrelid = 'configuracion.detalle_del_rubro'::regclass and k.contype = 'c'");
    return rows.map((f) => String(f["d"])).find((d) => d.includes("char_length(texto)")) ?? "";
  }

  it("el largo del texto es el del check de la base", async () => {
    const definicion = await checkDelTexto();
    assert.equal(Number(/char_length\(texto\) >= (\d+)/.exec(definicion)?.[1]), LIMITES_DE_CONFIGURACION.largoMinimoDelDetalleDelRubro);
    assert.equal(Number(/char_length\(texto\) <= (\d+)/.exec(definicion)?.[1]), LIMITES_DE_CONFIGURACION.largoMaximoDelDetalleDelRubro);
  });

  it("los espacios que el check no deja alrededor son justo los que quita trim() del servicio", async () => {
    // Cada carácter de Unicode de un solo código de UTF-16 (sin las mitades de los
    // pares), a los dos lados de «ab»: el check lo rechaza si y solo si trim() lo quita.
    const MAYOR = 0xffff;
    const esMitad = (c: number): boolean => c >= 0xd800 && c <= 0xdfff;
    const { rows } = await db.query(
      `select coalesce(array_agg(c order by c), '{}') as rechazados
       from generate_series(1, $1::int) c, lateral (select chr(c) || 'ab' || chr(c) as texto) fila
       where not (c between 55296 and 57343) and not (${await checkDelTexto()})`, [MAYOR]);
    const quitaTrim = Array.from({ length: MAYOR }, (_, i) => i + 1)
      .filter((c) => !esMitad(c) && String.fromCharCode(c).trim() === "");
    assert.ok(quitaTrim.length > 20);
    assert.deepEqual(rows[0]?.["rechazados"], quitaTrim);
  });

  it("el texto es un dato personal y la base no guarda resúmenes de sus valores", async () => {
    // Sin coalesce, una columna sin «set statistics» trae null, y null no es 0.
    const { rows } = await db.query(
      `select col_description(a.attrelid, a.attnum) as comentario, coalesce(a.attstattarget, -1) as estadisticas
       from pg_attribute a where a.attrelid = 'configuracion.detalle_del_rubro'::regclass and a.attname = 'texto'`);
    assert.match(String(rows[0]?.["comentario"]), /^\[personal\]/);
    assert.equal(rows[0]?.["estadisticas"], 0);
  });

  it("la aplicación no lo escribe directo ni ejecuta la función que anexa", async () => {
    await comoServicio(db, async () => {
      assert.equal(await codigoDeError(db, async () => await db.query("insert into configuracion.detalle_del_rubro (tenant_id, id, rubro_elegido_id, texto) values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'Lavandería')")), SIN_PERMISO);
      assert.equal(await codigoDeError(db, async () => await db.query("select configuracion.anotar_detalle_del_rubro(gen_random_uuid(), gen_random_uuid(), 'Lavandería')")), SIN_PERMISO);
    });
  });

  // Que una fila no se edite ni se borre lo prueba identidad/pruebas/detalle.base.test.ts, donde hay filas.
  it("nadie lo vacía, ni quien migra", async () => {
    await db.exec("begin");
    try {
      assert.equal(await codigoDeError(db, async () => await db.query("truncate configuracion.detalle_del_rubro")), UN_LIBRO_SOLO_SE_ANEXA);
    } finally {
      await db.exec("rollback");
    }
  });
});
