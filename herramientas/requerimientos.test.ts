import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  type Archivo,
  informar,
  leerOlas,
  leerRequerimientos,
  leerResultados,
  type NombreDePrueba,
} from "./requerimientos.ts";

// Los códigos de estas pruebas se arman en tiempo de ejecución y viven fuera de
// los nombres de las pruebas: el informe lee los nombres de lo que corrió, y así
// este archivo no cuenta como prueba de ningún requerimiento real.
const codigo = (...partes: string[]) => partes.join("-");
const VEN01 = codigo("RF", "VEN", "01");
const VEN02 = codigo("RF", "VEN", "02");
const SEG01 = codigo("RNF", "SEG", "01");
const MAL_ESCRITO = codigo("RF", "VEN", "1");

function bloque(cod: string, ola: string | null, nombre = "Un requerimiento"): string {
  const lineaOla = ola === null ? "" : `Ola: ${ola}\n\n`;
  return `## ${cod} ${nombre}\n\n${lineaOla}**La regla.** Algo.\n\n**De fábrica.** Nada.\n\n**Casos que cubre su prueba:**\n\n- Dado algo, entonces algo.\n`;
}

/** El archivo de un módulo: su título y sus bloques. */
function modulo(ruta: string, ...bloques: string[]): Archivo {
  return { ruta, texto: `# ${ruta.replace(".md", "")} Un módulo\n\n${bloques.join("\n")}` };
}

const ven = modulo("RF-VEN.md", bloque(VEN01, "1"), bloque(VEN02, "0 y 1"));
const seg = modulo("RNF-SEG.md", bloque(SEG01, "0"));

function olasDe(...filas: [number, string, string?][]) {
  return leerOlas(
    JSON.stringify({
      olas: filas.map(([ola, estado, requerimientos = "completos"]) => ({
        ola,
        nombre: `Ola ${ola}`,
        estado,
        requerimientos,
      })),
    }),
  );
}
const olas = olasDe([0, "abierta"], [1, "pendiente"], [2, "pendiente", "por pasar"]);

/** Una prueba que corrió y pasó. */
const paso = (nombre: string, ruta = "modulos/a.test.ts"): NombreDePrueba => ({
  ruta,
  nombre,
  cuenta: true,
});

function correr(requerimientos: Archivo[], pruebas: NombreDePrueba[], estados = olas) {
  return informar(leerRequerimientos(requerimientos), estados, pruebas);
}

