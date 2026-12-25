// RF-TAL-32 (R20, T5): el buscador de distritos. La persona escribe unas letras y toca el suyo, con su
// provincia al lado. La búsqueda no mira tildes ni mayúsculas, halla por una parte del nombre y entiende
// los nombres conocidos que no son oficiales («sjl», «surco», «gamarra»). Si no halla nada, devuelve vacío
// y la pantalla lo dice.
//
// La lista de abajo es de prueba, chica y a propósito, con códigos inventados: ahí se prueba la búsqueda.
// Al final se busca también en la oficial del INEI, la del paquete del Perú (T19).
import { LISTA_DE_DISTRITOS } from "@coddvisor/pais-pe";
import { assert, describe, it } from "vitest";
import {
  crearBuscadorDeDistritos,
  type DistritoBuscable,
  type NombreConocido,
  plegarParaBuscar,
} from "./distritos.ts";

const LISTA: readonly DistritoBuscable[] = [
  { codigo: "t01", nombre: "Lima", provincia: "Lima" },
  { codigo: "t02", nombre: "Breña", provincia: "Lima" },
  { codigo: "t03", nombre: "La Victoria", provincia: "Lima" },
  { codigo: "t04", nombre: "San Juan de Lurigancho", provincia: "Lima" },
  { codigo: "t05", nombre: "Santiago de Surco", provincia: "Lima" },
  { codigo: "t06", nombre: "Ñaña", provincia: "Lima" },
  { codigo: "t07", nombre: "Limatambo", provincia: "Anta" },
  { codigo: "t08", nombre: "Víctor Larco Herrera", provincia: "Trujillo" },
  { codigo: "t09", nombre: "San Juan Bautista", provincia: "Maynas" },
  { codigo: "t10", nombre: "San Juan Bautista", provincia: "Huamanga" },
  { codigo: "t11", nombre: "Pueblo Libre", provincia: "Lima" },
];

const CONOCIDOS: readonly NombreConocido[] = [
  { codigo: "t04", nombre: "SJL" },
  { codigo: "t05", nombre: "Surco" },
  { codigo: "t03", nombre: "Gamarra" },
];

const buscar = crearBuscadorDeDistritos(LISTA, CONOCIDOS);
const nombres = (texto: string, limite?: number) =>
  buscar(texto, limite).map((r) => `${r.distrito.nombre}, ${r.distrito.provincia}`);

describe("RF-TAL-32: la búsqueda no mira tildes ni mayúsculas", () => {
  it("RF-TAL-32: «brena» halla «Breña», y «BREÑA» y «breña» también", () => {
    for (const texto of ["brena", "BRENA", "breña", "Breña", "BREÑA"]) {
      assert.deepStrictEqual(nombres(texto), ["Breña, Lima"], texto);
    }
  });

  it("RF-TAL-32: la tilde que sobra o la letra suelta con su marca tampoco estorban", () => {
    // «Víctor» se escribe con tilde en la lista y la persona no la pone, o la pone donde no va.
    assert.deepStrictEqual(nombres("victor larco"), ["Víctor Larco Herrera, Trujillo"]);
    assert.deepStrictEqual(nombres("Víctór LARCO"), ["Víctor Larco Herrera, Trujillo"]);
    // La ñ escrita con «n» y una virgulilla suelta (n + U+0303), como la manda un teclado distinto.
    assert.deepStrictEqual(nombres("Bren\u0303a"), ["Breña, Lima"]);
    assert.deepStrictEqual(nombres("nana"), ["Ñaña, Lima"]);
  });

  it("RF-TAL-32: los espacios de más y los signos no cambian el resultado", () => {
    assert.deepStrictEqual(nombres("  san   juan  de lurigancho "), [
      "San Juan de Lurigancho, Lima",
    ]);
    assert.deepStrictEqual(nombres("san-juan, de lurigancho."), ["San Juan de Lurigancho, Lima"]);
  });
});

