// RF-TAL-24: las cifras de Talento que ve el equipo (R13, solicitud 2, T14).
// Plan: arquitectura/talento/rondas/r13-el-panel-del-equipo, decisión 5.
//
// empleo.cifras_de_talento(país, desde, hasta, unidad) devuelve, en vivo y en
// la zona del país, la serie por día o por hora (visitas, postulaciones y
// respondidas a tiempo), lo más visto, de dónde llegan y desde qué equipo, y
// lo de ahora: negocios verificados y avisos abiertos y pausados. Todo son
// sumas: ningún nombre de una persona ni de un negocio. La pide una persona
// del equipo cuyo rol ve las cifras, con su segundo paso.
//
// Nacieron con `it.fails` (T14); T15 trajo las cifras y las volvió normales.
// Corre con PGlite (PostgreSQL 17).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario } from "./apoyo.ts";
import {
  avisoVisible,
  type Equipo,
  enEquipo,
  enNegocio,
  equipo,
  equipoSinAbrir,
  LLAVE,
  negocioNuevo,
  postulacionCon,
  sembrarTalento,
} from "./talento.ts";

let db: PGlite;
let revisa: Equipo;
let cifras: Equipo;
const PAIS = "XA";
const ZONA = "America/Lima";

interface Periodo {
  inicio: string;
  visitas: number;
  postulaciones: number;
  respondidasATiempo: number;
}
interface Cifras {
  serie: Periodo[];
  paginas: { codigo: string; visitas: number }[];
  origenes: { codigo: string; visitas: number }[];
  equipos: { codigo: string; visitas: number }[];
  negociosVerificados: number;
  avisosAbiertos: number;
  avisosPausados: number;
}

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await db.query(
    `insert into nucleo.parametro_legal (pais_codigo, clave, vigente_desde, tipo, valor, norma_fuente)
       values ($1, 'pais.zona_horaria', '2000-01-01', 'texto', $2, 'zona de prueba') on conflict do nothing`,
    [PAIS, ZONA],
  );
  revisa = await equipo(db);
  cifras = await equipo(db, "solo_cifras");
});
afterAll(async () => {
  await db.close();
});

/** El día de hoy en la zona del país, menos n días, en AAAA-MM-DD. */
async function hoyMenos(n: number): Promise<string> {
  await comoSuperusuario(db);
  const r = await db.query<{ d: string }>(
    "select ((pg_catalog.now() at time zone $1)::date - $2::int)::text as d",
    [ZONA, n],
  );
  return r.rows[0]?.d as string;
}

/** Las cifras, como las pide una persona del equipo. */
function pedir(t: Equipo, desde: string, hasta: string, unidad: "dia" | "hora"): Promise<Cifras> {
  return enEquipo(db, t, async () => {
    const r = await db.query<{ c: Cifras }>(
      "select empleo.cifras_de_talento($1, $2::date, $3::date, $4) as c",
      [PAIS, desde, hasta, unidad],
    );
    return r.rows[0]?.c as Cifras;
  });
}

const deHoy = (c: Cifras) => c.serie.at(-1) as Periodo;

