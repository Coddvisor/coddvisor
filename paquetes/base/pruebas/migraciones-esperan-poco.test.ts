// BD-15, «Una migración espera poco»: cada migración nueva fija sus dos
// esperas antes de su primer cambio, y la que rellena filas de una tabla que
// ya existe la traba antes, con `lock table`. Lo encontró la revisión
// adversaria de R11: sin el `lock table`, la migración pedía otra tabla
// después del relleno, quedaba en un bloqueo mutuo con quien postulaba y
// PostgreSQL deshacía la postulación (un 503 para la persona;
// aplicaciones/servidor/pruebas/carreras/migracion-r11-con-trafico.test.ts).
// Y la migración de R10 no fijaba statement_timeout sin que nada lo notara.
//
// Lee el SQL de cada archivo, no lo corre: lo que hace una migración contra
// una base con tráfico lo prueban las carreras del servidor.
import { readdir, readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";

const CARPETA = new URL("../migraciones/", import.meta.url);

/** La primera migración que fija las dos esperas: las de antes quedan como están (BD-15). */
const DESDE_LAS_ESPERAS = "20261207170000";
/** La primera migración que traba lo que rellena: la de R11. */
const DESDE_EL_CANDADO = "20261216090000";

/**
 * Las migraciones ya aceptadas que no cumplen, con su porqué. No se editan
 * (BD-15): quedan nombradas aquí, y la prueba falla si una deja de existir o
 * si ya cumple, para que la lista no crezca a escondidas.
 */
const EXCEPCIONES: Record<string, string> = {
  "20261215090000_puertas_con_dueno.sql":
    "R10, solicitud 2: no fija statement_timeout. Ya estaba en main cuando se escribió la regla.",
};

/**
 * Las sentencias de primer nivel de un archivo SQL, en orden, en minúsculas
 * y sin comentarios. El texto entre comillas y el cuerpo de una función o de
 * un bloque `do` ($$ … $$) quedan vacíos: lo que hay adentro no corre al
 * migrar, o corre en otro momento.
 */
function sentencias(sql: string): string[] {
  const salida: string[] = [];
  let actual = "";
  let i = 0;
  while (i < sql.length) {
    const resto = sql.slice(i);
    if (resto.startsWith("--")) {
      const fin = sql.indexOf("\n", i);
      i = fin === -1 ? sql.length : fin;
    } else if (resto.startsWith("/*")) {
      const fin = sql.indexOf("*/", i + 2);
      i = fin === -1 ? sql.length : fin + 2;
      actual += " ";
    } else if (sql[i] === "'") {
      let j = i + 1;
      while (j < sql.length && !(sql[j] === "'" && sql[j + 1] !== "'")) j += sql[j] === "'" ? 2 : 1;
      i = j + 1;
      actual += "''";
    } else if (/^\$[A-Za-z_]*\$/.test(resto)) {
      const marca = (/^\$[A-Za-z_]*\$/.exec(resto) as RegExpExecArray)[0];
      const fin = sql.indexOf(marca, i + marca.length);
      i = fin === -1 ? sql.length : fin + marca.length;
      actual += "$$";
    } else if (sql[i] === ";") {
      salida.push(actual);
      actual = "";
      i++;
    } else {
      actual += sql[i];
      i++;
    }
  }
  salida.push(actual);
  return salida.map((s) => s.replace(/\s+/g, " ").trim().toLowerCase()).filter(Boolean);
}

const PREPARA = /^(set local |lock table )/;
const TABLA = /[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*/g;

/** Lo que una migración no cumple de la regla; vacío si cumple. */
function faltas(nombre: string, sql: string): string[] {
  const lista = sentencias(sql);
  const primerCambio = lista.findIndex((s) => !PREPARA.test(s));
  const antes = primerCambio === -1 ? lista : lista.slice(0, primerCambio);
  const resultado: string[] = [];
  for (const espera of ["lock_timeout", "statement_timeout"]) {
    if (!antes.some((s) => new RegExp(`^set local ${espera}\\b`).test(s)))
      resultado.push(`no fija ${espera} antes de su primer cambio`);
  }
  if (nombre >= DESDE_EL_CANDADO) {
    const creadas = new Set(
      lista.flatMap((s) => /^create table (?:if not exists )?([a-z0-9_.]+)/.exec(s)?.[1] ?? []),
    );
    const trabadas = new Set(
      antes.filter((s) => s.startsWith("lock table ")).flatMap((s) => s.match(TABLA) ?? []),
    );
    const rellenadas = new Set(
      lista.flatMap((s) => /^update (?:only )?([a-z0-9_.]+)/.exec(s)?.[1] ?? []),
    );
    for (const tabla of rellenadas) {
      if (!creadas.has(tabla) && !trabadas.has(tabla))
        resultado.push(`rellena ${tabla} sin trabarla antes de su primer cambio`);
    }
  }
  return resultado;
}

async function migraciones(): Promise<{ nombre: string; sql: string }[]> {
  const nombres = (await readdir(CARPETA)).filter((n) => n.endsWith(".sql")).sort();
  return await Promise.all(
    nombres.map(async (nombre) => ({
      nombre,
      sql: await readFile(new URL(nombre, CARPETA), "utf8"),
    })),
  );
}

describe("BD-15: una migración espera poco", () => {
  it("BD-15: cada migración desde la del distrito fija sus dos esperas antes de cambiar nada, y desde R11 traba lo que rellena", async () => {
    const todas = await migraciones();
    const nuevas = todas.filter(({ nombre }) => nombre >= DESDE_LAS_ESPERAS);
    assert.isAbove(nuevas.length, 15, "la prueba no encontró las migraciones");
    const conFaltas = nuevas
      .filter(({ nombre }) => !(nombre in EXCEPCIONES))
      .map(({ nombre, sql }) => ({ nombre, faltas: faltas(nombre, sql) }))
      .filter(({ faltas }) => faltas.length > 0);
    assert.deepEqual(conFaltas, []);
  });

  it("BD-15: cada excepción existe y de verdad no cumple", async () => {
    const todas = await migraciones();
    for (const nombre of Object.keys(EXCEPCIONES)) {
      const archivo = todas.find((m) => m.nombre === nombre);
      assert.exists(archivo, `${nombre} no existe`);
      assert.isNotEmpty(faltas(nombre, (archivo as { sql: string }).sql), `${nombre} ya cumple`);
    }
  });

  it("BD-15: la migración de R11 fija sus esperas y traba las cinco tablas que rellena", async () => {
    const r11 = (await migraciones()).find((m) => m.nombre.startsWith(DESDE_EL_CANDADO));
    assert.exists(r11);
    const { sql } = r11 as { sql: string };
    assert.deepEqual(faltas(DESDE_EL_CANDADO, sql), []);
    // Control: sin su lock table, la prueba nombra las cinco tablas que rellena.
    const sinCandado = sql.replace(/^lock table[\s\S]*?;/m, "");
    assert.sameMembers(faltas(DESDE_EL_CANDADO, sinCandado), [
      "rellena empleo.postulacion sin trabarla antes de su primer cambio",
      "rellena empleo.mensaje sin trabarla antes de su primer cambio",
      "rellena empleo.entrevista sin trabarla antes de su primer cambio",
      "rellena empleo.postulacion_evento sin trabarla antes de su primer cambio",
      "rellena empleo.celular_visto sin trabarla antes de su primer cambio",
    ]);
  });
});

describe("BD-15: la revisión de las esperas, contra SQL que no cumple", () => {
  const PRINCIPIO = "set local lock_timeout = '1s';\nset local statement_timeout = '30s';\n";
  const NUEVA = "20991231000000";

  it("BD-15: señala la que no fija statement_timeout", () => {
    assert.deepEqual(
      faltas(NUEVA, "set local lock_timeout = '1s';\nalter table a.b add column c text;"),
      ["no fija statement_timeout antes de su primer cambio"],
    );
  });

  it("BD-15: señala la que fija sus esperas después de empezar a cambiar", () => {
    const sql = `alter table a.b add column c text;\n${PRINCIPIO}`;
    assert.lengthOf(faltas(NUEVA, sql), 2);
  });

  it("BD-15: no cuenta las esperas escritas en un comentario ni en un texto", () => {
    const sql =
      "-- set local statement_timeout = '30s';\n" +
      "set local lock_timeout = '1s';\n" +
      "comment on table a.b is 'set local statement_timeout = 1';";
    assert.deepEqual(faltas(NUEVA, sql), ["no fija statement_timeout antes de su primer cambio"]);
  });

  it("BD-15: señala la que rellena una tabla que ya existe sin trabarla, o trabándola tarde", () => {
    const sinCandado = `${PRINCIPIO}update empleo.postulacion set negocio_id = null;`;
    assert.deepEqual(faltas(NUEVA, sinCandado), [
      "rellena empleo.postulacion sin trabarla antes de su primer cambio",
    ]);
    const tarde =
      PRINCIPIO +
      "alter table empleo.mensaje add column x text;\n" +
      "lock table empleo.postulacion in access exclusive mode;\n" +
      "update empleo.postulacion set negocio_id = null;";
    assert.lengthOf(faltas(NUEVA, tarde), 1);
  });

  it("BD-15: no pide trabar lo que la migración crea, ni lo que cambia una función al correr después", () => {
    const sql =
      PRINCIPIO +
      "create table empleo.nueva (id uuid);\n" +
      "update empleo.nueva set id = null;\n" +
      "create function empleo.f() returns void language sql as $$ update empleo.postulacion set x = 1; $$;\n" +
      "do $bloque$ begin perform 1; end $bloque$;";
    assert.deepEqual(faltas(NUEVA, sql), []);
  });

  it("BD-15: acepta la que traba antes lo que rellena, aunque la lista ocupe varias líneas", () => {
    const sql =
      PRINCIPIO +
      "lock table empleo.mensaje,\n  empleo.postulacion in access exclusive mode;\n" +
      "update empleo.postulacion p set negocio_id = null;";
    assert.deepEqual(faltas(NUEVA, sql), []);
  });
});