describe("RF-TAL-32: la búsqueda halla por una parte del nombre", () => {
  it("RF-TAL-32: las primeras letras bastan", () => {
    assert.deepStrictEqual(nombres("lurig"), ["San Juan de Lurigancho, Lima"]);
    // «bre» empieza «Breña» y está dentro de «Libre»: lo que empieza igual va primero.
    assert.deepStrictEqual(nombres("bre"), ["Breña, Lima", "Pueblo Libre, Lima"]);
  });

  it("RF-TAL-32: una palabra del medio sirve, y las partes pueden saltarse palabras", () => {
    assert.deepStrictEqual(nombres("lurigancho"), ["San Juan de Lurigancho, Lima"]);
    assert.deepStrictEqual(nombres("juan lur"), ["San Juan de Lurigancho, Lima"]);
    assert.deepStrictEqual(nombres("san juan lurigancho"), ["San Juan de Lurigancho, Lima"]);
  });

  it("RF-TAL-32: una parte del interior de la palabra también halla, después de lo que empieza igual", () => {
    assert.deepStrictEqual(nombres("ictoria"), ["La Victoria, Lima"]);
    assert.ok(nombres("tambo").includes("Limatambo, Anta"));
  });
});

describe("RF-TAL-32: la búsqueda entiende los nombres conocidos", () => {
  it("RF-TAL-32: «sjl», «surco» y «gamarra» hallan su distrito y dicen por cuál nombre", () => {
    const sjl = buscar("sjl");
    assert.deepStrictEqual(
      sjl.map((r) => r.distrito.codigo),
      ["t04"],
    );
    assert.strictEqual(sjl[0]?.nombreConocido, "SJL");

    const surco = buscar("Surco");
    assert.deepStrictEqual(
      surco.map((r) => r.distrito.codigo),
      ["t05"],
    );
    assert.strictEqual(surco[0]?.nombreConocido, "Surco");

    const gamarra = buscar("GAMARRA");
    assert.deepStrictEqual(
      gamarra.map((r) => r.distrito.codigo),
      ["t03"],
    );
    assert.strictEqual(gamarra[0]?.nombreConocido, "Gamarra");
  });

  it("RF-TAL-32: un nombre conocido también se halla por una parte", () => {
    assert.deepStrictEqual(nombres("gam"), ["La Victoria, Lima"]);
    assert.deepStrictEqual(nombres("sj"), ["San Juan de Lurigancho, Lima"]);
  });

  it("RF-TAL-32: si el nombre oficial ya lo halla, no se dice ningún nombre conocido", () => {
    const resultado = buscar("la victoria");
    assert.deepStrictEqual(
      resultado.map((r) => r.distrito.codigo),
      ["t03"],
    );
    assert.strictEqual(resultado[0] !== undefined && "nombreConocido" in resultado[0], false);
  });

  it("RF-TAL-32: un nombre conocido y la provincia, juntos, hallan el distrito", () => {
    const resultado = buscar("gamarra lima");
    assert.deepStrictEqual(
      resultado.map((r) => r.distrito.codigo),
      ["t03"],
    );
    assert.strictEqual(resultado[0]?.nombreConocido, "Gamarra");
  });

  it("RF-TAL-32: dos nombres conocidos del mismo distrito no lo repiten", () => {
    const otro = crearBuscadorDeDistritos(LISTA, [
      ...CONOCIDOS,
      { codigo: "t04", nombre: "Lurigancho Grande" },
    ]);
    assert.deepStrictEqual(
      otro("lurigancho").map((r) => r.distrito.codigo),
      ["t04"],
    );
  });

  it("RF-TAL-32: un nombre conocido de un código que no está en la lista se ignora", () => {
    const otro = crearBuscadorDeDistritos(LISTA, [
      ...CONOCIDOS,
      { codigo: "t99", nombre: "Fantasma" },
    ]);
    assert.deepStrictEqual(otro("fantasma"), []);
  });
});

describe("RF-TAL-32: si no halla nada, devuelve vacío", () => {
  it("RF-TAL-32: un texto que no está en ningún nombre", () => {
    assert.deepStrictEqual(buscar("zzzz"), []);
    assert.deepStrictEqual(buscar("gamarrita"), []);
  });

  it("RF-TAL-32: sin escribir nada, o solo espacios y signos, no ofrece toda la lista", () => {
    for (const texto of ["", "   ", ".", " - , "]) {
      assert.deepStrictEqual(buscar(texto), [], JSON.stringify(texto));
    }
  });

  it("RF-TAL-32: con una lista vacía tampoco halla, y no falla", () => {
    assert.deepStrictEqual(crearBuscadorDeDistritos([], [])("lima"), []);
    assert.deepStrictEqual(crearBuscadorDeDistritos([], CONOCIDOS)("sjl"), []);
  });
});

