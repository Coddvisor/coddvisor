// Un sello por base (plan del paso 7, D2). Cada sello lista lo que recibe su
// base, y revisarCandado corre una vez por base, contra el sello de esa base en
// main. Un cambio común entra en los dos sellos con la misma huella.
import { assert, describe, it } from "vitest";
import type { Migracion } from "../aplicar.ts";
import {
  BASES,
  type Base,
  COMUN,
  carpetaDeCadaMigracion,
  DESPACHADO,
  NOMBRES_DE_BASES,
} from "../bases.ts";
import {
  type Candado,
  huella,
  leerCandado,
  revisarCandado,
  revisarSellos,
  selloDeMain,
  textoDelCandado,
} from "../candado.ts";

const m = (nombre: string, sql = "set local lock_timeout = '1s';\nselect 1;"): Migracion => ({
  nombre,
  sql,
});
const sellado = (...ms: Migracion[]): Candado =>
  Object.fromEntries(ms.map((x) => [x.nombre, huella(x.sql)]));
const revisar = (
  base: Base,
  migraciones: Migracion[],
  candado: Candado,
  candadoDeMain: Candado = {},
): string[] =>
  revisarCandado({
    base,
    migraciones,
    candado,
    candadoDeMain,
    correcciones: [],
    textoDelArchivo: textoDelCandado(candado),
  });

const DESPACHADA = m("20260101000000_despachada.sql");
const DEL_ERP = m("20270203000000_del_erp.sql");

describe("BD-15, CT-01: cada base contra su sello de main (D2)", () => {
  for (const base of NOMBRES_DE_BASES) {
    const { sello, correcciones } = BASES[base];
    it(`${base}: una migración sin sellar es una falta`, () => {
      const faltas = revisar(base, [DESPACHADA, DEL_ERP], sellado(DESPACHADA));
      assert.include(faltas.join("\n"), `${DEL_ERP.nombre}: no está sellada`);
    });

    it(`${base}: una migración editada después de sellarse es una falta, y nombra ${correcciones}`, () => {
      const editada = m(DESPACHADA.nombre, "select 2;");
      const deMain = sellado(DESPACHADA);
      const faltas = revisar(base, [editada], sellado(editada), deMain);
      assert.include(faltas.join("\n"), `la única excepción va en ${correcciones}`);
    });

    it(`${base}: una migración borrada es una falta`, () => {
      const faltas = revisar(base, [], sellado(DESPACHADA), sellado(DESPACHADA));
      assert.include(faltas.join("\n"), `${DESPACHADA.nombre}: está en el candado`);
    });

    it(`${base}: una migración nueva con fecha anterior a lo último de main es una falta`, () => {
      const vieja = m("20251231000000_vieja.sql");
      const faltas = revisar(
        base,
        [DESPACHADA, vieja],
        sellado(DESPACHADA, vieja),
        sellado(DESPACHADA),
      );
      assert.include(faltas.join("\n"), `${vieja.nombre}: es nueva y su fecha es anterior`);
    });

    // main corrigió una migración, con su anotación (la excepción de BD-15).
    const corregida = m(DESPACHADA.nombre, "select 'corregida';");
    const conLoQueTrae = (enLaRama: Migracion, trae: Candado): string[] =>
      revisarCandado({
        base,
        migraciones: [enLaRama],
        candado: sellado(enLaRama),
        candadoDeMain: sellado(corregida),
        candadosQueTrae: [trae],
        correcciones: [],
        textoDelArchivo: textoDelCandado(sellado(enLaRama)),
      });

    it(`${base}: si main corrigió una migración y la rama trae la de antes, sin tocarla, no es una falta`, () => {
      assert.deepStrictEqual(conLoQueTrae(DESPACHADA, sellado(DESPACHADA)), []);
    });

    it(`${base}: si la rama ya trae la corregida y vuelve a la de antes, es una falta`, () => {
      const faltas = conLoQueTrae(DESPACHADA, sellado(corregida));
      assert.lengthOf(faltas, 1);
      assert.include(faltas[0] ?? "", `${DESPACHADA.nombre}: ya estaba sellada en main`);
    });

    it(`${base}: un sello mal escrito nombra ${sello}`, () => {
      const faltas = revisarCandado({
        base,
        migraciones: [DESPACHADA],
        candado: sellado(DESPACHADA),
        candadoDeMain: {},
        correcciones: [],
        textoDelArchivo: "{}",
      });
      assert.match(faltas[0] ?? "", new RegExp(`^${sello.replace(".", "\\.")}: no está escrito`));
    });
  }

  it("el mensaje del ERP nombra migraciones-gestion.candado.json y migraciones-gestion.correcciones.json", () => {
    const editada = m(DESPACHADA.nombre, "select 2;");
    const texto = revisarCandado({
      base: "gestion",
      migraciones: [editada],
      candado: sellado(editada),
      candadoDeMain: sellado(DESPACHADA),
      correcciones: [],
      textoDelArchivo: "{}",
    }).join("\n");
    assert.include(texto, "migraciones-gestion.candado.json");
    assert.include(texto, "migraciones-gestion.correcciones.json");
    assert.notInclude(texto, " migraciones.candado.json");
  });
});

