// BD-19: un dato en dos lugares lo cuida la base, o no decide nada. El
// verificador señala cada copia sin declarar o sin su amarre; cada caso trae su
// control, la misma copia bien declarada, que pasa.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { faltasDeCopias, revisarCatalogo } from "../publico.ts";
import { baseMigrada, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

// Padre con un dato y una hija que lo repite, con su clave hacia el padre.
const PADRE_E_HIJA = `
  create schema prueba;
  create table prueba.padre (id uuid primary key, sede_id uuid not null, unique (id, sede_id));
  create table prueba.hija (id uuid primary key, padre_id uuid not null references prueba.padre (id),
    sede_id uuid not null);`;

/** Corre el DDL dentro de una transacción y devuelve las faltas de copias. */
async function faltasCon(ddl: string, pendientes: Record<string, string> = {}): Promise<string[]> {
  return enTransaccion(db, async () => {
    await db.exec(PADRE_E_HIJA);
    await db.exec(ddl);
    const faltas = await faltasDeCopias(consultar, pendientes);
    return faltas.filter((f) => f.startsWith("prueba.") || f.includes("prueba."));
  });
}

const comentar = (etiqueta: string) =>
  `comment on column prueba.hija.sede_id is 'La sede. ${etiqueta}';`;
const AMARRE = `alter table prueba.hija add constraint hija_sede_fkey
  foreign key (padre_id, sede_id) references prueba.padre (id, sede_id);`;
const POR_CLAVE = "[copia amarrada de prueba.padre.sede_id por clave hija_sede_fkey]";
const DISPARADOR = `
  create function prueba.poner() returns trigger language plpgsql as 'begin return new; end';
  create trigger poner before insert or update on prueba.hija for each row execute function prueba.poner();`;
const POR_DISPARADOR = "[copia amarrada de prueba.padre.sede_id por disparador prueba.hija.poner]";

describe("BD-19: las copias de la base", () => {
  it("BD-13: una copia sin declarar, con clave, mismo nombre y tipo, es una falta", async () => {
    assert.include(
      await faltasCon(""),
      "prueba.hija.sede_id: repite un dato de prueba.padre y no dice su clase (BD-19)",
    );
    assert.deepStrictEqual(await faltasCon(comentar("[propio]")), []);
  });

  it("BD-13: una etiqueta mal escrita o con un origen que no existe es una falta", async () => {
    assert.include(
      await faltasCon(comentar("[copia amarrada de prueba.padre]")),
      "prueba.hija.sede_id: su etiqueta de copia está mal escrita (BD-19)",
    );
    assert.include(
      await faltasCon(comentar("[foto de prueba.padre.no_existe]")),
      "prueba.hija.sede_id: dice copiar prueba.padre.no_existe, que no existe (BD-19)",
    );
    assert.include(
      await faltasCon(comentar("[foto de prueba.no_hay]")),
      "prueba.hija.sede_id: dice copiar prueba.no_hay, que no existe (BD-19)",
    );
    assert.deepStrictEqual(await faltasCon(comentar("[foto de prueba.padre.sede_id]")), []);
    assert.deepStrictEqual(await faltasCon(comentar("[foto de prueba.padre]")), []);
  });

  it("BD-03: amarrada por clave: la clave falta, está sin validar o apunta a otra columna", async () => {
    const falta =
      "prueba.hija.sede_id: dice amarrarse por la clave hija_sede_fkey y esa clave no la amarra a prueba.padre.sede_id (BD-19)";
    assert.include(await faltasCon(comentar(POR_CLAVE)), falta);
    assert.include(
      await faltasCon(`${AMARRE.replace(";", " not valid;")} ${comentar(POR_CLAVE)}`),
      falta,
    );
    assert.include(
      await faltasCon(
        `${AMARRE} comment on column prueba.hija.sede_id is 'x [copia amarrada de prueba.padre.id por clave hija_sede_fkey]';`,
      ),
      "prueba.hija.sede_id: dice amarrarse por la clave hija_sede_fkey y esa clave no la amarra a prueba.padre.id (BD-19)",
    );
    assert.deepStrictEqual(await faltasCon(`${AMARRE} ${comentar(POR_CLAVE)}`), []);
  });

  it("BD-03: amarrada por disparador: falta o está apagado", async () => {
    const falta =
      "prueba.hija.sede_id: dice amarrarse por el disparador prueba.hija.poner, que no la vigila: debe estar encendido, en la tabla de la copia o del original, al insertar y al cambiar (BD-19)";
    assert.include(await faltasCon(comentar(POR_DISPARADOR)), falta);
    assert.include(
      await faltasCon(
        `${DISPARADOR} alter table prueba.hija disable trigger poner; ${comentar(POR_DISPARADOR)}`,
      ),
      falta,
    );
    assert.deepStrictEqual(await faltasCon(`${DISPARADOR} ${comentar(POR_DISPARADOR)}`), []);
  });

  it("BD-13: una copia para mostrar no decide: ni índice, ni check, ni política, ni clave", async () => {
    const para = comentar("[copia para mostrar de prueba.padre.sede_id]");
    const falta =
      "prueba.hija.sede_id: es una copia para mostrar y decide algo (índice, check, política o clave) (BD-19)";
    for (const ddl of [
      "create index on prueba.hija (sede_id);",
      "alter table prueba.hija add check (sede_id is not null);",
      "alter table prueba.hija enable row level security; create policy p on prueba.hija using (sede_id is not null);",
      AMARRE,
    ]) {
      assert.include(await faltasCon(`${ddl} ${para}`), falta, ddl);
    }
    assert.deepStrictEqual(await faltasCon(para), []);
  });

  it("BD-13: «copia de» sin etiqueta es una falta", async () => {
    const falta = "prueba.padre.sede_id: dice ser una copia y no declara su clase (BD-19)";
    assert.include(
      await faltasCon("comment on column prueba.padre.sede_id is 'Copia de la sede.';"),
      falta,
    );
    assert.notInclude(
      await faltasCon("comment on column prueba.padre.sede_id is 'Nunca se copia.';"),
      falta,
    );
  });

  it("BD-03: una entrada pendiente que ya cumple, o que no existe, hace fallar", async () => {
    assert.deepStrictEqual(await faltasCon("", { "prueba.hija.sede_id": "S9" }), []);
    assert.include(
      await faltasCon(comentar("[propio]"), { "prueba.hija.sede_id": "S9" }),
      "prueba.hija.sede_id: está en COPIAS_PENDIENTES (S9) y ya declara su clase; quítela (BD-19)",
    );
    assert.include(
      await faltasCon("", { "prueba.hija.no_hay": "S9" }),
      "prueba.hija.no_hay: está en COPIAS_PENDIENTES y no existe (BD-19)",
    );
  });

  it("BD-03: un disparador del núcleo que ejecuta una función de otro módulo está en la lista cerrada", async () => {
    const faltas = await faltasCon(`
      create function prueba.oir() returns trigger language plpgsql as 'begin return new; end';
      create trigger oir after update on nucleo.tenant for each row execute function prueba.oir();`);
    assert.include(
      faltas,
      "nucleo.tenant.oir: ejecuta prueba.oir, de otro módulo, y no está en SUSCRIPCIONES_A_OTRO_MODULO (BD-19)",
    );
  });

  const trigger = (cuando: string) =>
    `create trigger poner ${cuando} on prueba.hija for each row execute function prueba.poner();`;
  const PARA = "[copia para mostrar de prueba.padre.sede_id]";
  const FUNCION = `create function prueba.poner() returns trigger language plpgsql as 'begin return new; end';`;
  for (const [nombre, ddl] of Object.entries({
    "un disparador solo de réplica nunca corre": `${DISPARADOR} alter table prueba.hija enable replica trigger poner; ${comentar(POR_DISPARADOR)}`,
    "un disparador de una tabla ajena no vigila": comentar(
      "[copia amarrada de prueba.padre.sede_id por disparador nucleo.tenant.sello]",
    ),
    "un disparador solo al insertar no vigila los cambios": `${FUNCION} ${trigger("before insert")} ${comentar(POR_DISPARADOR)}`,
    "una clave de una sola columna no ata la fila con su original": `alter table prueba.padre add unique (sede_id);
      alter table prueba.hija add constraint hija_sede_fkey foreign key (sede_id) references prueba.padre (sede_id);
      ${comentar(POR_CLAVE)}`,
    "una copia para mostrar en la condición de un disparador decide": `${FUNCION}
      create trigger solo before update on prueba.hija for each row when (new.sede_id is not null)
      execute function prueba.poner(); ${comentar(PARA)}`,
    "una copia para mostrar que calcula otra columna decide": `alter table prueba.hija add texto text
      generated always as (sede_id::text) stored; ${comentar(PARA)}`,
    "dos etiquetas están mal escritas": comentar(`[propio] ${PARA}`),
  })) {
    it(`BD-19: ${nombre}`, async () => {
      assert.isNotEmpty(await faltasCon(ddl));
    });
  }

  it("BD-19: la base recién migrada no tiene ninguna falta de copias y toda copia dice su clase", async () => {
    assert.deepStrictEqual(await faltasDeCopias(consultar), []);
    assert.deepStrictEqual(await revisarCatalogo(consultar), []);
  });
});