describe("RF-TAL-32: dos distritos con el mismo nombre se distinguen por su provincia", () => {
  it("RF-TAL-32: salen los dos, cada uno con su provincia y siempre en el mismo orden", () => {
    assert.deepStrictEqual(nombres("san juan bautista"), [
      "San Juan Bautista, Huamanga",
      "San Juan Bautista, Maynas",
    ]);
    assert.deepStrictEqual(buscar("San Juan Bautista"), buscar("san juan bautista"));
  });

  it("RF-TAL-32: escribir también la provincia deja uno solo", () => {
    assert.deepStrictEqual(nombres("san juan bautista huamanga"), ["San Juan Bautista, Huamanga"]);
    assert.deepStrictEqual(nombres("bautista maynas"), ["San Juan Bautista, Maynas"]);
  });
});

describe("RF-TAL-32: el orden pone primero lo más parecido", () => {
  it("RF-TAL-32: el nombre igual va antes que el que solo empieza igual y que la provincia", () => {
    assert.deepStrictEqual(nombres("lima"), [
      "Lima, Lima",
      "Limatambo, Anta",
      // Los demás de la provincia de Lima, por nombre.
      "Breña, Lima",
      "La Victoria, Lima",
      "Ñaña, Lima",
      "Pueblo Libre, Lima",
      "San Juan de Lurigancho, Lima",
      "Santiago de Surco, Lima",
    ]);
  });

  it("RF-TAL-32: lo que empieza igual va antes que una palabra del medio, y esta antes que el interior", () => {
    // «victor»: «Víctor Larco Herrera» empieza igual; «La Victoria» lo trae en la segunda palabra.
    assert.deepStrictEqual(nombres("victor"), [
      "Víctor Larco Herrera, Trujillo",
      "La Victoria, Lima",
    ]);
    // «tor»: dentro de «Víctor» y de «Victoria», sin que ninguna palabra empiece con eso; empatan y sigue el
    // orden por nombre.
    assert.deepStrictEqual(nombres("tor"), ["La Victoria, Lima", "Víctor Larco Herrera, Trujillo"]);
  });

  it("RF-TAL-32: una palabra del medio va antes que el interior, y el interior antes que solo la provincia", () => {
    // Los nombres están puestos para que el orden por nombre diga lo contrario de lo que se espera: si el
    // orden saliera del alfabeto y no de qué tan parecido es, la prueba falla.
    //   «Zeta Orando»: «ora» empieza su segunda palabra.
    //   «Aboras»: «ora» está solo por dentro de la palabra.
    //   «Aaa»: no lo trae en el nombre; solo su provincia, «Orange».
    const otro = crearBuscadorDeDistritos(
      [
        { codigo: "p1", nombre: "Aaa", provincia: "Orange" },
        { codigo: "p2", nombre: "Aboras", provincia: "Prueba" },
        { codigo: "p3", nombre: "Zeta Orando", provincia: "Prueba" },
      ],
      [],
    );
    assert.deepStrictEqual(
      otro("ora").map((r) => r.distrito.codigo),
      ["p3", "p2", "p1"],
    );
  });

  it("RF-TAL-32: el orden de los empates no depende del idioma del aparato", () => {
    // Todos coinciden igual (solo por la provincia), así que manda el orden por nombre. Las letras «ø» y «ß»
    // no se descomponen al quitar tildes y se ordenan distinto según el idioma de quien compara
    // (`localeCompare` pone la «ø» junto a la «o» o después de la «z», y la «ß» como «ss»); aquí el orden es siempre el del código de la letra.
    const nombresPrueba = ["Za", "Øa", "Oz", "ßa"];
    const lista = nombresPrueba.map((nombre, i) => ({
      codigo: `o${i}`,
      nombre,
      provincia: "Prueba",
    }));
    const esperado = ["Oz", "Za", "ßa", "Øa"];
    for (const entrada of [lista, [...lista].reverse()]) {
      assert.deepStrictEqual(
        crearBuscadorDeDistritos(entrada, [])("prueba").map((r) => r.distrito.nombre),
        esperado,
      );
    }
  });

  it("RF-TAL-32: el nombre conocido exacto va antes que lo que solo empieza igual", () => {
    const otro = crearBuscadorDeDistritos(
      [...LISTA, { codigo: "t12", nombre: "Surcos Altos", provincia: "Anta" }],
      CONOCIDOS,
    );
    assert.deepStrictEqual(
      otro("surco").map((r) => r.distrito.codigo),
      ["t05", "t12"],
    );
  });

  it("RF-TAL-32: el límite corta la lista y el orden no cambia", () => {
    const todos = nombres("lima");
    assert.deepStrictEqual(nombres("lima", 3), todos.slice(0, 3));
    assert.deepStrictEqual(nombres("lima", 1), ["Lima, Lima"]);
    assert.deepStrictEqual(nombres("lima", 0), []);
  });
});

