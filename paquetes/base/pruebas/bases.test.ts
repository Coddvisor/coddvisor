// Lo que recibe cada base (BD-15, RNF-PRO-05). La base pública,
// coddvisor-talento-comunidad, recibe exactamente lo que dice su sello: ni una
// migración más, ni una menos, y cada una con la huella que se selló. Cada
// base junta sus carpetas, y el lugar de un archivo dice a qué base llega
// (plan del paso 7, D3).
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, assert, describe, it } from "vitest";
import { CARPETAS_DE_MIGRACIONES, LO_DESPACHADO, revisarCarpetas } from "../bases.ts";
import { huella } from "../candado.ts";
import { leerCandado, migracionesDe } from "../publico.ts";
import { todoElCodigo } from "../sql.ts";
import { RETIRO } from "./retiro.ts";

describe("RNF-PRO-05, BD-15: lo que recibe la base pública", () => {
  it("la lista de la base pública son exactamente las entradas de migraciones.candado.json, con sus huellas", async () => {
    const lista = await migracionesDe("talento-comunidad");
    const candado = await leerCandado("talento-comunidad");
    assert.deepStrictEqual(
      Object.fromEntries(lista.map((m) => [m.nombre, huella(m.sql)])),
      candado,
    );
  });

  it("la lista va en orden por la fecha del nombre", async () => {
    const nombres = (await migracionesDe("talento-comunidad")).map((m) => m.nombre);
    assert.deepStrictEqual(nombres, [...nombres].sort());
  });
});

/** Una raíz de paquetes/base inventada, con un archivo en cada carpeta que se pida. */
async function raizCon(archivos: Readonly<Record<string, string>>): Promise<string> {
  const raiz = await mkdtemp(join(tmpdir(), "coddvisor-bases-"));
  temporales.push(raiz);
  for (const c of CARPETAS_DE_MIGRACIONES) await mkdir(join(raiz, c));
  for (const [ruta, sql] of Object.entries(archivos)) {
    await mkdir(join(raiz, ruta, ".."), { recursive: true });
    await writeFile(join(raiz, ruta), sql);
  }
  return `${raiz}/`;
}
const temporales: string[] = [];
afterEach(async () => {
  for (const t of temporales.splice(0)) await rm(t, { recursive: true, force: true });
});

const ARCHIVOS = {
  "migraciones/20260101000000_despachada.sql": "select 1;",
  "migraciones-comun/20270201000000_comun.sql": "select 2;",
  "migraciones-talento-comunidad/20270202000000_de_talento.sql": "select 3;",
  "migraciones-gestion/20270203000000_del_erp.sql": "select 4;",
};