describe("leerRequerimientos", () => {
  it("saca el código, el nombre y la ola de cada uno", () => {
    const leidos = leerRequerimientos([ven, seg]);
    expect(leidos.faltas).toEqual([]);
    expect(leidos.requerimientos.map((r) => [r.codigo, r.olas])).toEqual([
      [VEN01, [1]],
      [VEN02, [0, 1]],
      [SEG01, [0]],
    ]);
    expect(leidos.requerimientos[0]?.nombre).toBe("Un requerimiento");
  });

  it("lee las olas escritas con coma y con «y»", () => {
    const leidos = leerRequerimientos([modulo("RF-VEN.md", bloque(VEN01, "1, 2 y 3"))]);
    expect(leidos.faltas).toEqual([]);
    expect(leidos.requerimientos[0]?.olas).toEqual([1, 2, 3]);
  });

  it("un archivo con marca invisible al empezar o con saltos de Windows se lee igual", () => {
    const texto = `\uFEFF${ven.texto.replace(/\n/g, "\r\n")}`;
    const leidos = leerRequerimientos([{ ruta: "RF-VEN.md", texto }]);
    expect(leidos.faltas).toEqual([]);
    expect(leidos.requerimientos.map((r) => r.codigo)).toEqual([VEN01, VEN02]);
  });

  it("un requerimiento sin ola es una falta", () => {
    const leidos = leerRequerimientos([modulo("RF-VEN.md", bloque(VEN01, null))]);
    expect(leidos.faltas.join("\n")).toMatch(/no dice su ola/);
  });

  it("una ola vacía, en palabras, repetida, desordenada o que olas.json no tiene es una falta", () => {
    for (const ola of [
      "",
      "uno",
      "1 y 1",
      "2 y 1",
      "5",
      "-1",
      "0.5",
      "1 o 2",
      "1,2",
      "1 y 2 y 3",
      " 1",
      "1 ",
      "\t0",
    ]) {
      const resultado = correr([modulo("RF-VEN.md", bloque(VEN01, ola))], []);
      expect(resultado.faltas, `«Ola: ${ola}»`).not.toEqual([]);
    }
  });

  it("una línea de ola escrita de otra forma, o que no va primero, es una falta", () => {
    const formas = [
      (b: string) => b.replace("Ola: 1", "Ola:1"),
      (b: string) => b.replace("Ola: 1", "ola: 1"),
      (b: string) => b.replace("Ola: 1", "**Ola:** 1"),
      (b: string) =>
        b.replace("Ola: 1\n\n", "").replace("**De fábrica.**", "Ola: 1\n\n**De fábrica.**"),
    ];
    for (const forma of formas) {
      const leidos = leerRequerimientos([modulo("RF-VEN.md", forma(bloque(VEN01, "1")))]);
      expect(leidos.faltas, forma.toString()).not.toEqual([]);
    }
  });

  it("un título con un código mal escrito es una falta", () => {
    for (const mal of ["RF-VEN-1", "rf-ven-01", "RF-VENTA-01", "RF_VEN_01", "RFX-VEN-01"]) {
      const leidos = leerRequerimientos([modulo("RF-VEN.md", bloque(mal, "1"))]);
      expect(leidos.faltas, mal).not.toEqual([]);
    }
  });

  it("un título que GitHub muestra y el informe no leería es una falta", () => {
    const escondidos = [
      `### ${VEN02} Algo`,
      `##${VEN02} Algo`,
      ` ## ${VEN02} Algo`,
      `   ## ${VEN02} Algo`,
      `##\t${VEN02} Algo`,
      `##  ${VEN02} Algo`,
      `- ## ${VEN02} Algo`,
      `> ## ${VEN02} Algo`,
      `1. ## ${VEN02} Algo`,
      `${VEN02} Algo\n---`,
      `${VEN02} Algo\n===`,
      `\u200B## ${VEN02} Algo`,
      `\u2060## ${VEN02} Algo`,
      `**${VEN02} Algo**`,
      `\\## ${VEN02} Algo`,
      `<h2>${VEN02} Algo</h2>`,
    ];
    for (const escondido of escondidos) {
      const texto = `${modulo("RF-VEN.md", bloque(VEN01, "1")).texto}\n${escondido}\n\nOla: 1\n`;
      const leidos = leerRequerimientos([{ ruta: "RF-VEN.md", texto }]);
      expect(leidos.faltas, JSON.stringify(escondido)).not.toEqual([]);
    }
  });

  it("un bloque de código, un comentario o HTML en el archivo de un módulo es una falta", () => {
    for (const esconde of [
      "```",
      "~~~",
      "````md",
      "   ```",
      "<!--",
      "Texto <!-- oculto -->",
      "<details>",
      "</h2>",
    ]) {
      const texto = `${modulo("RF-VEN.md", bloque(VEN01, "1")).texto}\n${esconde}\n${bloque(VEN02, "1")}`;
      const leidos = leerRequerimientos([{ ruta: "RF-VEN.md", texto }]);
      expect(leidos.faltas.join("\n"), esconde).toMatch(/bloques de código, comentarios ni HTML/);
    }
  });

  it("una ola o una parte de más delata un requerimiento escondido dentro de otro", () => {
    const tragado = bloque(VEN02, "1").replace(`## ${VEN02} `, `Y además, ${VEN02} `);
    const leidos = leerRequerimientos([modulo("RF-VEN.md", `${bloque(VEN01, "1")}\n${tragado}`)]);
    expect(leidos.faltas.join("\n")).toMatch(/ola dos veces/);
    expect(leidos.faltas.join("\n")).toMatch(/2 veces/);
  });

  it("un cuerpo con números, listas y tablas se lee sin faltas", () => {
    const cuerpo = bloque(VEN01, "1").replace(
      "- Dado algo, entonces algo.",
      [
        "- #1 en ventas del día gana el bono.",
        "- -5 unidades no se aceptan.",
        "1. El primer paso.",
        "RNF-INT-03, sin redondear.",
        "Si el total es <S/ 700, no pide nada.",
        "Un precio<costo avisa.",
        "2026 # de boletas emitidas.",
        "",
        "| Regla | Valor |",
        "|---|---|",
        "| Tope | 10 % |",
      ].join("\n"),
    );
    expect(leerRequerimientos([modulo("RF-VEN.md", cuerpo)]).faltas).toEqual([]);
  });

  it("una línea de un cuerpo que GitHub vuelve título es una falta con su número, sin partir el requerimiento", () => {
    const cuerpo = bloque(VEN01, "1").replace(
      "**De fábrica.**",
      "1. # de cuotas: hasta 3.\n\n**De fábrica.**",
    );
    const faltas = leerRequerimientos([modulo("RF-VEN.md", cuerpo)]).faltas.join("\n");
    expect(faltas).toMatch(/línea \d+: «1\. # de cuotas: hasta 3\.» parece un título/);
    expect(faltas).not.toMatch(/le falta/);
  });

  it("un requerimiento escrito antes del primer título, sin el suyo, es una falta", () => {
    const escondido = bloque(VEN02, "0").replace(
      `## ${VEN02} Un requerimiento`,
      "**RF\u2011VEN\u201102 Algo**",
    );
    const leidos = leerRequerimientos([modulo("RF-VEN.md", `${escondido}\n${bloque(VEN01, "1")}`)]);
    expect(leidos.faltas.join("\n")).toMatch(/fuera de un requerimiento/);
  });

  it("un archivo sin el título de su módulo en la primera línea es una falta", () => {
    for (const texto of [bloque(VEN01, "1"), `# RF-NEG Otro\n\n${bloque(VEN01, "1")}`]) {
      const leidos = leerRequerimientos([{ ruta: "RF-VEN.md", texto }]);
      expect(leidos.faltas.join("\n")).toMatch(/primera línea/);
    }
  });

  it("el mismo código dos veces es una falta", () => {
    const leidos = leerRequerimientos([
      modulo("RF-VEN.md", bloque(VEN01, "1"), bloque(VEN01, "1")),
    ]);
    expect(leidos.faltas.join("\n")).toMatch(/dos veces/);
  });

  it("un requerimiento en el archivo de otro módulo es una falta", () => {
    const leidos = leerRequerimientos([modulo("RF-NEG.md", bloque(VEN01, "1"))]);
    expect(leidos.faltas.join("\n")).toMatch(/RF-VEN\.md/);
  });

  it("un requerimiento sin una de sus partes es una falta", () => {
    const sinCasos = bloque(VEN01, "1").replace("**Casos que cubre su prueba:**", "Casos");
    const leidos = leerRequerimientos([modulo("RF-VEN.md", sinCasos)]);
    expect(leidos.faltas.join("\n")).toMatch(/Casos que cubre su prueba/);
  });

  it("un archivo que no es de un módulo es una falta", () => {
    for (const ruta of ["notas.md", "rf-ven.md", "RF-VEN.MD", "RF-VEN.txt", "sub/"]) {
      const leidos = leerRequerimientos([{ ruta, texto: bloque(VEN01, "1") }]);
      expect(leidos.faltas.join("\n"), ruta).toMatch(/solo van/);
    }
  });
});

describe("leerOlas", () => {
  it("un estado que no es pendiente, abierta ni cerrada es una falta", () => {
    expect(() => olasDe([0, "lista"])).toThrow(/estado/);
  });

  it("una ola repetida o sin número es una falta", () => {
    expect(() => olasDe([0, "abierta"], [0, "pendiente"])).toThrow(/dos veces/);
    expect(() =>
      leerOlas(
        JSON.stringify({
          olas: [{ ola: "0", nombre: "A", estado: "abierta", requerimientos: "completos" }],
        }),
      ),
    ).toThrow(/número/);
  });

  it("una clave repetida es una falta, aunque el JSON se lea", () => {
    const texto = `{"olas": [{"ola": 0, "nombre": "A", "estado": "cerrada", "estado": "abierta", "requerimientos": "completos"}]}`;
    expect(() => leerOlas(texto)).toThrow(/dos veces/);
    const escapada = texto.replace('"estado": "abierta"', '"est\\u0061do": "abierta"');
    expect(() => leerOlas(escapada)).toThrow(/dos veces/);
  });

  it("una clave que se parece a la de verdad es una falta", () => {
    const fila = `"ola": 0, "nombre": "A", "requerimientos": "completos"`;
    for (const texto of [
      `{"olas": [{${fila}, "est\u0430do": "cerrada", "estado": "abierta"}]}`,
      `{"olas": [{${fila}, "estado ": "cerrada", "estado": "abierta"}]}`,
      `{"olas": [{${fila}, "Estado": "cerrada", "estado": "abierta"}]}`,
      `{"ol\u0430s": [], "olas": [{${fila}, "estado": "abierta"}]}`,
    ]) {
      expect(() => leerOlas(texto), texto).toThrow(/no lleva/);
    }
  });

  it("la misma clave en dos olas distintas no es una repetida", () => {
    expect(olasDe([0, "abierta"], [1, "pendiente"]).map((o) => o.ola)).toEqual([0, 1]);
  });

  it("dice si los requerimientos de cada ola están completos o por pasar", () => {
    expect(() => olasDe([0, "abierta", "todos"])).toThrow(/completos o por pasar/);
    expect(olasDe([2, "pendiente", "por pasar"])[0]?.requerimientos).toBe("por pasar");
  });

  it("una ola abierta o cerrada con requerimientos por pasar es una falta", () => {
    expect(() => olasDe([2, "abierta", "por pasar"])).toThrow(/por pasar/);
    expect(() => olasDe([2, "cerrada", "por pasar"])).toThrow(/por pasar/);
  });

  it("un JSON con comentarios o mal escrito es una falta", () => {
    expect(() => leerOlas(`{ // las olas\n"olas": [] }`)).toThrow();
    expect(() => leerOlas("")).toThrow();
  });
});

describe("leerResultados", () => {
  const corrida = (...pruebas: object[]): Archivo => ({
    ruta: ".resultados/raiz.json",
    texto: JSON.stringify({ pruebas }),
  });
  const fila = (estado: string, seEsperaQueFalle = false) => ({
    ruta: "modulos/a.test.ts",
    nombre: "algo",
    estado,
    seEsperaQueFalle,
  });

  it("sin resultados de pruebas es una falta: alguien quitó el informe de Vitest", () => {
    expect(() => leerResultados([], ["raiz"])).toThrow(/Faltan los resultados de raiz\.json/);
  });

  it("falta el resultado de un paquete que tiene pruebas", () => {
    expect(() => leerResultados([corrida()], ["raiz", "modulos-ventas"])).toThrow(
      /modulos-ventas\.json/,
    );
  });

  it("un resultado que no dejó ninguna corrida es una falta: escrito a mano, por una prueba o viejo", () => {
    const ajeno = { ruta: ".resultados/a-mano.json", texto: JSON.stringify({ pruebas: [] }) };
    expect(() => leerResultados([corrida(), ajeno], ["raiz"])).toThrow(/a-mano\.json/);
  });

  it("un resultado mal formado es una falta", () => {
    const vacio = { ruta: ".resultados/raiz.json", texto: "{}" };
    expect(() => leerResultados([vacio], ["raiz"])).toThrow(/pruebas/);
    expect(() => leerResultados([corrida({ nombre: "algo" })], ["raiz"])).toThrow(/ruta, nombre/);
  });

  it("solo cuenta la prueba que pasó y no se esperaba que fallara", () => {
    const leidas = leerResultados(
      [
        corrida(
          fila("passed"),
          fila("skipped"),
          fila("pending"),
          fila("failed"),
          fila("passed", true),
        ),
      ],
      ["raiz"],
    );
    expect(leidas.map((p) => p.cuenta)).toEqual([true, false, false, false, false]);
  });
});

describe("informar", () => {
  it("cuenta la prueba que pasó con el código en su nombre o en el de su grupo", () => {
    const resultado = correr(
      [ven, seg],
      [
        paso(`${SEG01} > aislamiento`, "aplicaciones/web/caja.test.ts"),
        paso(`venta > ${VEN02}: guarda`),
      ],
    );
    expect(resultado.faltas).toEqual([]);
    const ola0 = resultado.olas.find((o) => o.ola.ola === 0);
    expect(ola0?.conPrueba).toEqual([VEN02, SEG01]);
  });

  it("una prueba que no pasó no cuenta", () => {
    const resultado = correr(
      [ven, seg],
      [{ ruta: "modulos/a.test.ts", nombre: SEG01, cuenta: false }],
    );
    expect(resultado.olas.find((o) => o.ola.ola === 0)?.sinPrueba).toContain(SEG01);
  });

  it("un código mal escrito en el nombre de una prueba es una falta y no cuenta", () => {
    for (const mal of [
      "RF-VEN-1",
      "rf-ven-01",
      "RF_VEN_01",
      "RFVEN01",
      "RF VEN 01",
      "RNF-SEG-001",
      "RFN-SEG-01",
      "RF-VENTA-01",
      "RF-VEN-0100",
      "RNF-SEG-01a",
      "RNF-SEG-01RNF-SEG-99",
      "xRF-VEN-01",
      "_RF-VEN-01",
      "1RF-VEN-01",
      "RF\u2011VEN\u201101",
      "RF\u2013VEN\u201301",
      "RF\u2014VEN\u201401",
      "RF\u2212VEN\u221201",
      "RF\uFF0DVEN\uFF0D01",
      "RF\uFE63VEN\uFE6301",
      "RF\u00AD-VEN-01",
      "RF\u200B-VEN-01",
      "R\u200BF-VEN-01",
      "\uFF32\uFF26-\uFF36\uFF25\uFF2E-\uFF10\uFF11",
      "\u0420F-SEG-01",
      "RN\u0424-SEG-01",
      "RF-V\u0415N-01",
      "RF\u034F-VEN-01",
      "RF\u02D7VEN\u02D701",
      "RF/VEN/01",
      "RF\u2022VEN\u202201",
      "RF\u2044VEN\u204401",
      "RF\u00B7VEN\u00B701",
      "RF-VEN-01\u0301",
    ]) {
      const resultado = correr([ven, seg], [paso(`${mal}: algo`)]);
      expect(resultado.faltas.join("\n"), JSON.stringify(mal)).toMatch(/mal escrito/);
      expect(
        resultado.olas.flatMap((o) => o.conPrueba),
        JSON.stringify(mal),
      ).toEqual([]);
    }
  });

  it("lo que no es un código no se toma por uno", () => {
    for (const nombre of [
      "el perfil 3 del vendedor",
      "la interfaz 2 de la caja",
      "la fecha sale en el formato de la RFC 3339",
      "un id según rfc 4122",
      "el IVA-BASE-18 de la boleta",
      "los RNF de la ola 0",
      "Perfil 2",
      "cobra el IGV según 2026",
      "acepta un RUC válido 20601234567",
      "rechaza un DNI inválido 1234",
      "la caja POS número 2 abre",
      "el SKU único 001 no se repite",
      "precio con IGV más 18 %",
      "devuelve OK según 3 reglas",
      "lee la etiqueta RFID 2 veces",
      "lee la etiqueta rfid 2 veces",
      "PERFIL 3 ve solo su sede",
      "la UIT según el año 2026",
      "R. Fernández paga 2",
      "R.F. Castilla 230",
      "Av. R F Castilla 230",
      "R FALTA de 2",
      "la API \u00B5s 200",
    ]) {
      expect(correr([ven, seg], [paso(nombre)]).faltas, nombre).toEqual([]);
    }
  });

  it("una prueba que no pasó con un código mal escrito sigue siendo una falta", () => {
    const resultado = correr(
      [ven, seg],
      [{ ruta: "modulos/a.test.ts", nombre: MAL_ESCRITO, cuenta: false }],
    );
    expect(resultado.faltas.join("\n")).toMatch(/mal escrito/);
  });

  it("un código bien escrito que no está en la carpeta es una falta", () => {
    const resultado = correr([ven, seg], [paso(`${codigo("RF", "VEN", "99")}: algo`)]);
    expect(resultado.faltas.join("\n")).toMatch(/no existe/);
  });

  it("una ola abierta o pendiente con requerimientos sin prueba no frena", () => {
    expect(correr([ven, seg], []).faltas).toEqual([]);
  });

  it("una ola cerrada con un requerimiento sin prueba es una falta, y nombra cuál", () => {
    const cerrada = olasDe([0, "cerrada"], [1, "abierta"]);
    const resultado = correr([ven, seg], [paso(SEG01)], cerrada);
    expect(resultado.faltas.join("\n")).toMatch(new RegExp(`ola 0.*${VEN02}`));
  });

  it("una ola cerrada cuya única prueba no pasó es una falta", () => {
    const cerrada = olasDe([0, "cerrada"], [1, "abierta"]);
    const resultado = correr(
      [ven, seg],
      [paso(VEN02), { ruta: "modulos/a.test.ts", nombre: SEG01, cuenta: false }],
      cerrada,
    );
    expect(resultado.faltas.join("\n")).toMatch(new RegExp(`ola 0.*${SEG01}`));
  });

  it("una ola cerrada con todo probado no frena", () => {
    const cerrada = olasDe([0, "cerrada"], [1, "abierta"]);
    const resultado = correr([ven, seg], [paso(`${SEG01} y ${VEN02}`)], cerrada);
    expect(resultado.faltas).toEqual([]);
  });

  it("un requerimiento de una ola que olas.json no tiene es una falta", () => {
    expect(correr([ven, seg], [], olasDe([0, "abierta"])).faltas.join("\n")).toMatch(/ola 1/);
  });
});

describe("la carpeta de verdad", () => {
  const carpeta = new URL("../arquitectura/requerimientos/", import.meta.url);
  const archivos: Archivo[] = readdirSync(carpeta)
    .filter((nombre) => !["LEEME.md", "olas.json", ".DS_Store"].includes(nombre))
    .map((nombre) => ({ ruta: nombre, texto: readFileSync(new URL(nombre, carpeta), "utf8") }));

  it("se lee sin faltas, y cada requerimiento tiene ola", () => {
    const leidos = leerRequerimientos(archivos);
    expect(leidos.faltas).toEqual([]);
    expect(leidos.requerimientos.length).toBeGreaterThan(0);
  });

  it("su olas.json se lee", () => {
    expect(() => leerOlas(readFileSync(new URL("olas.json", carpeta), "utf8"))).not.toThrow();
  });
});
