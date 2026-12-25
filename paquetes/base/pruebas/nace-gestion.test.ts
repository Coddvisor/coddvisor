// La base del ERP nace con el migrador de verdad (plan del paso 7, D1 y D2;
// pruebas 8 y 20). Recibe lo despachado, lo común y lo suyo, con el retiro de
// Talento; la segunda corrida no aplica nada. Y el orden entre las dos bases:
// una migración nueva va al final de las dos. Si una común llega con fecha
// anterior a lo último que ya aplicó la base del ERP, o una del ERP con fecha
// anterior a una común ya aplicada, el migrador se niega sin tocar la base.
// Lo frena antes la revisión de los sellos (herramientas/sellos-contra-main.test.ts);
// esta es la segunda defensa.

import { afterAll, assert, beforeAll, describe, it } from "vitest";
import type { Migracion } from "../aplicar.ts";
import { type Base, migracionesDe } from "../bases.ts";
import { type Candado, leerCandado } from "../candado.ts";
import { leerCatalogo, revisarDuenos } from "../destinos.ts";
import { FaltaDelMigrador, migrar } from "../migrar.ts";
import {
  anotadas,
  baseSinMigrar,
  candadoDe,
  ejecutorDePGlite,
  hayEsquema,
  ROL,
} from "./migrar-apoyo.ts";
import { RETIRO } from "./retiro.ts";

const callar = () => {};

type Base_ = Awaited<ReturnType<typeof baseSinMigrar>>;

/** Una base recién migrada con migrar(), con sus migraciones y su sello. */
async function nacer(
  base: Base,
): Promise<{ db: Base_; migraciones: Migracion[]; sello: Candado; aplicadas: string[] }> {
  const db = await baseSinMigrar();
  const migraciones = await migracionesDe(base);
  const sello = await leerCandado(base);
  const aplicadas = await migrar({
    migraciones,
    candado: sello,
    ejecutor: ejecutorDePGlite(db),
    rol: ROL,
    informar: callar,
  });
  return { db, migraciones, sello, aplicadas };
}

/** Corre migrar() con lo de la base más unas nuevas. */
function migrarCon(
  base: { db: Base_; migraciones: Migracion[]; sello: Candado },
  nuevas: Migracion[],
  informar: (l: string) => void = callar,
) {
  const migraciones = [...base.migraciones, ...nuevas];
  return migrar({
    migraciones,
    candado: { ...base.sello, ...candadoDe(nuevas) },
    ejecutor: ejecutorDePGlite(base.db),
    rol: ROL,
    informar,
  });
}

async function intentar(f: () => Promise<unknown>): Promise<Error> {
  try {
    await f();
  } catch (e) {
    return e as Error;
  }
  throw new Error("debió fallar y no falló");
}

describe("BD-16: la base del ERP nace con migrar() (D1)", () => {
  let erp: Awaited<ReturnType<typeof nacer>>;
  beforeAll(async () => {
    erp = await nacer("gestion");
  }, 180_000);
  afterAll(async () => {
    await erp?.db.close();
  });

  it("aplica lo despachado, lo común y lo del ERP, en orden, con el retiro entre ellas", async () => {
    const nombres = erp.migraciones.map((m) => m.nombre);
    assert.deepStrictEqual(erp.aplicadas, nombres);
    assert.include(erp.aplicadas, RETIRO);
    assert.deepStrictEqual(await anotadas(erp.db), nombres);
  });

  it("la segunda corrida no aplica nada", async () => {
    const dicho: string[] = [];
    assert.deepStrictEqual(await migrarCon(erp, [], (l) => dicho.push(l)), []);
    assert.ok(dicho.some((l) => l.includes("No hay migraciones nuevas")));
  });

  it("queda sin Talento: ni el esquema empleo ni nada de Talento o la comunidad", async () => {
    assert.isFalse(await hayEsquema(erp.db, "empleo"));
    const catalogo = await leerCatalogo(async (sql) => (await erp.db.query(sql)).rows as never[]);
    assert.deepStrictEqual(revisarDuenos(catalogo, "gestion"), []);
  });
});

describe("CT-01: el orden entre las dos bases, con migrar() (D2)", () => {
  let erp: Awaited<ReturnType<typeof nacer>>;
  let publica: Awaited<ReturnType<typeof nacer>>;
  const comun = (nombre: string): Migracion => ({
    nombre,
    sql: "set local lock_timeout = '1s';\nselect 1;",
  });
  // Una común con fecha después de lo último que aplicaron las dos bases. Sale
  // de las migraciones de verdad: una nueva en main no la deja atrás.
  let alDia: Migracion;
  beforeAll(async () => {
    [erp, publica] = await Promise.all([nacer("gestion"), nacer("talento-comunidad")]);
    const ultima = [...erp.aplicadas, ...publica.aplicadas].sort().at(-1) ?? "";
    alDia = comun(`${Number(ultima.slice(0, 14)) + 1}_comun.sql`);
  }, 240_000);
  afterAll(async () => {
    await erp?.db.close();
    await publica?.db.close();
  });

  it("una común atrasada: la base del ERP ya aplicó lo suyo, y el migrador se niega sin tocarla", async () => {
    const atrasada = comun("20270101150000_comun_atrasada.sql");
    assert.isTrue(atrasada.nombre < RETIRO);
    const antes = await anotadas(erp.db);
    // El migrador nombra la última que la base ya aplicó: el retiro, o una común que vino después.
    const ultimaDelErp = [...erp.aplicadas].sort().at(-1) ?? "";
    assert.isTrue(ultimaDelErp >= RETIRO);
    const e = await intentar(() => migrarCon(erp, [atrasada]));
    assert.ok(e instanceof FaltaDelMigrador);
    assert.include(e.message, `${atrasada.nombre} es nueva pero va antes de ${ultimaDelErp}`);
    assert.deepStrictEqual(await anotadas(erp.db), antes);
  });

  it("renombrada después de lo último de las dos, las dos bases la aplican", async () => {
    assert.isTrue([...erp.aplicadas, ...publica.aplicadas].every((n) => n < alDia.nombre));
    assert.deepStrictEqual(await migrarCon(erp, [alDia]), [alDia.nombre]);
    assert.deepStrictEqual(await migrarCon(publica, [alDia]), [alDia.nombre]);
  });

  it("al revés: una del ERP atrasada respecto de una común ya aplicada, y el migrador se niega", async () => {
    const delErp = comun("20270102120000_del_erp_atrasada.sql");
    const antes = await anotadas(erp.db);
    assert.include(antes, alDia.nombre);
    const e = await intentar(() => migrarCon(erp, [alDia, delErp]));
    assert.ok(e instanceof FaltaDelMigrador);
    assert.include(e.message, `${delErp.nombre} es nueva pero va antes de ${alDia.nombre}`);
    assert.deepStrictEqual(await anotadas(erp.db), antes);
  });
});
