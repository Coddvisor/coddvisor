// La regla 6 de BD-15 hecha máquina, en el texto de cada migración nueva
// (plan del paso 7, D8, prueba 19). Lo que crea, llena o nombra un archivo
// tiene que llegar a la base de su dueño: una pública no crea ni llena nada del
// ERP; una del ERP no crea ni llena nada de las cuentas ni de Talento, y sus
// filas de permisos van en una común; una común crea y llena solo lo de las dos
// bases, y no nombra nada que solo exista en una. Cada falta dice a qué
// carpeta mover el archivo.
import { assert, describe, it } from "vitest";
import { listarMigraciones } from "../aplicar.ts";
import { CARPETAS_DE_MIGRACIONES, COMUN, carpetaDe, DESPACHADO } from "../bases.ts";
import { type MigracionEnSuCarpeta, revisarDestinos } from "../destinos.ts";

const NOMBRE = "20270201090000_prueba.sql";
const PUBLICA = "migraciones-talento-comunidad";
const ERP = "migraciones-gestion";

/** Lo despachado de las pruebas: una función de una de las 9 tablas que esperan al paso 11. */
const DESPACHADA: MigracionEnSuCarpeta = {
  carpeta: DESPACHADO,
  nombre: "20261221090000_tesoreria_medios.sql",
  sql: `create function tesoreria.nombre_limpio(p_nombre text) returns text
  language sql immutable set search_path = pg_catalog, pg_temp
  as $$ select pg_catalog.btrim(p_nombre) $$;`,
};

/** Lo despachado de las pruebas: identidad.encender_modulo, la única que D5 manda a la del ERP. */
const DE_UN_MODULO: MigracionEnSuCarpeta = {
  carpeta: DESPACHADO,
  nombre: "20261221100000_modulos.sql",
  sql: `create function identidad.encender_modulo(p_codigo text) returns void
  language sql set search_path = pg_catalog, pg_temp as $$ select $$;`,
};

/**
 * Lo despachado de las pruebas: una función de configuracion.modulo*, de las 9
 * tablas. El servidor la usa en la base pública hasta los pasos 10 y 11: su
 * corrección va en la común, como la de cualquier función de las 9 (D5).
 */
const DE_LOS_MODULOS: MigracionEnSuCarpeta = {
  carpeta: DESPACHADO,
  nombre: "20261221110000_modulos_del_negocio.sql",
  sql: `create function configuracion.modulos_del_negocio() returns setof text
  language sql stable set search_path = pg_catalog, pg_temp as $$ select 'caja' $$;`,
};
const CORRIGE_LOS_MODULOS =
  "create or replace function configuracion.modulos_del_negocio() returns setof text language sql stable as $$ select 'caja' $$;";

/** Las faltas de un archivo nuevo, en su carpeta, junto con lo despachado. */
function faltas(carpeta: string, sql: string, otras: MigracionEnSuCarpeta[] = []): string[] {
  return revisarDestinos([DESPACHADA, ...otras, { carpeta, nombre: NOMBRE, sql }]);
}

