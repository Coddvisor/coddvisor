// RNF-PRI-06 (R21, T1): el inventario de datos personales nombra cada columna
// marcada [personal] o [sensible] de cada base, con las bases donde existe, y
// nada más. Se compara en los dos sentidos con la base migrada de verdad: el
// inventario no dice de menos ni de más. Los lugares fuera de la base los
// revisa herramientas/inventario-de-datos-personales.test.ts.
import { assert, beforeAll, describe, it } from "vitest";
import { BASES, NOMBRES_DE_BASES } from "../bases.ts";
import {
  type ColumnaDelInventario,
  columnasMarcadas,
  compararColumnas,
  leerInventario,
  politicasSembradas,
} from "../inventario.ts";
import { baseMigrada } from "./apoyo.ts";

const TALENTO = BASES["talento-comunidad"].proyecto;
const GESTION = BASES.gestion.proyecto;

/** Una fila completa del inventario, con las bases que se le den. */
function fila(columna: string, bases: readonly string[]): ColumnaDelInventario {
  return {
    columna,
    bases,
    de_quien: "La persona que entra.",
    para: "Saber a quién se le muestra lo suyo.",
    plazo: { regla: "Mientras la cuenta exista." },
    al_olvidar: "Se vacía.",
  };
}

describe("RNF-PRI-06: el comparador de las columnas, con inventarios armados", () => {
  it("RNF-PRI-06: una columna marcada que el inventario no nombra es una falta que dice la columna y la base", () => {
    const faltas = compararColumnas([], { [TALENTO]: ["empleo.perfil_postulante.celular"] }, {});
    assert.deepStrictEqual(faltas, [
      `empleo.perfil_postulante.celular, en ${TALENTO}: está marcada como dato personal y el inventario no la nombra con esa base`,
    ]);
  });

  it("RNF-PRI-06: una columna que el inventario nombra y ya no existe o ya no está marcada en esa base es una falta", () => {
    const faltas = compararColumnas(
      [fila("empleo.perfil_postulante.apodo", [TALENTO])],
      { [TALENTO]: [] },
      {},
    );
    assert.deepStrictEqual(faltas, [
      `empleo.perfil_postulante.apodo, en ${TALENTO}: el inventario la nombra y en esa base no existe o no está marcada como dato personal`,
    ]);
  });

  it("RNF-PRI-06: una columna de las dos bases se nombra con las dos; nombrada con una, falta la otra", () => {
    const marcadas = { [TALENTO]: ["nucleo.tenant.nombre"], [GESTION]: ["nucleo.tenant.nombre"] };
    assert.deepStrictEqual(
      compararColumnas([fila("nucleo.tenant.nombre", [TALENTO])], marcadas, {}),
      [
        `nucleo.tenant.nombre, en ${GESTION}: está marcada como dato personal y el inventario no la nombra con esa base`,
      ],
    );
    assert.deepStrictEqual(
      compararColumnas([fila("nucleo.tenant.nombre", [TALENTO, GESTION])], marcadas, {}),
      [],
    );
  });

  it("RNF-PRI-06: una columna que vive solo en la base de Talento no se pide en la del ERP", () => {
    const marcadas = { [TALENTO]: ["empleo.perfil_postulante.celular"], [GESTION]: [] };
    assert.deepStrictEqual(
      compararColumnas([fila("empleo.perfil_postulante.celular", [TALENTO])], marcadas, {}),
      [],
    );
  });

  it("RNF-PRI-06: una fila que nombra una base que no existe, o la misma columna dos veces, es una falta", () => {
    const faltas = compararColumnas(
      [fila("nucleo.tenant.nombre", ["coddvisor-otra"]), fila("nucleo.tenant.nombre", [TALENTO])],
      { [TALENTO]: ["nucleo.tenant.nombre"] },
      {},
    );
    assert.include(
      faltas,
      "nucleo.tenant.nombre: nombra la base coddvisor-otra, que no está en paquetes/base/bases.ts",
    );
    assert.include(faltas, "nucleo.tenant.nombre: está más de una vez en el inventario");
  });

  it("RNF-PRI-06: una fila sin de quién es, para qué, cuánto tiempo o qué pasa al olvidar es una falta", () => {
    const incompleta = {
      ...fila("nucleo.tenant.nombre", [TALENTO]),
      de_quien: " ",
      plazo: {},
    };
    const faltas = compararColumnas([incompleta], { [TALENTO]: ["nucleo.tenant.nombre"] }, {});
    assert.deepStrictEqual(faltas, [
      "nucleo.tenant.nombre: le falta de_quien",
      "nucleo.tenant.nombre: su plazo dice una política («politica») o una regla escrita («regla»), una de las dos",
    ]);
  });

  it("RNF-PRI-06: un plazo que cita una política que no está sembrada en empleo.politica es una falta", () => {
    const conPolitica = (politica: string) => ({
      ...fila("empleo.perfil_postulante.celular", [TALENTO]),
      plazo: { politica, desde: "Su última entrada." },
    });
    const marcadas = { [TALENTO]: ["empleo.perfil_postulante.celular"] };
    const politicas = { [TALENTO]: ["talento.dias_perfil_sin_uso"] };
    assert.deepStrictEqual(
      compararColumnas([conPolitica("talento.dias_inventados")], marcadas, politicas),
      [
        `empleo.perfil_postulante.celular: su plazo cita la política talento.dias_inventados, que no está sembrada en empleo.politica de ${TALENTO}`,
      ],
    );
    assert.deepStrictEqual(
      compararColumnas([conPolitica("talento.dias_perfil_sin_uso")], marcadas, politicas),
      [],
    );
  });

  it("RNF-PRI-06: una columna de las dos bases no cita una política que solo está sembrada en una", () => {
    const enLasDos = {
      ...fila("nucleo.tenant.nombre", [TALENTO, GESTION]),
      plazo: { politica: "talento.dias_perfil_sin_uso", desde: "Su última entrada." },
    };
    const marcadas = { [TALENTO]: ["nucleo.tenant.nombre"], [GESTION]: ["nucleo.tenant.nombre"] };
    assert.deepStrictEqual(
      compararColumnas([enLasDos], marcadas, {
        [TALENTO]: ["talento.dias_perfil_sin_uso"],
        [GESTION]: [],
      }),
      [
        `nucleo.tenant.nombre: su plazo cita la política talento.dias_perfil_sin_uso, que no está sembrada en empleo.politica de ${GESTION}`,
      ],
    );
  });

  it("RNF-PRI-06: una fila sin bases, o con la misma base dos veces, es una falta", () => {
    const vacia = fila("empleo.inventada.celular", []);
    const faltas = compararColumnas(
      [vacia, fila("nucleo.tenant.nombre", [TALENTO, TALENTO])],
      { [TALENTO]: ["nucleo.tenant.nombre"] },
      {},
    );
    assert.include(faltas, "empleo.inventada.celular: no nombra ninguna base");
    assert.include(faltas, `nucleo.tenant.nombre: nombra la base ${TALENTO} más de una vez`);
    // Sin el campo, como puede venir del JSON.
    const { bases: _sinBases, ...sinCampo } = vacia;
    assert.include(
      compararColumnas([sinCampo as ColumnaDelInventario], {}, {}),
      "empleo.inventada.celular: no nombra ninguna base",
    );
  });

  it("RNF-PRI-06: un plazo con política sin «desde», con regla y «desde», o con una clave que no se conoce, es una falta", () => {
    const conPlazo = (plazo: object) => ({
      ...fila("empleo.perfil_postulante.celular", [TALENTO]),
      plazo,
    });
    const faltas = (plazo: object) =>
      compararColumnas(
        [conPlazo(plazo)],
        { [TALENTO]: ["empleo.perfil_postulante.celular"] },
        { [TALENTO]: ["talento.dias_perfil_sin_uso"] },
      );
    assert.deepStrictEqual(faltas({ politica: "talento.dias_perfil_sin_uso" }), [
      "empleo.perfil_postulante.celular: su plazo cita una política y no dice desde cuándo corre («desde»)",
    ]);
    assert.deepStrictEqual(faltas({ regla: "Mientras exista.", desde: "Hoy." }), [
      "empleo.perfil_postulante.celular: su plazo es una regla escrita y dice «desde», que solo va con una política",
    ]);
    assert.deepStrictEqual(faltas({ regla: "Mientras exista.", politca: "talento.x" }), [
      "empleo.perfil_postulante.celular: su plazo tiene la clave «politca», y solo puede tener politica, desde o regla",
    ]);
  });

  it("RNF-PRI-06: un plazo que cita una política que no mide días ni horas es una falta", () => {
    const faltas = compararColumnas(
      [
        {
          ...fila("empleo.perfil_postulante.celular", [TALENTO]),
          plazo: { politica: "talento.edad_minima", desde: "Su última entrada." },
        },
      ],
      { [TALENTO]: ["empleo.perfil_postulante.celular"] },
      { [TALENTO]: ["talento.edad_minima"] },
    );
    assert.deepStrictEqual(faltas, [
      "empleo.perfil_postulante.celular: su plazo cita la política talento.edad_minima, que no es un plazo: su clave no dice días ni horas (talento.dias_…, talento.horas_…)",
    ]);
  });
});