describe("RF-TAL-32: la búsqueda es una función pura", () => {
  it("RF-TAL-32: no cambia la lista que recibe, ni al armarse ni al buscar, y repetirla da lo mismo", () => {
    // Copias propias y congeladas: si el buscador las ordena, las vacía o les escribe, lanza un error; y la foto
    // se toma antes de armarlo, porque armarlo es donde una lista se suele reordenar sin que nadie lo note.
    const lista = Object.freeze(LISTA.map((d) => Object.freeze({ ...d })));
    const conocidos = Object.freeze(CONOCIDOS.map((c) => Object.freeze({ ...c })));
    const antes = JSON.stringify([lista, conocidos]);
    const propio = crearBuscadorDeDistritos(lista, conocidos);
    assert.strictEqual(JSON.stringify([lista, conocidos]), antes, "al armarlo");
    const primera = propio("san");
    const segunda = propio("san");
    assert.deepStrictEqual(primera, segunda);
    assert.strictEqual(JSON.stringify([lista, conocidos]), antes, "al buscar");
  });

  it("RF-TAL-32: el distrito que devuelve es el mismo objeto que recibió, con sus demás datos", () => {
    const conMas = [{ codigo: "x1", nombre: "Chaclacayo", provincia: "Lima", nota: "dato extra" }];
    const resultado = crearBuscadorDeDistritos(conMas, [])("chacla");
    assert.strictEqual(resultado[0]?.distrito, conMas[0]);
    assert.strictEqual(resultado[0]?.distrito.nota, "dato extra");
  });
});

describe("RF-TAL-32: plegarParaBuscar", () => {
  it("RF-TAL-32: deja minúsculas, sin tildes, sin signos y con un solo espacio", () => {
    assert.strictEqual(plegarParaBuscar("  ÁÉÍÓÚ  Ñandú-Über, S.A. "), "aeiou nandu uber s a");
    assert.strictEqual(plegarParaBuscar(""), "");
    assert.strictEqual(plegarParaBuscar(" - "), "");
  });
});

describe("RF-TAL-32: sobre la lista oficial del Perú (R20, T19)", () => {
  const { distritos, nombresConocidos } = LISTA_DE_DISTRITOS;
  const enElPeru = crearBuscadorDeDistritos(distritos, nombresConocidos);
  const primero = (texto: string) => {
    const d = enElPeru(texto)[0]?.distrito;
    return d && `${d.nombre}, ${d.provincia}`;
  };

  it("RF-TAL-32: halla «Gamarra» en La Victoria, aunque haya un distrito con ese nombre", () => {
    const hallados = enElPeru("gamarra").map(
      (r) => `${r.distrito.nombre}, ${r.distrito.provincia}`,
    );
    assert.include(hallados, "La Victoria, Lima");
    assert.include(hallados, "Gamarra, Grau");
  });

  it("RF-TAL-32: cada nombre conocido halla su distrito entre lo que se ofrece", () => {
    for (const { codigo, nombre } of nombresConocidos)
      assert.include(
        enElPeru(nombre.toLowerCase()).map((r) => r.distrito.codigo),
        codigo,
        nombre,
      );
  });

  it("RF-TAL-32: lo que la gente escribe halla su distrito primero", () => {
    assert.strictEqual(primero("sjl"), "San Juan de Lurigancho, Lima");
    assert.strictEqual(primero("san martin de porres"), "San Martín de Porres, Lima");
    assert.strictEqual(primero("breña"), "Breña, Lima");
    assert.strictEqual(primero("chosica"), "Lurigancho, Lima");
    assert.strictEqual(primero("cusco"), "Cusco, Cusco");
  });
});