describe("RNF-PRO-05: la regla 6 en el texto, la carpeta pública y la del ERP (D8)", () => {
  it("una pública que crea tesoreria.x se frena: va en la del ERP", () => {
    assert.deepStrictEqual(faltas(PUBLICA, "create table tesoreria.x (id uuid primary key);"), [
      `${PUBLICA}/${NOMBRE}: crea tesoreria.x, que es del ERP: va en ${ERP}/`,
    ]);
  });

  it("una pública que llena tesoreria.medio_de_fabrica se frena: va en la del ERP", () => {
    assert.deepStrictEqual(
      faltas(PUBLICA, "insert into tesoreria.medio_de_fabrica (codigo) values ('efectivo');"),
      [`${PUBLICA}/${NOMBRE}: llena tesoreria.medio_de_fabrica, que es del ERP: va en ${ERP}/`],
    );
  });

  it("una pública que crea una función del ERP se frena: va en la del ERP", () => {
    assert.deepStrictEqual(
      faltas(
        PUBLICA,
        "create function tesoreria.cobrar_algo() returns int language sql as $$ select 1 $$;",
      ),
      [`${PUBLICA}/${NOMBRE}: crea tesoreria.cobrar_algo, que es del ERP: va en ${ERP}/`],
    );
  });

  it("una pública que reemplaza una función de las 9 se frena: va en la común, para las dos bases", () => {
    assert.deepStrictEqual(
      faltas(
        PUBLICA,
        "create or replace function tesoreria.nombre_limpio(p_nombre text) returns text language sql as $$ select p_nombre $$;",
      ),
      [
        `${PUBLICA}/${NOMBRE}: reemplaza tesoreria.nombre_limpio, de las 9 tablas que esperan al paso 11: va en ${COMUN}/, para que las dos bases la tengan igual`,
      ],
    );
  });

  it("una pública que cambia la forma de una tabla del ERP se frena", () => {
    assert.deepStrictEqual(
      faltas(PUBLICA, "alter table tesoreria.medio_de_fabrica add column x text;"),
      [
        `${PUBLICA}/${NOMBRE}: cambia la forma de tesoreria.medio_de_fabrica, que es del ERP: las 9 tablas que esperan al paso 11 no cambian de forma hasta entonces`,
      ],
    );
    assert.deepStrictEqual(faltas(PUBLICA, "create index on ventas.venta (id);"), [
      `${PUBLICA}/${NOMBRE}: cambia la forma de ventas.venta, que es del ERP: va en ${ERP}/`,
    ]);
  });

  it("una pública que crea un esquema del ERP se frena: va en la del ERP", () => {
    assert.deepStrictEqual(faltas(PUBLICA, "create schema ventas;"), [
      `${PUBLICA}/${NOMBRE}: crea el esquema ventas, que es del ERP: va en ${ERP}/`,
    ]);
  });

  it("una pública que crea una vista del ERP se frena: va en la del ERP", () => {
    assert.deepStrictEqual(faltas(PUBLICA, "create view tesoreria.resumen as select 1 as uno;"), [
      `${PUBLICA}/${NOMBRE}: crea la vista tesoreria.resumen, que es del ERP: va en ${ERP}/`,
    ]);
  });

  it("una pública que reemplaza identidad.encender_modulo se frena: D5 la manda a la del ERP", () => {
    assert.deepStrictEqual(
      faltas(
        PUBLICA,
        "create or replace function identidad.encender_modulo(p_codigo text) returns void language sql as $$ select $$;",
        [DE_UN_MODULO],
      ),
      [`${PUBLICA}/${NOMBRE}: reemplaza identidad.encender_modulo, que es del ERP: va en ${ERP}/`],
    );
  });

  it("una del ERP que reemplaza una función de las 9 se frena: va en la común, para las dos bases", () => {
    assert.deepStrictEqual(
      faltas(
        ERP,
        "create or replace function tesoreria.nombre_limpio(p_nombre text) returns text language sql as $$ select p_nombre $$;",
      ),
      [
        `${ERP}/${NOMBRE}: reemplaza tesoreria.nombre_limpio, de las 9 tablas que esperan al paso 11: va en ${COMUN}/, para que las dos bases la tengan igual`,
      ],
    );
  });

  it("una pública que corrige una función de configuracion.modulo* se frena: va en la común, que llega a la base que hoy la usa", () => {
    assert.deepStrictEqual(faltas(PUBLICA, CORRIGE_LOS_MODULOS, [DE_LOS_MODULOS]), [
      `${PUBLICA}/${NOMBRE}: reemplaza configuracion.modulos_del_negocio, de las 9 tablas que esperan al paso 11: va en ${COMUN}/, para que las dos bases la tengan igual`,
    ]);
  });

  it("una del ERP que corrige una función de configuracion.modulo* se frena: solo encender_modulo nace en la del ERP (D5)", () => {
    assert.deepStrictEqual(faltas(ERP, CORRIGE_LOS_MODULOS, [DE_LOS_MODULOS]), [
      `${ERP}/${NOMBRE}: reemplaza configuracion.modulos_del_negocio, de las 9 tablas que esperan al paso 11: va en ${COMUN}/, para que las dos bases la tengan igual`,
    ]);
  });

  it("pasa una común que corrige una función de configuracion.modulo* (D5)", () => {
    assert.deepStrictEqual(faltas(COMUN, CORRIGE_LOS_MODULOS, [DE_LOS_MODULOS]), []);
  });

  it("pasa una del ERP que reemplaza identidad.encender_modulo (D5)", () => {
    assert.deepStrictEqual(
      faltas(
        ERP,
        "create or replace function identidad.encender_modulo(p_codigo text) returns void language sql as $$ select $$;",
        [DE_UN_MODULO],
      ),
      [],
    );
  });

  it("una del ERP que crea control.x se frena: lo de las cuentas va en la pública", () => {
    assert.deepStrictEqual(faltas(ERP, "create table control.x (id uuid primary key);"), [
      `${ERP}/${NOMBRE}: crea control.x, que es de las cuentas, que viven en la base pública: va en ${PUBLICA}/`,
    ]);
  });

  it("una del ERP que llena identidad.permiso se frena: las filas de permisos van en una común", () => {
    assert.deepStrictEqual(
      faltas(ERP, "insert into identidad.permiso (codigo) values ('tesoreria.cobrar');"),
      [
        `${ERP}/${NOMBRE}: llena identidad.permiso: las filas de permisos son de las dos bases y van en ${COMUN}/, aunque nombren una acción del ERP`,
      ],
    );
  });

  it("un esquema sin dueño se frena, en cualquier carpeta", () => {
    for (const carpeta of [PUBLICA, ERP, COMUN]) {
      assert.deepStrictEqual(faltas(carpeta, "create schema inventado;"), [
        `${carpeta}/${NOMBRE}: el esquema inventado no tiene dueño en paquetes/base/destinos.ts. Súmelo con su dueño, y nómbrelo en la regla 6 de 02`,
      ]);
    }
  });

  it("lo despachado no se revisa: ya está en las dos bases", () => {
    assert.deepStrictEqual(
      revisarDestinos([
        { carpeta: DESPACHADO, nombre: NOMBRE, sql: "create table tesoreria.x (id uuid);" },
      ]),
      [],
    );
  });
});

