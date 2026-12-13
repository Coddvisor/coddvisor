import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  type Archivo,
  CARPETAS,
  type Constancia,
  comoVanLosFlujos,
  esDeUnModulo,
  flujosEsperados,
  informar,
  leerConstancias,
  leerOlas,
  leerRequerimientos,
  leerResultados,
  type NombreDePrueba,
  PIDEN_SU_REQUERIMIENTO,
} from "./requerimientos.ts";

// Los códigos de estas pruebas se arman en tiempo de ejecución y viven fuera de
// los nombres de las pruebas: el informe lee los nombres de lo que corrió, y así
// este archivo no cuenta como prueba de ningún requerimiento real.
const codigo = (...partes: string[]) => partes.join("-");
const VEN01 = codigo("RF", "VEN", "01");
const VEN02 = codigo("RF", "VEN", "02");
const SEG01 = codigo("RNF", "SEG", "01");
const MAL_ESCRITO = codigo("RF", "VEN", "1");
const PRO03 = codigo("RNF", "PRO", "03");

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

const CASOS = "**Casos que cubre su prueba:**\n\n- Dado algo, entonces algo.";
const ACREDITA = "**Qué acredita su constancia:**\n\n- El aviso está publicado.";
/** Un requerimiento que no se prueba con una prueba automática, sino con una constancia. */
const conConstancia = (cod: string, ola: string) => bloque(cod, ola).replace(CASOS, ACREDITA);
const pro = modulo("RNF-PRO.md", conConstancia(PRO03, "0"));

/** El día de hoy para las pruebas: una constancia no puede ser de un día que no llegó. */
const HOY = "2026-12-04";

/** constancias.json con estas filas; lo que no dice cada una, de una constancia bien escrita. */
function constanciasDe(...filas: Partial<Record<keyof Constancia, unknown>>[]) {
  return leerConstancias(
    JSON.stringify({
      constancias: filas.map((fila) => ({
        requerimiento: PRO03,
        fecha: "2026-12-01",
        acredita: "La rama principal pide una aprobación.",
        donde: "La configuración de la rama principal en GitHub",
        ...fila,
      })),
    }),
    HOY,
  );
}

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
const pendientes = olasDe([0, "pendiente"], [1, "pendiente"], [2, "pendiente", "por pasar"]);
/** La ola 0 cerrada; la 1, que en estas pruebas no siempre tiene requerimientos, pendiente. */
const ola0Cerrada = olasDe([0, "cerrada"], [1, "pendiente"]);

/** Una prueba que corrió y pasó. */
const paso = (nombre: string, ruta = "modulos/a.test.ts"): NombreDePrueba => ({
  ruta,
  nombre,
  cuenta: true,
});