describe("CT-01: el sello de main de cada base (D2)", () => {
  const donde = new Map([
    [DESPACHADA.nombre, DESPACHADO],
    ["20270202000000_de_talento.sql", "migraciones-talento-comunidad"],
    ["20270201000000_comun.sql", COMUN],
  ]);
  const publico: Candado = {
    [DESPACHADA.nombre]: "a",
    "20270201000000_comun.sql": "b",
    "20270202000000_de_talento.sql": "c",
  };

  it("si main ya tiene el sello de la base, se usa ese", () => {
    const delErp: Candado = { [DESPACHADA.nombre]: "a" };
    const leer = (s: string) => (s === BASES.gestion.sello ? delErp : publico);
    assert.deepStrictEqual(selloDeMain("gestion", leer, donde), delErp);
  });

  it("si main no tiene el sello del ERP, se usa el de la base pública sin lo que es solo de ella", () => {
    const leer = (s: string) => (s === BASES.gestion.sello ? undefined : publico);
    assert.deepStrictEqual(selloDeMain("gestion", leer, donde), {
      [DESPACHADA.nombre]: "a",
      "20270201000000_comun.sql": "b",
    });
  });

  it("si main no tiene ningún sello, no hay nada unido que proteger", () => {
    assert.deepStrictEqual(
      selloDeMain("talento-comunidad", () => undefined, donde),
      {},
    );
  });
});

describe("BD-15: lo que está en los dos sellos (D2, T6)", () => {
  const COMUN_1 = m("20270201000000_comun.sql");
  const PUBLICA = m("20270202000000_de_talento.sql");
  const deLasDos = new Set([DESPACHADA.nombre, COMUN_1.nombre]);

  it("los dos sellos con lo despachado y lo común, con la misma huella, pasan", () => {
    const sellos = {
      "talento-comunidad": sellado(DESPACHADA, COMUN_1, PUBLICA),
      gestion: sellado(DESPACHADA, COMUN_1, DEL_ERP),
    };
    assert.deepStrictEqual(revisarSellos(sellos, deLasDos), []);
  });

  it("un sello armado a mano con una común en uno solo falla", () => {
    const sellos = {
      "talento-comunidad": sellado(DESPACHADA, COMUN_1),
      gestion: sellado(DESPACHADA),
    };
    const faltas = revisarSellos(sellos, deLasDos);
    assert.lengthOf(faltas, 1);
    assert.match(
      faltas[0] ?? "",
      /20270201000000_comun\.sql: es de las dos bases y no está en migraciones-gestion\.candado\.json/,
    );
  });

  it("una misma migración con otra huella en cada sello falla", () => {
    const sellos = {
      "talento-comunidad": sellado(DESPACHADA, COMUN_1),
      gestion: { ...sellado(DESPACHADA), [COMUN_1.nombre]: huella("otra cosa") },
    };
    assert.match(revisarSellos(sellos, deLasDos).join("\n"), /tiene otra huella en/);
  });

  it("una migración de una sola base sellada en los dos falla", () => {
    const sellos = {
      "talento-comunidad": sellado(DESPACHADA, PUBLICA),
      gestion: sellado(DESPACHADA, PUBLICA),
    };
    assert.match(
      revisarSellos(sellos, deLasDos).join("\n"),
      /20270202000000_de_talento\.sql: está en los dos sellos y no es de las dos bases/,
    );
  });
});

// «Las migraciones de verdad» contra main corre en
// herramientas/sellos-contra-main.test.ts, sin la memoria de Turbo. Aquí queda lo
// que solo depende de los archivos.
describe("RNF-PRO-05: los sellos de verdad", () => {
  it("lo que está en los dos sellos tiene la misma huella y es exactamente lo despachado más lo común", async () => {
    const donde = await carpetaDeCadaMigracion();
    const deLasDos = new Set(
      [...donde].filter(([, c]) => c === DESPACHADO || c === COMUN).map(([n]) => n),
    );
    const sellos = {
      "talento-comunidad": await leerCandado("talento-comunidad"),
      gestion: await leerCandado("gestion"),
    };
    assert.deepStrictEqual(revisarSellos(sellos, deLasDos), []);
  });
});