describe("RNF-PRO-05: la regla 6 en el texto, la carpeta común (D8)", () => {
  it("una común que crea el esquema de una sola base se frena", () => {
    assert.deepStrictEqual(faltas(COMUN, "create schema ventas;"), [
      `${COMUN}/${NOMBRE}: crea el esquema ventas, que es del ERP: una común crea solo esquemas de las dos bases; va en ${ERP}/`,
    ]);
    assert.deepStrictEqual(faltas(COMUN, "create schema if not exists comunidad;"), [
      `${COMUN}/${NOMBRE}: crea el esquema comunidad, que es de Talento o la comunidad: una común crea solo esquemas de las dos bases; va en ${PUBLICA}/`,
    ]);
  });

  it("una común que nombra ventas.venta se frena: es del ERP", () => {
    assert.deepStrictEqual(faltas(COMUN, "select 1 from ventas.venta;"), [
      `${COMUN}/${NOMBRE}: nombra ventas.venta, que es del ERP: va en ${ERP}/`,
    ]);
  });

  it("una común que nombra empleo.aviso se frena: es de Talento", () => {
    assert.deepStrictEqual(faltas(COMUN, "select 1 from empleo.aviso;"), [
      `${COMUN}/${NOMBRE}: nombra empleo.aviso, que es de Talento o la comunidad: va en ${PUBLICA}/`,
    ]);
  });

  it("una común que reemplaza nucleo.rol_de_puertas se frena: cada base tiene la suya", () => {
    assert.deepStrictEqual(
      faltas(
        COMUN,
        `create or replace function nucleo.rol_de_puertas(p_esquema name) returns name
  language sql immutable set search_path = pg_catalog, pg_temp as $$ select null::name $$;`,
      ),
      [
        `${COMUN}/${NOMBRE}: reemplaza nucleo.rol_de_puertas, que cada base tiene a su manera: su versión va en ${PUBLICA}/ y en ${ERP}/, y las dos coinciden en lo que comparten`,
      ],
    );
  });

  it("una común que crea una tabla que no es de las dos bases se frena", () => {
    assert.deepStrictEqual(faltas(COMUN, "create table nucleo.x (id uuid primary key);"), [
      `${COMUN}/${NOMBRE}: crea nucleo.x, que es de las cuentas, que viven en la base pública: una común crea solo tablas de las dos bases; va en ${PUBLICA}/`,
    ]);
  });

  it("una común que nombra una tabla nacida en una sola carpeta se frena", () => {
    const nacida: MigracionEnSuCarpeta = {
      carpeta: PUBLICA,
      nombre: "20270115090000_solo_publica.sql",
      sql: "create table nucleo.solo_publica (id uuid primary key);",
    };
    assert.deepStrictEqual(faltas(COMUN, "select 1 from nucleo.solo_publica;", [nacida]), [
      `${COMUN}/${NOMBRE}: nombra nucleo.solo_publica, que nació en ${PUBLICA}/ y solo existe en una base: va en ${PUBLICA}/`,
    ]);
  });

  it("pasa el código de un permiso del ERP escrito en una común", () => {
    assert.deepStrictEqual(
      faltas(
        COMUN,
        "insert into identidad.permiso (codigo, descripcion) values ('tesoreria.cobrar', 'Cobrar');",
      ),
      [],
    );
  });

  it("pasa una común que reemplaza una función de portero: es de las cuentas, que están en las dos", () => {
    assert.deepStrictEqual(
      faltas(
        COMUN,
        `-- reemplaza: portero.algo (20261201090000_portero.sql) para probar.
create or replace function portero.algo() returns int
  language sql immutable set search_path = pg_catalog, pg_temp as $$ select 1 $$;`,
      ),
      [],
    );
  });

  it("pasa una corrección de las 9 tablas que esperan al paso 11, con -- reemplaza:", () => {
    assert.deepStrictEqual(
      faltas(
        COMUN,
        `-- reemplaza: tesoreria.nombre_limpio (20261221090000_tesoreria_medios.sql) quita los espacios de adentro.
create or replace function tesoreria.nombre_limpio(p_nombre text) returns text
  language sql immutable set search_path = pg_catalog, pg_temp
  as $$ select pg_catalog.regexp_replace(pg_catalog.btrim(p_nombre), '\\s+', ' ', 'g') $$;
update tesoreria.medio_de_fabrica set nombre = tesoreria.nombre_limpio(nombre);`,
      ),
      [],
    );
  });

  it("una común no crea una función nueva del ERP, aunque sea de su esquema", () => {
    assert.deepStrictEqual(
      faltas(
        COMUN,
        `create function tesoreria.nueva() returns int
  language sql immutable set search_path = pg_catalog, pg_temp as $$ select 1 $$;`,
      ),
      [`${COMUN}/${NOMBRE}: crea tesoreria.nueva, que es del ERP: va en ${ERP}/`],
    );
  });

  it("una común no cambia la forma de una de las 9 tablas hasta el paso 11", () => {
    assert.deepStrictEqual(
      faltas(COMUN, "alter table tesoreria.medio_de_cobro add column x text;"),
      [
        `${COMUN}/${NOMBRE}: cambia la forma de tesoreria.medio_de_cobro, que es del ERP: las 9 tablas que esperan al paso 11 no cambian de forma hasta entonces`,
      ],
    );
  });
});

describe("RNF-PRO-05: las migraciones de verdad cumplen la regla 6 (D8)", () => {
  it("ninguna de las cuatro carpetas da una falta", async () => {
    const todas: MigracionEnSuCarpeta[] = [];
    for (const carpeta of CARPETAS_DE_MIGRACIONES) {
      for (const m of await listarMigraciones(carpetaDe(carpeta))) todas.push({ ...m, carpeta });
    }
    assert.isAbove(todas.length, 64);
    assert.deepStrictEqual(revisarDestinos(todas), []);
  });
});