describe("RNF-PRO-05, BD-15: cada carpeta llega solo a su base (D3)", () => {
  it("ningún archivo del ERP llega a la base pública", async () => {
    const raiz = await raizCon(ARCHIVOS);
    const nombres = (await migracionesDe("talento-comunidad", raiz)).map((m) => m.nombre);
    assert.deepStrictEqual(nombres, [
      "20260101000000_despachada.sql",
      "20270201000000_comun.sql",
      "20270202000000_de_talento.sql",
    ]);
  });

  it("ninguno de la base pública llega al ERP", async () => {
    const raiz = await raizCon(ARCHIVOS);
    const nombres = (await migracionesDe("gestion", raiz)).map((m) => m.nombre);
    assert.deepStrictEqual(nombres, [
      "20260101000000_despachada.sql",
      "20270201000000_comun.sql",
      "20270203000000_del_erp.sql",
    ]);
  });

  it("cada base junta sus carpetas por la fecha del nombre, no por la carpeta", async () => {
    const raiz = await raizCon({
      "migraciones-gestion/20270301000000_primero_del_erp.sql": "select 1;",
      "migraciones-comun/20270302000000_despues_comun.sql": "select 2;",
    });
    const nombres = (await migracionesDe("gestion", raiz)).map((m) => m.nombre);
    assert.deepStrictEqual(nombres, [
      "20270301000000_primero_del_erp.sql",
      "20270302000000_despues_comun.sql",
    ]);
  });

  // La base del ERP nace sin el esquema empleo: después de su retiro, una
  // migración que lo nombre la detiene. Pasó el 22-dic-2026: #594 (R8) y #578,
  // que cerró la carpeta, pasaron cada una por su lado y chocaron en main.
  const deEmpleoTrasElRetiro = async (raiz?: string) => {
    const lista = await migracionesDe("gestion", raiz);
    assert.include(
      lista.map((m) => m.nombre),
      RETIRO,
    );
    return lista
      .filter((m) => m.nombre > RETIRO)
      .filter((m) => todoElCodigo(m.sql).some((c) => /\bempleo\./i.test(c)))
      .map((m) => m.nombre);
  };

  it("después del retiro, ninguna migración que nombra el esquema empleo llega al ERP", async () => {
    assert.deepStrictEqual(await deEmpleoTrasElRetiro(), []);
  });

  it("una de Talento en una carpeta que llega al ERP se ve, también dentro de una función; un comentario no cuenta", async () => {
    const raiz = await raizCon({
      [`migraciones-gestion/${RETIRO}`]: "drop schema empleo cascade;",
      "migraciones/20270105000000_en_lo_despachado.sql": "alter table empleo.aviso add x int;",
      "migraciones-comun/20270105000001_en_una_funcion.sql":
        "create function nucleo.f() returns int language sql as $$ select 1 from empleo.aviso $$;",
      "migraciones-comun/20270105000002_comentario.sql": "-- como empleo.aviso\nselect 1;",
      "migraciones-talento-comunidad/20270105000003_en_su_carpeta.sql": "drop table empleo.aviso;",
    });
    assert.deepStrictEqual(await deEmpleoTrasElRetiro(raiz), [
      "20270105000000_en_lo_despachado.sql",
      "20270105000001_en_una_funcion.sql",
    ]);
  });

  it("las carpetas de verdad no tienen faltas", async () => {
    assert.deepStrictEqual(await revisarCarpetas(), []);
  });
});

describe("BD-15: lo despachado está cerrado, y no hay carpetas ni subcarpetas sueltas (D3)", () => {
  it("un archivo nuevo en lo despachado es una falta, y el mensaje nombra las carpetas correctas", async () => {
    const raiz = await raizCon({ "migraciones/20991231000000_nueva_en_lo_viejo.sql": "select 1;" });
    const faltas = await revisarCarpetas(raiz, { ...LO_DESPACHADO, cuantas: 1 });
    assert.lengthOf(faltas, 1);
    assert.match(faltas[0] ?? "", /20991231000000_nueva_en_lo_viejo\.sql/);
    assert.match(faltas[0] ?? "", /migraciones-talento-comunidad\//);
    assert.match(faltas[0] ?? "", /migraciones-comun\//);
    assert.match(faltas[0] ?? "", /migraciones-gestion\//);
  });

  it("un archivo de fecha vieja agregado a lo despachado también es una falta", async () => {
    const raiz = await raizCon({
      "migraciones/20200101000000_vieja.sql": "select 1;",
      "migraciones/20200102000000_colada.sql": "select 2;",
    });
    const faltas = await revisarCarpetas(raiz, {
      ultima: "20200102000000_colada.sql",
      cuantas: 1,
    });
    assert.lengthOf(faltas, 1);
    assert.match(faltas[0] ?? "", /tiene 2 archivos y lo ya despachado son 1/);
    assert.match(faltas[0] ?? "", /migraciones-talento-comunidad\//);
  });

  it("una carpeta migraciones* que no está en bases.ts es una falta", async () => {
    const raiz = await raizCon({ "migraciones-ventas/20270101000000_otra.sql": "select 1;" });
    const faltas = await revisarCarpetas(raiz, { ultima: "", cuantas: 0 });
    assert.lengthOf(faltas, 1);
    assert.match(faltas[0] ?? "", /migraciones-ventas/);
    assert.match(faltas[0] ?? "", /migraciones-gestion\//);
  });

  it("una subcarpeta dentro de una carpeta de migraciones es una falta: nadie la lee", async () => {
    const raiz = await raizCon({
      "migraciones-gestion/caja/20270101000000_apertura.sql": "select 1;",
    });
    const faltas = await revisarCarpetas(raiz, { ultima: "", cuantas: 0 });
    assert.lengthOf(faltas, 1);
    assert.match(faltas[0] ?? "", /migraciones-gestion\/caja/);
  });
});