describe("RF-TAL-24: las cifras de Talento", () => {
  it("RF-TAL-24: una postulación sin respuesta y otra respondida a tiempo cuentan hoy, por día", async () => {
    const hoy = await hoyMenos(0);
    const antes = deHoy(await pedir(cifras, await hoyMenos(6), hoy, "dia"));
    await postulacionCon(db, revisa, "me_interesa");
    await postulacionCon(db, revisa, null);
    const c = await pedir(cifras, await hoyMenos(6), hoy, "dia");
    assert.lengthOf(c.serie, 7, "la semana tiene sus siete días");
    assert.equal(deHoy(c).inicio, hoy);
    assert.equal(deHoy(c).postulaciones, antes.postulaciones + 2);
    assert.equal(deHoy(c).respondidasATiempo, antes.respondidasATiempo + 1);
  });

  it("RF-TAL-24: por hora, el día tiene sus 24 horas y la de ahora lleva la postulación", async () => {
    const hoy = await hoyMenos(0);
    const antes = await pedir(cifras, hoy, hoy, "hora");
    await postulacionCon(db, revisa, null);
    const c = await pedir(cifras, hoy, hoy, "hora");
    assert.lengthOf(c.serie, 24);
    const suma = (x: Cifras) => x.serie.reduce((s, p) => s + p.postulaciones, 0);
    assert.equal(suma(c), suma(antes) + 1);
    await comoSuperusuario(db);
    const hora = (
      await db.query<{ h: string }>(
        "select to_char(pg_catalog.now() at time zone $1, 'YYYY-MM-DD\"T\"HH24:00') as h",
        [ZONA],
      )
    ).rows[0]?.h;
    const ahora = c.serie.find((p) => p.inicio === hora);
    assert.isDefined(ahora, `no está la hora ${hora}`);
  });

  it("RF-TAL-24: los negocios verificados y los avisos abiertos y pausados son los de ahora", async () => {
    const hoy = await hoyMenos(0);
    const antes = await pedir(cifras, hoy, hoy, "dia");
    const g = await negocioNuevo(db);
    await avisoVisible(db, g, revisa);
    const abierto = await pedir(cifras, hoy, hoy, "dia");
    assert.equal(abierto.negociosVerificados, antes.negociosVerificados + 1);
    assert.equal(abierto.avisosAbiertos, antes.avisosAbiertos + 1);
    // Su RUC deja de estar habido: el aviso se pausa y el negocio deja de estar verificado.
    await enNegocio(db, g, () =>
      db.query(
        "select empleo.anotar_verificacion((select e.identificador_tributario from nucleo.empresa e where e.tenant_id = nucleo.tenant_actual()), 'no_habido', false, 'prueba', now())",
      ),
    );
    const pausado = await pedir(cifras, hoy, hoy, "dia");
    assert.equal(pausado.negociosVerificados, antes.negociosVerificados);
    assert.equal(pausado.avisosAbiertos, antes.avisosAbiertos);
    assert.equal(pausado.avisosPausados, antes.avisosPausados + 1);
  });

  it("RF-TAL-24: ninguna cifra nombra a un negocio, a un aviso ni a una persona", async () => {
    const g = await negocioNuevo(db, {
      nombre: "Panadería Nombre Que No Sale",
      ruc: `ruc-${crypto.randomUUID()}`,
      direccion: "Calle Que No Sale 123",
    });
    const aviso = await avisoVisible(db, g, revisa);
    const caso = await postulacionCon(db, revisa, "me_interesa");
    const texto = JSON.stringify(await pedir(cifras, await hoyMenos(6), await hoyMenos(0), "dia"));
    for (const nombra of [
      "Panadería Nombre Que No Sale",
      "Calle Que No Sale",
      g.negocio,
      g.cuenta,
      aviso,
      caso.aviso,
      caso.cuenta,
      caso.id,
    ]) {
      assert.notInclude(texto, nombra);
    }
  });
});

describe("RF-TAL-24: quién recibe las cifras", () => {
  it("RF-TAL-24: quien solo ve las cifras las recibe, y mirarlas no anota nada", async () => {
    await comoSuperusuario(db);
    const contar = async () =>
      (await db.query<{ n: number }>("select count(*)::int as n from control.lectura_del_equipo"))
        .rows[0]?.n;
    const antes = await contar();
    const c = await pedir(cifras, await hoyMenos(0), await hoyMenos(0), "dia");
    assert.lengthOf(c.serie, 1);
    await comoSuperusuario(db);
    assert.equal(await contar(), antes);
  });

  it("RF-TAL-24: una cuenta que no es del equipo, o una del equipo sin el código y con una entrada vieja, no las recibe (CV052); recién entrada, sí", async () => {
    const hoy = await hoyMenos(0);
    const pedirSin = async (abrir?: Equipo): Promise<string | null> => {
      await db.exec("begin");
      try {
        await comoRol(db, "coddvisor_app");
        if (abrir) {
          await db.query("select portero.abrir_equipo($1, $2, $3)", [
            LLAVE,
            abrir.cuenta,
            abrir.sesion,
          ]);
        }
        return await codigoDeError(
          db,
          "select empleo.cifras_de_talento($1, $2::date, $3::date, 'dia')",
          [PAIS, hoy, hoy],
        );
      } finally {
        await db.exec("rollback");
      }
    };
    assert.equal(await pedirSin(), "CV052", "sin nadie del equipo abierto");
    assert.equal(
      await pedirSin(await equipoSinAbrir(db, "solo_cifras")),
      "CV052",
      "sin el código, 13 horas después de entrar",
    );
    assert.isNull(await pedirSin(await equipo(db, "solo_cifras", false)), "recién entrada");
  });
});