describe("RNF-PRI-06: el inventario real, contra cada base migrada", () => {
  const marcadas: Record<string, string[]> = {};
  const politicas: Record<string, string[]> = {};
  beforeAll(async () => {
    for (const base of NOMBRES_DE_BASES) {
      const db = await baseMigrada(base);
      try {
        const consultar = async <T>(sql: string) => (await db.query<T>(sql)).rows;
        marcadas[BASES[base].proyecto] = await columnasMarcadas(consultar);
        politicas[BASES[base].proyecto] = await politicasSembradas(consultar);
      } finally {
        await db.close();
      }
    }
  }, 300_000);

  it("RNF-PRI-06: lee las marcas de verdad: la base de Talento tiene columnas marcadas", () => {
    const deTalento = marcadas[TALENTO] ?? [];
    const delErp = marcadas[GESTION] ?? [];
    assert.include(deTalento, "empleo.perfil_postulante.celular");
    assert.include(delErp, "nucleo.tenant.nombre");
    assert.notInclude(delErp, "empleo.perfil_postulante.celular");
  });

  it("RNF-PRI-06: lee las políticas de cada base: la del ERP no tiene empleo.politica", () => {
    assert.include(politicas[TALENTO] ?? [], "talento.dias_perfil_sin_uso");
    assert.deepStrictEqual(politicas[GESTION], []);
  });

  it("RNF-PRI-06: el inventario nombra cada columna marcada de cada base, y nada más", async () => {
    const { tablas } = await leerInventario();
    assert.deepStrictEqual(compararColumnas(tablas, marcadas, politicas), []);
  });
});