function correr(
  requerimientos: Archivo[],
  pruebas: NombreDePrueba[],
  estados = olas,
  constancias: readonly Constancia[] = [],
) {
  return informar(leerRequerimientos(requerimientos), estados, pruebas, constancias);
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
      const resultado = correr([modulo("RF-VEN.md", bloque(VEN01, ola))], [], pendientes);
      expect(resultado.faltas, `«Ola: ${ola}»`).not.toEqual([]);
    }
    // El control: con una ola bien escrita, el mismo armado no da faltas.
    expect(correr([modulo("RF-VEN.md", bloque(VEN01, "1"))], [], pendientes).faltas).toEqual([]);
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
        "Si el total es < S/ 700, no pide nada.",
        "Un precio < costo avisa, y uno <5 también.",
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

  it("dice si cada requerimiento se comprueba con una prueba o con una constancia", () => {
    const leidos = leerRequerimientos([seg, pro]);
    expect(leidos.faltas).toEqual([]);
    expect(leidos.requerimientos.map((r) => [r.codigo, r.comprueba])).toEqual([
      [SEG01, "prueba"],
      [PRO03, "constancia"],
    ]);
  });

  it("un requerimiento con prueba y constancia a la vez, o con una de ellas dos veces, es una falta", () => {
    const lasDos = bloque(VEN01, "1").replace(CASOS, `${CASOS}\n\n${ACREDITA}`);
    const dosVeces = conConstancia(VEN01, "1").replace(ACREDITA, `${ACREDITA}\n\n${ACREDITA}`);
    expect(leerRequerimientos([modulo("RF-VEN.md", lasDos)]).faltas.join("\n")).toMatch(
      /con una prueba o con una constancia/,
    );
    expect(leerRequerimientos([modulo("RF-VEN.md", dosVeces)]).faltas.join("\n")).toMatch(
      /2 veces/,
    );
  });

  it("lo que acredita una constancia, antes del primer título, es una falta", () => {
    const leidos = leerRequerimientos([
      modulo("RF-VEN.md", `${ACREDITA}\n\n${bloque(VEN01, "1")}`),
    ]);
    expect(leidos.faltas.join("\n")).toMatch(/fuera de un requerimiento/);
  });

  it("un requerimiento escondido dentro de una lista, con sangría o con su ola escapada, es una falta", () => {
    const escondido = [
      "    ## RF-VEN-02 Devolver sin boleta",
      "",
      "    Ola\\: 1",
      "",
      "    **La regla.** Algo.",
      "",
      "    **De fábrica.** Nada.",
      "",
      "    **Casos que cubre su prueba:**",
      "",
      "    - Dado algo, entonces algo.",
    ].join("\n");
    for (const dentro of [
      `-   Dado un caso más.\n\n${escondido}`,
      `10. Dado otro.\n\n${escondido}`,
      `- Dado un caso más.\n    - ${escondido.trimStart()}`,
    ]) {
      const leidos = leerRequerimientos([
        modulo("RF-VEN.md", `${bloque(VEN01, "1")}\n${dentro}\n`),
      ]);
      expect(leidos.faltas.join("\n"), dentro).toMatch(/parece un título/);
    }
  });

  it("una barra de escape, una entidad de HTML o una letra de otro alfabeto es una falta", () => {
    for (const [linea, falta] of [
      ["Ola\\: 1", /barra|entidad/],
      ["O&#108;a: 1", /barra|entidad/],
      ["Algo &amp; algo.", /barra|entidad/],
      ["\u041Ela: 1", /no usan/],
      ["La \u0440egla.", /no usan/],
    ] as const) {
      const cuerpo = `${bloque(VEN01, "1")}\n${linea}\n`;
      const leidos = leerRequerimientos([modulo("RF-VEN.md", cuerpo)]);
      expect(leidos.faltas.join("\n"), linea).toMatch(falta);
    }
    // «&» suelto, una barra sin nada que escapar y las letras con tilde se escriben tal cual.
    const normal = `${bloque(VEN01, "1")}\n- Cambio y devolución & cuotas, S/ 700, S\u00E3o Paulo.\n`;
    expect(leerRequerimientos([modulo("RF-VEN.md", normal)]).faltas).toEqual([]);
  });

  it("un carácter fuera de los que usan estos archivos es una falta, aunque se vea como uno latino", () => {
    for (const linea of [
      "O\u217Ca: 1",
      "\uFF2Fla: 1",
      "\u1D0Fla: 1",
      "O\u01C0a: 1",
      "**\u1D38a regla.** Algo.",
      "Algo \u2800 vacío.",
      "Algo \u3164 vacío.",
      "Algo\u0000 de control.",
      "Una\ttabulación.",
    ]) {
      const cuerpo = `${bloque(VEN01, "1")}\n${linea}\n`;
      const leidos = leerRequerimientos([modulo("RF-VEN.md", cuerpo)]);
      expect(leidos.faltas.join("\n"), JSON.stringify(linea)).toMatch(/no usan|no se ve/);
    }
    const normal = `${bloque(VEN01, "1")}\n- ¿Qué pasa? ¡Nada! «Años», pingüino, S\u00E3o Paulo, \u201Casí\u201D, 3\u20135 días\u2026 ÁÉÍÓÚÑÜ.\n`;
    expect(leerRequerimientos([modulo("RF-VEN.md", normal)]).faltas).toEqual([]);
  });

  it("un título subrayado dentro de una lista o una cita es una falta", () => {
    for (const dentro of [
      "-   Dado un caso más.\n\n    RF-VEN-02 Devolver sin boleta\n    ---",
      "> RF-VEN-02 Devolver sin boleta\n> ---",
      "10. Dado otro.\n    RF-VEN-02 Devolver\n    ===",
    ]) {
      const leidos = leerRequerimientos([
        modulo("RF-VEN.md", `${bloque(VEN01, "1")}\n${dentro}\n`),
      ]);
      expect(leidos.faltas.join("\n"), dentro).toMatch(/vuelve título/);
    }
  });

  it("la ola y cada parte empiezan su propio párrafo: no se esconden en un enlace o una etiqueta", () => {
    for (const antes of [
      '[nota]: https://ejemplo.com "',
      '[el encargado](https://ejemplo.com "',
      '<a title="',
      "Texto",
    ]) {
      const escondida = bloque(VEN01, "1").replace(CASOS, `${antes}\n${ACREDITA}\n"\n\n${CASOS}`);
      const leidos = leerRequerimientos([modulo("RF-VEN.md", escondida)]);
      expect(leidos.faltas.join("\n"), antes).toMatch(/propio párrafo/);
    }
  });

  it("HTML que el navegador esconde (<?, <![CDATA[, <!X) es una falta", () => {
    for (const linea of [
      "<?",
      "<![CDATA[",
      "<!X algo>",
      "texto <? algo ?>",
      "<script",
      "<pre>",
      "<STYLE",
      "<textarea",
      "<pre venta",
      "Algo <script",
      "Algo <style",
      "<div",
      "- <details",
      "Si el total es <S/ 700, no pide nada.",
      "Un precio<costo avisa.",
      "Lo revisa el encargado <details",
      "</details",
      "<https://ejemplo.com>",
    ]) {
      const cuerpo = `${bloque(VEN01, "1")}\n${linea}\n`;
      const leidos = leerRequerimientos([modulo("RF-VEN.md", cuerpo)]);
      expect(leidos.faltas.join("\n"), linea).toMatch(/HTML/);
    }
  });

  it("las dos terceras partes son una falta aunque una lleve sangría, cita o lista delante", () => {
    for (const marca of [" ", "> ", "- ", "1. "]) {
      const lasDos = conConstancia(VEN01, "1").replace(ACREDITA, `${ACREDITA}\n\n${marca}${CASOS}`);
      const leidos = leerRequerimientos([modulo("RF-VEN.md", lasDos)]);
      expect(leidos.faltas.join("\n"), JSON.stringify(marca)).toMatch(
        /con una prueba o con una constancia/,
      );
    }
  });

  it("una parte con la tilde escrita en dos caracteres se lee igual", () => {
    const descompuesta = conConstancia(VEN01, "1").replace(ACREDITA, ACREDITA.normalize("NFD"));
    const leidos = leerRequerimientos([modulo("RF-VEN.md", descompuesta)]);
    expect(leidos.faltas).toEqual([]);
    expect(leidos.requerimientos[0]?.comprueba).toBe("constancia");
  });

  it("una parte con sangría, en una lista, en una cita o en un bloque de código es una falta", () => {
    for (const delante of ["   ", "    ", "- ", "> ", "1. "]) {
      const texto = conConstancia(VEN01, "1").replace(ACREDITA, `${delante}${ACREDITA}`);
      const leidos = leerRequerimientos([modulo("RF-VEN.md", texto)]);
      expect(leidos.faltas.join("\n"), JSON.stringify(delante)).toMatch(/al empezar la línea/);
    }
  });

  it("una parte vacía es una falta", () => {
    for (const vacia of [
      bloque(VEN01, "1").replace("**La regla.** Algo.", "**La regla.**"),
      bloque(VEN01, "1").replace("- Dado algo, entonces algo.", ""),
      conConstancia(VEN01, "1").replace("- El aviso está publicado.", "   "),
    ]) {
      const leidos = leerRequerimientos([modulo("RF-VEN.md", vacia)]);
      expect(leidos.faltas.join("\n")).toMatch(/vacía/);
    }
  });

  it("una negrita, una cursiva o un enlace que no es una parte escrita tal cual es una falta", () => {
    const regla = "**La regla.** Algo.";
    for (const [cambiar, por] of [
      [regla, "__La regla.__ Algo."],
      [regla, "**La  regla.** Algo."],
      [regla, "***La regla.*** Algo."],
      [regla, "*La regla.* Algo."],
      [regla, "** La regla.** Algo."],
      [regla, "**La regla** Algo."],
      [regla, "- __La regla.__ Algo."],
      ["**De fábrica.**", "**De fàbrica.**"],
      ["**De fábrica.**", "**De fabrica.**"],
      ["**De fábrica.**", "**DE FÁBRICA.**"],
      ["**Casos que cubre su prueba:**", "**Casos que cubre\nsu prueba:**"],
      ["**Casos que cubre su prueba:**", "__Casos que cubre su prueba:__"],
      ["**Casos que cubre su prueba:**", "**Casos** que cubre su prueba:"],
      [regla, "**La** **regla.** Algo."],
      [regla, "**La regla.** Algo **importante**."],
      [regla, "**La regla de oro:** nunca vender bajo costo."],
      [regla, "**La regla.**Algo."],
      ["**Casos que cubre su prueba:**", "[](#) **Casos que cubre su prueba:**"],
      ["**Casos que cubre su prueba:**", "[](#)**Casos que cubre su prueba:**"],
      ["**Casos que cubre su prueba:**", "**[](#)Casos que cubre su prueba:**"],
      ["**Casos que cubre su prueba:**", "**C[](#)asos que cubre su prueba:**"],
      ["**Casos que cubre su prueba:**", "![](x) **Casos que cubre su prueba:**"],
      ["**Casos que cubre su prueba:**", "[**Casos que cubre su prueba:**](#casos)"],
      ["**Casos que cubre su prueba:**", "| **Casos que cubre su prueba:** |\n| --- |"],
    ] as const) {
      const texto = bloque(VEN01, "1").replace(cambiar, por);
      const leidos = leerRequerimientos([modulo("RF-VEN.md", texto)]);
      expect(leidos.faltas.join("\n"), por).toMatch(/fuera de una parte|«_»|corchetes/);
    }
    // Lo que GitHub muestra como «Casos que cubre su prueba» no se esconde al
    // lado de una constancia.
    const disfrazada = conConstancia(VEN01, "1").replace(
      ACREDITA,
      `${ACREDITA}\n\n__Casos que cubre su prueba:__\n\n- Dado algo, entonces algo.`,
    );
    expect(leerRequerimientos([modulo("RF-VEN.md", disfrazada)]).faltas.join("\n")).toMatch(/«_»/);
    const sinTilde = conConstancia(VEN01, "1").replace("**Qué acredita", "**Que acredita");
    expect(leerRequerimientos([modulo("RF-VEN.md", sinTilde)]).faltas.join("\n")).toMatch(
      /fuera de una parte/,
    );
    // Un enlace vacío delante no se ve: GitHub muestra la parte, y el informe
    // no la leería.
    const enlaceVacio = conConstancia(VEN01, "1").replace(
      ACREDITA,
      `${ACREDITA}\n\n[](#) **Casos que cubre su prueba:**\n\n- Dado algo, entonces algo.`,
    );
    expect(leerRequerimientos([modulo("RF-VEN.md", enlaceVacio)]).faltas.join("\n")).toMatch(
      /corchetes/,
    );
  });

  it("una parte pegada al texto, que GitHub no muestra en negrita, es una falta", () => {
    // Sin espacio después, GitHub muestra los asteriscos y no la negrita: con
    // una tabla debajo, quien revisa vería un requerimiento de prueba.
    const pegada = bloque(VEN01, "1").replace(
      CASOS,
      "**Qué acredita su constancia:**Lo constató el encargado.\n\n| Casos que cubre su prueba: |\n| --- |\n| Dado algo, entonces algo. |",
    );
    const faltas = leerRequerimientos([modulo("RF-VEN.md", pegada)]).faltas.join("\n");
    expect(faltas).toMatch(/fuera de una parte/);
    expect(faltas).toMatch(/tabla/);
  });

  it("una tabla con una parte o una ola en una celda es una falta", () => {
    for (const filas of [
      "| Casos que cubre su prueba: |\n| --- |",
      "| Algo | Qué acredita su constancia: |\n| --- | --- |",
      "| De fábrica. |\n| --- |",
      "| Regla | Valor |\n| --- | --- |\n| La regla: | 10 % |",
      "| Ola: 1 |\n| --- |",
    ]) {
      const cuerpo = `${bloque(VEN01, "1")}\n${filas}\n`;
      const leidos = leerRequerimientos([modulo("RF-VEN.md", cuerpo)]);
      expect(leidos.faltas.join("\n"), filas).toMatch(/tabla/);
    }
  });

  it("un asterisco de nota o de multiplicar dice cómo escribirlo", () => {
    const cuerpo = `${bloque(VEN01, "1")}\n- Dado 2 * S/ 30, entonces cobra S/ 60.\n`;
    expect(leerRequerimientos([modulo("RF-VEN.md", cuerpo)]).faltas.join("\n")).toMatch(
      /«\(1\)» o «por»/,
    );
  });

  it("un requerimiento escondido detrás de enlaces vacíos es una falta", () => {
    const escondido = [
      `**${VEN02} Devolver sin boleta**`,
      "",
      "[](#) Ola: 1",
      "",
      "[](#) **La regla.** El cliente devuelve sin boleta.",
      "",
      "[](#) **De fábrica.** Nada.",
      "",
      "[](#) **Casos que cubre su prueba:**",
      "",
      "- Dado algo, entonces algo.",
    ].join("\n");
    const leidos = leerRequerimientos([
      modulo("RF-VEN.md", `${bloque(VEN01, "1")}\n${escondido}\n`),
    ]);
    expect(leidos.faltas.join("\n")).toMatch(/corchetes/);
  });

  it("un requerimiento escondido con su ola escrita de otra forma es una falta", () => {
    for (const ola of ["__Ola:__ 1", "**Ola** : 1", "Óla: 1", "OLA: 1", "_Ola_: 1"]) {
      const escondido = `**${VEN02} Algo**\n\n${ola}\n\n__La regla.__ Algo.\n`;
      const leidos = leerRequerimientos([
        modulo("RF-VEN.md", `${bloque(VEN01, "1")}\n${escondido}`),
      ]);
      expect(leidos.faltas.join("\n"), ola).toMatch(/ola dos veces/);
    }
  });

  it("una definición de enlace o una nota al pie es una falta", () => {
    for (const linea of [
      "[nota]: https://ejemplo.com",
      "[^1]: Algo dicho aparte.",
      "- [^1]: Algo dicho aparte.",
      "> [x]: y",
    ]) {
      const cuerpo = `${bloque(VEN01, "1")}\n${linea}\n`;
      const leidos = leerRequerimientos([modulo("RF-VEN.md", cuerpo)]);
      expect(leidos.faltas.join("\n"), linea).toMatch(/definición de enlace o una nota al pie/);
    }
  });

  it("la primera línea no esconde ni disfraza nada", () => {
    for (const primera of [
      "# RF-VEN Vender y cobrar <script>",
      "# RF-VEN Vender y cobrar <!--",
      "# RF-VEN Vender &amp; cobrar",
      "# RF-VEN Vender\u200B y cobrar",
      "# RF-VEN Vender y cobrar\u00A0",
    ]) {
      const texto = `${primera}\n\n${bloque(VEN01, "1")}`;
      const leidos = leerRequerimientos([{ ruta: "RF-VEN.md", texto }]);
      expect(leidos.faltas.join("\n"), primera).toMatch(/línea 1:/);
    }
  });

  it("lo que escribe una tienda con signos, flechas, «< 5» o frases partidas no es una falta", () => {
    const cuerpo = bloque(VEN01, "1").replace(
      "- Dado algo, entonces algo.",
      [
        "- 2×1 en polos, de la venta → a la caja.",
        "- Desde ≥ 3 prendas y hasta ≤ 10 %.",
        "- ½ docena, 10 m², 2 m³, ± 1 sol.",
        "  < costo del proveedor, avisa.",
        "- Menos de 5 prendas (<5), no aplica.",
        "- < S/ 50, pide garantía.",
        "- Dado un descuento mayor que el que permite",
        "  la regla. Entonces el sistema avisa.",
        "- Vuelve a su valor",
        "  de fábrica: el que trae el sistema.",
        "- Un acta firmada",
        "  que acredita su constancia ante el encargado.",
        "- La regla: no se vende sin stock.",
        "- De fábrica: S/ 10 de descuento.",
        "",
        "| La regla | Tope |",
        "|---|---|",
        "| Descuento | 10 % |",
        "",
        "Una línea de texto.",
        "- - -",
      ].join("\n"),
    );
    expect(leerRequerimientos([modulo("RF-VEN.md", cuerpo)]).faltas).toEqual([]);
  });

  it("un espacio que no es el común dice que se escriba como espacio común", () => {
    const cuerpo = `${bloque(VEN01, "1")}\n- Algo\u00A0dicho.\n`;
    expect(leerRequerimientos([modulo("RF-VEN.md", cuerpo)]).faltas.join("\n")).toMatch(
      /espacio común/,
    );
  });

  it("un tabulador dice que se usen espacios", () => {
    const cuerpo = `${bloque(VEN01, "1")}\n\t- Algo dicho.\n`;
    expect(leerRequerimientos([modulo("RF-VEN.md", cuerpo)]).faltas.join("\n")).toMatch(
      /Use espacios/,
    );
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

describe("leerConstancias", () => {
  it("lee cada constancia: el requerimiento, la fecha, lo que acredita y dónde se ve", () => {
    expect(constanciasDe({})).toEqual([
      {
        requerimiento: PRO03,
        fecha: "2026-12-01",
        acredita: "La rama principal pide una aprobación.",
        donde: "La configuración de la rama principal en GitHub",
      },
    ]);
    expect(leerConstancias(JSON.stringify({ comentario: "", constancias: [] }), HOY)).toEqual([]);
    expect(leerConstancias(`\uFEFF${JSON.stringify({ constancias: [] })}`, HOY)).toEqual([]);
    expect(constanciasDe({ fecha: HOY })[0]?.fecha).toBe(HOY);
  });

  it("una constancia de un día que todavía no llegó es una falta", () => {
    expect(() => constanciasDe({ fecha: "2026-12-05" })).toThrow(/todavía no llegó/);
    expect(() => constanciasDe({ fecha: "2099-12-31" })).toThrow(/todavía no llegó/);
  });

  it("una constancia con caracteres que no se ven es una falta", () => {
    for (const fila of [
      { acredita: "\u200B" },
      { donde: "\u2060" },
      { acredita: "La rama\u200B está protegida." },
      { requerimiento: `${PRO03}\u200B` },
    ]) {
      expect(() => constanciasDe(fila), JSON.stringify(fila)).toThrow(/no se ve/);
    }
  });

  it("una constancia con un carácter que estos archivos no usan es una falta", () => {
    for (const fila of [
      { acredita: "\u2800" },
      { donde: "\u3164" },
      { acredita: "Algo\u0000" },
      { acredita: "\u0301\u0301" },
      { donde: "\uFF21llí" },
    ]) {
      expect(() => constanciasDe(fila), JSON.stringify(fila)).toThrow(/no usan|no se ve/);
    }
    expect(
      constanciasDe({ acredita: "Se ensayó el 1-dic: «aviso» en S\u00E3o Paulo, ¿listo? ¡Sí!" }),
    ).toHaveLength(1);
  });

  it("un valor que no es texto dice eso, no que falta", () => {
    for (const fila of [{ fecha: 20261201 }, { donde: null }, { acredita: ["algo"] }]) {
      expect(() => constanciasDe(fila), JSON.stringify(fila)).toThrow(/no es un texto/);
    }
  });

  it("una constancia sin lo que acredita, sin dónde se ve o sin fecha válida es una falta", () => {
    for (const fila of [
      { acredita: "" },
      { acredita: "   " },
      { donde: "" },
      { fecha: "" },
      { fecha: "15-ene-2027" },
      { fecha: "2027-02-30" },
      { fecha: "2027-1-15" },
      { requerimiento: "" },
    ]) {
      expect(() => constanciasDe(fila), JSON.stringify(fila)).toThrow(/constancias\.json/);
    }
    const sinDonde = JSON.stringify({
      constancias: [{ requerimiento: PRO03, fecha: "2027-01-15", acredita: "Algo." }],
    });
    expect(() => leerConstancias(sinDonde, HOY)).toThrow(/donde/);
  });

  it("una clave repetida, de más o parecida a la de verdad es una falta", () => {
    const fila = `"fecha": "2027-01-15", "acredita": "Algo.", "donde": "Allí"`;
    for (const texto of [
      `{"constancias": [{"requerimiento": "${PRO03}", "requerimiento": "${SEG01}", ${fila}}]}`,
      `{"constancias": [{"requerimiento": "${PRO03}", ${fila}, "aprobó": "Alguien"}]}`,
      `{"constancias": [{"Requerimiento": "${PRO03}", ${fila}}]}`,
      `{"constancias": [], "constancias ": []}`,
    ]) {
      expect(() => leerConstancias(texto, HOY), texto).toThrow(/constancias\.json/);
    }
  });

  it("un JSON mal escrito dice de qué archivo es", () => {
    expect(() => leerConstancias(`{"constancias": [],}`, HOY)).toThrow(/^constancias\.json/);
    expect(() => leerOlas(`{"olas": [],}`)).toThrow(/^olas\.json/);
  });

  it("la misma constancia dos veces es una falta", () => {
    expect(() => constanciasDe({}, {})).toThrow(/dos veces/);
  });

  it("un JSON sin la lista, con comentarios o mal escrito es una falta", () => {
    for (const texto of ["{}", "[]", "", "{ // nada\n }", `{"constancias": [1]}`]) {
      expect(() => leerConstancias(texto, HOY), texto).toThrow();
    }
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

describe("RNF-PRO-08: los flujos de la app", () => {
  const app = { carpeta: "aplicaciones/movil", scripts: { pruebas: "jest", flujos: "maestro" } };
  const web = {
    carpeta: "aplicaciones/talento",
    scripts: { pruebas: "vitest", e2e: "playwright" },
  };
  const archivo = (ruta: string): Archivo => ({ ruta, texto: JSON.stringify({ pruebas: [] }) });
  const deLasPruebas = [
    archivo(".resultados/raiz.json"),
    archivo("aplicaciones/movil/.resultados/aplicaciones-movil.json"),
  ];
  const esperados = ["raiz", "aplicaciones-movil"];

  it("RNF-PRO-08: sin flujos no los espera", () => {
    expect(flujosEsperados([app, web], false)).toEqual([]);
    expect(() => leerResultados(deLasPruebas, esperados)).not.toThrow();
    // Un archivo de flujos sin que GitHub los corriera lo dejó otro: frena.
    const suelto = archivo("aplicaciones/movil/.resultados/aplicaciones-movil-flujos.json");
    expect(() => leerResultados([...deLasPruebas, suelto], esperados)).toThrow(
      /aplicaciones-movil-flujos\.json/,
    );
  });

  it("RNF-PRO-08: el mismo archivo dos veces frena, aunque venga de dos carpetas", () => {
    const flujos = "aplicaciones-movil-flujos.json";
    expect(() =>
      leerResultados(
        [
          ...deLasPruebas,
          archivo(`aplicaciones/movil/.resultados/${flujos}`),
          archivo(`.turbo/flujos/${flujos}`),
        ],
        [...esperados, "aplicaciones-movil-flujos"],
      ),
    ).toThrow(/dos veces/);
  });

  it("RNF-PRO-08: un resultado que no es JSON frena sin copiar lo que trae", () => {
    const roto = { ruta: ".resultados/raiz.json", texto: "TOKEN=ghp_SECRETO1" };
    expect(() => leerResultados([roto], ["raiz"])).toThrow(/raiz\.json: no es JSON/);
    expect(() => leerResultados([roto], ["raiz"])).not.toThrow(/SECRETO/);
  });

  it("RNF-PRO-08: con flujos y sin su archivo, frena", () => {
    const conFlujos = [...esperados, ...flujosEsperados([app, web], true)];
    expect(conFlujos).toEqual(["raiz", "aplicaciones-movil", "aplicaciones-movil-flujos"]);
    expect(() => leerResultados(deLasPruebas, conFlujos)).toThrow(
      /Faltan los resultados de aplicaciones-movil-flujos\.json[\s\S]*App en Android/,
    );
    const flujos = archivo(".turbo/flujos/aplicaciones-movil-flujos.json");
    expect(() => leerResultados([...deLasPruebas, flujos], conFlujos)).not.toThrow();
  });

  it("RNF-PRO-08: con la pausa, los flujos salen saltados y el informe lo dice", () => {
    const pausa = { desde: "2026-12-12", motivo: "El emulador de GitHub no arranca" };
    // Aunque la verificación diga dónde bajó resultados, con la pausa no los espera.
    const enPausa = comoVanLosFlujos([app, web], {
      resultados: ".turbo/flujos",
      pausa,
      enGitHub: true,
    });
    expect(enPausa.esperados).toEqual([]);
    expect(enPausa.aviso).toMatch(/en pausa desde el 2026-12-12/);
    expect(enPausa.aviso).toMatch(/El emulador de GitHub no arranca/);
    expect(enPausa.aviso).toMatch(/saltados/);
    expect(
      comoVanLosFlujos([app, web], { resultados: ".turbo/flujos", pausa: null, enGitHub: true }),
    ).toEqual({
      esperados: ["aplicaciones-movil-flujos"],
      aviso: null,
    });
    expect(
      comoVanLosFlujos([app, web], { resultados: undefined, pausa: null, enGitHub: false }).aviso,
    ).toMatch(/no corrieron en esta verificación/);
    // Fuera de GitHub Actions, la variable no se cree: alguien puso a mano los resultados.
    expect(() =>
      comoVanLosFlujos([app, web], { resultados: ".turbo/flujos", pausa: null, enGitHub: false }),
    ).toThrow(/RESULTADOS_DE_FLUJOS[\s\S]*GitHub/);
    // En GitHub, con la app y sin pausa, los flujos tienen que llegar.
    expect(() =>
      comoVanLosFlujos([app, web], { resultados: undefined, pausa: null, enGitHub: true }),
    ).toThrow(/tienen que llegar/);
    // Sin app, no hay nada que decir.
    expect(comoVanLosFlujos([web], { resultados: undefined, pausa, enGitHub: false })).toEqual({
      esperados: [],
      aviso: null,
    });
  });
});

describe("RNF-PRO-08: informar", () => {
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

  it("un requerimiento con su constancia está cumplido, y la ola cerrada no frena", () => {
    const cerrada = ola0Cerrada;
    const resultado = correr([seg, pro], [paso(SEG01)], cerrada, constanciasDe({}));
    expect(resultado.faltas).toEqual([]);
    const ola0 = resultado.olas.find((o) => o.ola.ola === 0);
    expect(ola0?.conPrueba).toEqual([SEG01]);
    expect(ola0?.conConstancia).toEqual([PRO03]);
    expect(ola0?.sinConstancia).toEqual([]);
  });

  it("una ola abierta con un requerimiento sin su constancia no frena", () => {
    const resultado = correr([seg, pro], []);
    expect(resultado.faltas).toEqual([]);
    expect(resultado.olas.find((o) => o.ola.ola === 0)?.sinConstancia).toEqual([PRO03]);
  });

  it("una ola cerrada con un requerimiento sin su constancia es una falta, y nombra cuál", () => {
    const cerrada = ola0Cerrada;
    const resultado = correr([seg, pro], [paso(SEG01)], cerrada);
    expect(resultado.faltas.join("\n")).toMatch(new RegExp(`ola 0.*constancia.*${PRO03}`));
  });

  it("una prueba no reemplaza la constancia de un requerimiento que la pide", () => {
    const cerrada = ola0Cerrada;
    const resultado = correr([seg, pro], [paso(`${SEG01} ${PRO03}`)], cerrada);
    expect(resultado.faltas.join("\n")).toMatch(new RegExp(`constancia.*${PRO03}`));
  });

  it("una constancia no reemplaza la prueba de un requerimiento que se comprueba con una prueba", () => {
    const cerrada = ola0Cerrada;
    const resultado = correr([seg, pro], [], cerrada, constanciasDe({}, { requerimiento: SEG01 }));
    const faltas = resultado.faltas.join("\n");
    expect(faltas).toMatch(new RegExp(`${SEG01} se comprueba con una prueba`));
    expect(faltas).toMatch(new RegExp(`no tienen una prueba que corrió y pasó: ${SEG01}`));
  });

  it("una constancia con un código mal escrito o que no existe es una falta", () => {
    for (const [requerimiento, falta] of [
      [codigo("RNF", "PRO", "3"), /mal escrito/],
      [PRO03.toLowerCase(), /mal escrito/],
      [` ${PRO03}`, /mal escrito/],
      [codigo("RNF", "PRO", "99"), /no existe/],
    ] as const) {
      const resultado = correr([seg, pro], [], olas, constanciasDe({ requerimiento }));
      expect(resultado.faltas.join("\n"), requerimiento).toMatch(falta);
    }
    // Un guion que no es el común frena antes, al leer constancias.json, y lo nombra.
    expect(() => constanciasDe({ requerimiento: PRO03.replaceAll("-", "\u2011") })).toThrow(
      /U\+2011/,
    );
  });

  it("una ola abierta o cerrada sin requerimientos en la carpeta es una falta", () => {
    for (const estado of ["abierta", "cerrada"]) {
      const resultado = correr([seg], [paso(SEG01)], olasDe([0, "abierta"], [1, estado]));
      expect(resultado.faltas.join("\n"), estado).toMatch(/ola 1.*no tiene requerimientos/);
    }
  });

  it("una ola abierta o cerrada con solo requerimientos que empiezan en otra ola es una falta", () => {
    const sigue = modulo("RF-VEN.md", bloque(VEN01, "0 y 2"));
    const resultado = correr([sigue], [paso(VEN01)], olasDe([0, "cerrada"], [2, "cerrada"]));
    expect(resultado.faltas.join("\n")).toMatch(/ola 2.*no tiene requerimientos/);
    expect(resultado.faltas.join("\n")).not.toMatch(/ola 0/);
  });

  it("un código de un requerimiento mal escrito no se da por inexistente", () => {
    const sinOla = modulo("RNF-PRO.md", conConstancia(PRO03, "0").replace("Ola: 0\n\n", ""));
    const resultado = correr([seg, sinOla], [paso(PRO03)], olas, constanciasDe({}));
    const faltas = resultado.faltas.join("\n");
    expect(faltas).toMatch(/no dice su ola/);
    expect(faltas).not.toMatch(/no existe/);
    expect(faltas).toMatch(new RegExp(`${PRO03} está mal escrito en RNF-PRO\\.md`));
  });

  it("un código mal escrito con un carácter que no se ve lo muestra", () => {
    const resultado = correr([seg, pro], [], olas, [
      { requerimiento: PRO03.replace("-", "\u2011"), fecha: HOY, acredita: "a", donde: "b" },
    ]);
    expect(resultado.faltas.join("\n")).toMatch(/U\+2011/);
    const prueba = correr([seg], [paso(`${SEG01.replace("-", "\u2010")}: algo`)]);
    expect(prueba.faltas.join("\n")).toMatch(/U\+2010/);
  });

  it("una prueba con el código de un requerimiento que pide constancia es una falta", () => {
    const resultado = correr([seg, pro], [paso(`${PRO03}: la rama está protegida`)]);
    expect(resultado.faltas.join("\n")).toMatch(
      new RegExp(`${PRO03} se comprueba con una constancia`),
    );
  });

  it("un requerimiento de una ola que olas.json no tiene es una falta", () => {
    expect(correr([ven, seg], [], olasDe([0, "abierta"])).faltas.join("\n")).toMatch(/ola 1/);
  });

  describe("en las carpetas de Talento, toda prueba nombra un requerimiento de Talento", () => {
    const TAL01 = codigo("RF", "TAL", "01");
    const tal = modulo("RF-TAL.md", bloque(TAL01, "0"));
    const DEL_MODULO = "modulos/empleo/pruebas/avisos.test.ts";
    const DE_LA_WEB = "aplicaciones/talento/pruebas-e2e/postular.spec.ts";
    const NO_NOMBRA = /no nombra ningún requerimiento de RF-TAL/;

    it("una prueba sin código, en el módulo o en la web, frena aunque la ola esté abierta", () => {
      for (const ruta of [DEL_MODULO, DE_LA_WEB]) {
        const resultado = correr([tal, ven], [paso("publica un aviso", ruta)]);
        expect(resultado.faltas.join("\n"), ruta).toMatch(NO_NOMBRA);
        expect(resultado.faltas.join("\n"), ruta).toContain(ruta);
      }
    });

    it("frena también si la prueba no pasó o se saltó: lo que falta es su requerimiento", () => {
      const saltada: NombreDePrueba = { ruta: DEL_MODULO, nombre: "publica", cuenta: false };
      expect(correr([tal], [saltada]).faltas.join("\n")).toMatch(NO_NOMBRA);
    });

    it("nombrar solo un requerimiento de otro módulo no alcanza", () => {
      const resultado = correr([tal, ven], [paso(`${VEN01}: publica un aviso`, DE_LA_WEB)]);
      expect(resultado.faltas.join("\n")).toMatch(NO_NOMBRA);
    });

    it("con uno de Talento en el nombre, o en el de su grupo, no frena", () => {
      for (const nombre of [`${TAL01}: publica`, `${TAL01}: avisos > publica con ${VEN01}`]) {
        expect(correr([tal, ven], [paso(nombre, DEL_MODULO)]).faltas, nombre).toEqual([]);
      }
    });

    it("fuera de las carpetas de Talento, una prueba sin código no frena", () => {
      for (const ruta of ["modulos/a.test.ts", "aplicaciones/servidor/pruebas/x.test.ts"]) {
        expect(correr([tal], [paso("algo", ruta)]).faltas, ruta).toEqual([]);
      }
    });

    it("las carpetas que lo piden son las del módulo y la web de Talento", () => {
      expect(PIDEN_SU_REQUERIMIENTO).toEqual([
        { carpeta: "aplicaciones/talento/", modulo: "RF-TAL" },
        { carpeta: "modulos/empleo/", modulo: "RF-TAL" },
      ]);
    });
  });
});

describe("qué archivo es el de un módulo", () => {
  it("lo es el que tiene nombre de requerimientos, y nada más", () => {
    expect(["RF-TAL.md", "RNF-SEG.md"].filter(esDeUnModulo)).toEqual(["RF-TAL.md", "RNF-SEG.md"]);
    for (const nombre of ["CLAUDE.md", "LEEME.md", "propuestas", "rf-tal.md", "RF-TAL-01.md"]) {
      expect(esDeUnModulo(nombre), nombre).toBe(false);
    }
  });
});

describe("la carpeta de verdad", () => {
  const raiz = new URL("../", import.meta.url);
  const carpeta = new URL(`${CARPETAS.sistema}/`, raiz);
  const deTalento = new URL(`${CARPETAS.talento}/`, raiz);
  const archivos: Archivo[] = [
    ...readdirSync(carpeta)
      .filter(
        (nombre) => !["LEEME.md", "olas.json", "constancias.json", ".DS_Store"].includes(nombre),
      )
      .map((nombre) => ({ ruta: nombre, texto: readFileSync(new URL(nombre, carpeta), "utf8") })),
    // En la carpeta de Talento conviven sus demás documentos: se leen solo los
    // archivos con nombre de requerimientos, como en requerimientos.mjs.
    ...readdirSync(deTalento)
      .filter(esDeUnModulo)
      .map((nombre) => ({
        ruta: `${CARPETAS.talento}/${nombre}`,
        texto: readFileSync(new URL(nombre, deTalento), "utf8"),
      })),
  ];

  it("se lee sin faltas, y cada requerimiento tiene ola", () => {
    const leidos = leerRequerimientos(archivos);
    expect(leidos.faltas).toEqual([]);
    expect(leidos.requerimientos.length).toBeGreaterThan(0);
  });

  it("los de Talento se leen desde su propia carpeta", () => {
    const leidos = leerRequerimientos(archivos);
    const tal01 = leidos.requerimientos.find((r) => r.codigo === codigo("RF", "TAL", "01"));
    expect(tal01?.ruta).toBe(`${CARPETAS.talento}/RF-TAL.md`);
    expect(readdirSync(carpeta)).not.toContain("RF-TAL.md");
  });

  it("su olas.json se lee", () => {
    expect(() => leerOlas(readFileSync(new URL("olas.json", carpeta), "utf8"))).not.toThrow();
  });

  it("su constancias.json se lee", () => {
    const texto = readFileSync(new URL("constancias.json", carpeta), "utf8");
    expect(() => leerConstancias(texto, HOY)).not.toThrow();
  });
});
