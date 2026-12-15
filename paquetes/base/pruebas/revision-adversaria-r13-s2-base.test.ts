// Revisión de base de T13 (R13): control.visita_por_hora y empleo.anotar_visita.
// Cada prueba de «hallazgo» falla mientras siga abierto. La de «se puede»
// pasa hoy: muestra que el arreglo no rompe la puerta.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario } from "./apoyo.ts";
import { equipo, LLAVE, sembrarTalento } from "./talento.ts";

let db: PGlite;
const PAIS = "XA";
const ZONA = "America/Lima";
const NAVEGADOR =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const PUERTAS = "coddvisor_puertas_empleo";
const TABLA = "control.visita_por_hora";

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

async function tiene(columna: string, permiso: "SELECT" | "UPDATE"): Promise<boolean> {
  await comoSuperusuario(db);
  const r = await db.query<{ t: boolean }>(
    "select pg_catalog.has_column_privilege($1, $2, $3, $4) as t",
    [PUERTAS, TABLA, columna, permiso],
  );
  return r.rows[0]?.t as boolean;
}

async function entradasDeAhora(tipo: string): Promise<number> {
  await comoSuperusuario(db);
  const r = await db.query<{ n: number }>(
    `select coalesce(sum(v.entradas), 0)::int as n from control.visita_por_hora v
      where v.pais_codigo = $1 and v.tipo_de_pagina_codigo = $2
        and v.fecha_local = (pg_catalog.now() at time zone $3)::date
        and v.hora = extract(hour from pg_catalog.now() at time zone $3)::int`,
    [PAIS, tipo, ZONA],
  );
  return r.rows[0]?.n ?? 0;
}

describe("BD-14: de una tabla de control, el rol de puertas recibe solo las columnas que usa", () => {
  it("hallazgo: coddvisor_puertas_empleo solo cambia entradas de control.visita_por_hora", async () => {
    // anotar_visita solo suma entradas; cifras_de_talento no cambia nada.
    const deMas: string[] = [];
    for (const c of [
      "pais_codigo",
      "fecha_local",
      "hora",
      "tipo_de_pagina_codigo",
      "origen_codigo",
      "equipo",
      "estado",
      "creado_en",
      "creado_por",
      "actualizado_en",
      "actualizado_por",
      "version",
    ])
      if (await tiene(c, "UPDATE")) deMas.push(c);
    assert.deepEqual(
      deMas,
      [],
      "el rol de puertas puede cambiar columnas que ninguna puerta cambia",
    );
  });

  it("hallazgo: coddvisor_puertas_empleo no lee los sellos de control.visita_por_hora", async () => {
    // Ni anotar_visita ni cifras_de_talento leen los sellos: los pone el disparador.
    const deMas: string[] = [];
    for (const c of ["creado_en", "creado_por", "actualizado_en", "actualizado_por", "version"])
      if (await tiene(c, "SELECT")) deMas.push(c);
    assert.deepEqual(deMas, [], "el rol de puertas lee columnas que ninguna puerta lee");
  });

  it("se puede: con permisos por columna, anotar_visita y cifras_de_talento siguen andando", async () => {
    await db.exec("begin");
    try {
      await comoSuperusuario(db);
      await db.exec(`
        revoke select, insert, update on ${TABLA} from ${PUERTAS};
        grant select (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas, estado)
          on ${TABLA} to ${PUERTAS};
        grant insert (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas)
          on ${TABLA} to ${PUERTAS};
        grant update (entradas) on ${TABLA} to ${PUERTAS};
      `);
      await comoRol(db, "coddvisor_app");
      for (let i = 0; i < 2; i++)
        await db.query("select empleo.anotar_visita($1, 'avisos', 'directo', 'celular', $2)", [
          PAIS,
          NAVEGADOR,
        ]);
      assert.isAtLeast(await entradasDeAhora("avisos"), 2);
    } finally {
      await db.exec("rollback");
    }
    // Las cifras, con el mismo permiso de lectura, y también deshechas al final.
    const cifras = await equipo(db, "solo_cifras");
    await db.exec("begin");
    try {
      await comoSuperusuario(db);
      await db.exec(`
        revoke select, insert, update on ${TABLA} from ${PUERTAS};
        grant select (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas, estado)
          on ${TABLA} to ${PUERTAS};
      `);
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_equipo($1, $2, $3)", [
        LLAVE,
        cifras.cuenta,
        cifras.sesion,
      ]);
      const r = await db.query<{ c: { serie: unknown[] } }>(
        `select empleo.cifras_de_talento($1, (pg_catalog.now() at time zone $2)::date,
                                         (pg_catalog.now() at time zone $2)::date, 'hora') as c`,
        [PAIS, ZONA],
      );
      assert.lengthOf(r.rows[0]?.c.serie ?? [], 24);
    } finally {
      await db.exec("rollback");
    }
  });
});

describe("RF-TAL-24: una página que el catálogo no tiene va al tipo del resto (es_el_resto)", () => {
  it("hallazgo: una página fuera del catálogo vigente se cuenta en el tipo es_el_resto, no se pierde", async () => {
    // empleo.tipo_de_pagina.es_el_resto dice «el tipo de toda página que no es
    // de otro», pero nada lo lee: anotar_visita responde 22023 y la ruta pierde
    // la visita. Pasa, por ejemplo, cuando se cierra la vigencia de un tipo y la
    // web todavía lo manda.
    await comoSuperusuario(db);
    const resto = (
      await db.query<{ c: string }>(
        `select codigo as c from empleo.tipo_de_pagina
          where es_el_resto and estado = 'activo' and vigente_desde <= now()
            and (vigente_hasta is null or now() < vigente_hasta)`,
      )
    ).rows[0]?.c as string;
    const antes = await entradasDeAhora(resto);
    await db.exec("begin");
    let error: string | null = null;
    try {
      await comoRol(db, "coddvisor_app");
      error = await codigoDeError(
        db,
        "select empleo.anotar_visita($1, 'pagina_nueva', 'directo', 'celular', $2)",
        [PAIS, NAVEGADOR],
      );
      await db.exec("commit");
    } catch (e) {
      await db.exec("rollback");
      throw e;
    }
    assert.isNull(error, "la visita a una página fuera del catálogo se perdió con un error");
    assert.equal(await entradasDeAhora(resto), antes + 1);
  });
});
