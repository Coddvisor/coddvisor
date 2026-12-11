// RF-TAL-24: el contador de visitas de Talento (R13, solicitud 2, T10). Plan:
// arquitectura/talento/rondas/r13-el-panel-del-equipo, decisiones 1 y 2.
//
// La ruta pública de visitas llama empleo.anotar_visita como la aplicación,
// sin cuenta: el país, el tipo de página, de dónde llegó, desde qué equipo y
// el navegador que dice el pedido. La puerta suma uno en la fila de su hora en
// control.visita_por_hora y devuelve si contó. Nunca recibe ni guarda a quién
// ni qué aviso: lo más visto se cuenta por tipo de página.
//
// Nacieron con `it.fails` (T10). T13 trajo el contador y las volvió normales;
// la del día sin visitas sigue con `it.fails` hasta las cifras (T15).
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario } from "./apoyo.ts";
import { enEquipo, equipo, sembrarTalento } from "./talento.ts";

let db: PGlite;
const PAIS = "XA";
const ZONA = "America/Lima";
const NAVEGADOR =
  "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const ROBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

/** La zona horaria del país de prueba, como dato del país (T11). */
async function sembrarZona(): Promise<void> {
  await comoSuperusuario(db);
  await db.query(
    `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, norma_fuente)
       values ($1, 'pais.zona_horaria', '2000-01-01', 'texto', $2, 'zona de prueba')
       on conflict do nothing`,
    [PAIS, ZONA],
  );
}

/** Una visita, como la ruta pública: sin cuenta. Devuelve si contó. */
async function visitar(tipo: string, navegador = NAVEGADOR): Promise<boolean> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ conto: boolean }>(
      "select empleo.anotar_visita($1, $2, 'directo', 'celular', $3) as conto",
      [PAIS, tipo, navegador],
    );
    await db.exec("commit");
    return r.rows[0]?.conto as boolean;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

/** Las entradas de esa página en la hora de ahora, en la zona del país. */
async function entradasDeAhora(tipo: string): Promise<number> {
  await comoSuperusuario(db);
  const r = await db.query<{ n: number }>(
    `select coalesce(sum(v.entradas), 0)::int as n
       from control.visita_por_hora v
      where v.pais_codigo = $1 and v.tipo_de_pagina_codigo = $2
        and v.dia = (pg_catalog.now() at time zone $3)::date
        and v.hora = extract(hour from pg_catalog.now() at time zone $3)::int`,
    [PAIS, tipo, ZONA],
  );
  return r.rows[0]?.n ?? 0;
}

describe("RF-TAL-24: el contador de visitas", () => {
  it("RF-TAL-24: tres visitas a la lista de avisos dan tres en esa hora y esa página", async () => {
    await sembrarZona();
    const antes = await entradasDeAhora("avisos");
    for (let i = 0; i < 3; i++) assert.isTrue(await visitar("avisos"));
    assert.equal(await entradasDeAhora("avisos"), antes + 3);
  });

  it("RF-TAL-24: lo contado no guarda ningún dato de quien visitó ni de un aviso o un negocio", async () => {
    await comoSuperusuario(db);
    const r = await db.query<{ c: string }>(
      `select column_name as c from information_schema.columns
        where table_schema = 'control' and table_name = 'visita_por_hora'`,
    );
    const columnas = r.rows.map((f) => f.c);
    assert.includeMembers(columnas, [
      "dia",
      "hora",
      "pais_codigo",
      "tipo_de_pagina_codigo",
      "origen_codigo",
      "equipo",
      "entradas",
    ]);
    const prohibidas = columnas.filter((c) =>
      /(^|_)(navegador|direccion|ip|cuenta|persona|sesion|aviso|negocio|tenant|cookie|huella)(_|$)/.test(
        c,
      ),
    );
    assert.deepEqual(prohibidas, [], "el contador guarda algo que nombra a alguien");
  });

  it("RF-TAL-24: dos visitas a dos avisos de dos negocios dan «Un aviso» con 2, sin el nombre de ninguno", async () => {
    await sembrarZona();
    const antes = await entradasDeAhora("aviso");
    // La puerta no recibe qué aviso ni de qué negocio: solo el tipo de página.
    assert.isTrue(await visitar("aviso"));
    assert.isTrue(await visitar("aviso"));
    assert.equal(await entradasDeAhora("aviso"), antes + 2);
    await comoSuperusuario(db);
    const args = await db.query<{ a: string }>(
      `select pg_catalog.pg_get_function_arguments(p.oid) as a
         from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'empleo' and p.proname = 'anotar_visita'`,
    );
    assert.lengthOf(args.rows, 1);
    assert.notMatch(args.rows[0]?.a ?? "", /aviso|negocio|tenant|cuenta/);
  });

  it("RF-TAL-24: un navegador de la lista de robots no se cuenta", async () => {
    await sembrarZona();
    const antes = await entradasDeAhora("avisos");
    assert.isFalse(await visitar("avisos", ROBOT));
    assert.equal(await entradasDeAhora("avisos"), antes);
  });

  it("RF-TAL-24: un pedido sin navegador no se cuenta: no es un texto del catálogo de robots", async () => {
    await sembrarZona();
    const antes = await entradasDeAhora("avisos");
    assert.isFalse(await visitar("avisos", ""));
    assert.equal(await entradasDeAhora("avisos"), antes);
  });

  it("RF-TAL-24: una página, un origen o un equipo que no están en el catálogo no se cuentan (22023)", async () => {
    await sembrarZona();
    for (const [tipo, origen, equipoDeLaVisita] of [
      ["no_existe", "directo", "celular"],
      ["avisos", "no_existe", "celular"],
      ["avisos", "directo", "reloj"],
    ]) {
      await db.exec("begin");
      try {
        await comoRol(db, "coddvisor_app");
        const e = await codigoDeError(db, "select empleo.anotar_visita($1, $2, $3, $4, $5)", [
          PAIS,
          tipo,
          origen,
          equipoDeLaVisita,
          NAVEGADOR,
        ]);
        assert.equal(e, "22023", `${tipo} ${origen} ${equipoDeLaVisita}`);
      } finally {
        await db.exec("rollback");
      }
    }
  });

  it.fails("RF-TAL-24: un día sin visitas en la semana que se mira da cero", async () => {
    await sembrarZona();
    assert.isTrue(await visitar("avisos"));
    const cifras = await equipo(db, "solo_cifras");
    const dias = await enEquipo(db, cifras, async () => {
      const r = await db.query<{ inicio: string; visitas: number }>(
        `select c.inicio::text as inicio, c.visitas::int as visitas
           from empleo.cifras_de_talento(
             (pg_catalog.now() at time zone $1)::date - 6,
             (pg_catalog.now() at time zone $1)::date,
             'dia') c
          order by c.inicio`,
        [ZONA],
      );
      return r.rows;
    });
    assert.lengthOf(dias, 7, "la semana tiene sus siete días, también los que no tuvieron visitas");
    assert.isAbove(dias.at(-1)?.visitas ?? 0, 0, "hoy tiene la visita");
    assert.equal(dias[0]?.visitas, 0, "hace seis días no hubo visitas en este país");
  });
});
