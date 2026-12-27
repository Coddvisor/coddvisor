// El tema del teléfono (generado/tema.movil.css y uno más por producto), armado
// con lo que ya salió para la web: variables.css y tema.web.css. Así el
// teléfono no tiene otra fuente ni otra cuenta: cada valor es el que la web
// calcula, ya resuelto.
//
// Lo lee Uniwind, y su forma sale de la prueba T9
// (bench/resultados/catalogo-movil.md, «Lo que hubo que hacer»):
//
// - Todo va en la capa «theme», y la hoja se importa antes que Uniwind. Fuera
//   de la capa, las variables del tema tapan las de cada modo.
// - Declara --spacing, el paso de la escala: las utilidades del área segura de
//   Uniwind lo piden. Con él, en el teléfono existen los pasos fuera de la
//   escala (p-5): la prueba de la parte común de las recetas los frena.
// - Los modos van con «@variant light» y «@variant dark», los nombres de
//   Uniwind, y los dos traen las mismas variables.
// - Cada letra lleva un solo nombre: React Native no acepta una lista. La
//   lista entera va solo en el navegador («@variant web»), para el catálogo.
// - Además de la clave de cada clase de Tailwind (--color-primary), declara
//   cada variable con su nombre de la web (--primary): las recetas leen algunas
//   así, sin pasar por una clase.
// - Las esquinas son las de la escala de fábrica. Las otras van en
//   radios.movil.ts, y la app las pone sin cerrarse.

/** Lo que hace falta para armar el tema del teléfono de un producto. */
export interface ParaElTemaMovil {
  /** generado/variables.css, como sale para la web. */
  readonly variables: string;
  /** generado/tema.web.css, como sale para la web. */
  readonly temaWeb: string;
  /** Los modos de los tokens, y cuál es el de fábrica. */
  readonly temas: readonly string[];
  readonly temaDeFabrica: string;
  readonly producto: string;
  readonly productoDeFabrica: string;
  readonly radioDeFabrica: string;
  /** La primera línea del archivo: de dónde sale y que no se edita. */
  readonly cabecera: string;
}

/** El nombre del archivo: el producto de fábrica no lleva nombre. */
export function archivoDelTemaMovil(producto: string, productoDeFabrica: string): string {
  return producto === productoDeFabrica ? "tema.movil.css" : `tema.movil.${producto}.css`;
}

/** El paso de la escala de espacios en los tokens: lo que vale --spacing. */
const PASO_DE_LA_ESCALA = "--space-1";

const sinComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Lo que hay entre la llave que abre el primer bloque con esta cabecera y la que lo cierra. */
function bloque(css: string, cabecera: string): string {
  const inicio = css.indexOf(`${cabecera} {`);
  if (inicio < 0) throw new Error(`El tema de la web ya no trae el bloque «${cabecera}»`);
  const abre = css.indexOf("{", inicio);
  let hondura = 0;
  for (let i = abre; i < css.length; i++) {
    if (css[i] === "{") hondura++;
    if (css[i] === "}" && --hondura === 0) return css.slice(abre + 1, i);
  }
  throw new Error(`El bloque «${cabecera}» no cierra`);
}

/** Las variables que declara un bloque, en su orden, con su valor. */
function declaradas(cuerpo: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const [, nombre, valor] of cuerpo.matchAll(/(--[a-z0-9*-]+):\s*([^;]+);/g)) {
    if (!nombre || !valor) continue;
    if (mapa.has(nombre)) throw new Error(`${nombre} se declara dos veces en el mismo bloque`);
    mapa.set(nombre, valor.trim());
  }
  return mapa;
}

const REFERENCIA = /var\((--[a-z0-9-]+)\)/g;

const referidas = (valor: string): string[] =>
  [...valor.matchAll(REFERENCIA)].flatMap(([, nombre]) => (nombre ? [nombre] : []));

const esLetra = (nombre: string) => nombre.startsWith("--font-family-");

/** React Native no acepta una lista de letras: queda la primera. */
function unaSolaLetra(lista: string): string {
  return (lista.split(",")[0] ?? "").trim();
}

export function temaMovil(para: ParaElTemaMovil): string {
  const [claro, oscuro, ...otros] = [
    para.temaDeFabrica,
    ...para.temas.filter((tema) => tema !== para.temaDeFabrica),
  ];
  if (!claro || !oscuro || otros.length > 0) {
    throw new Error(
      `Uniwind trae dos modos, «light» y «dark», y los tokens tienen ${para.temas.length}: un tercero necesita su tema propio en Uniwind.`,
    );
  }
  // El modo de fábrica de los tokens es el claro: así lo exige variables.css (color-scheme: light).
  const modoDeUniwind = new Map([
    [claro, "light"],
    [oscuro, "dark"],
  ]);

  const variables = sinComentarios(para.variables);
  const temaWeb = sinComentarios(para.temaWeb);
  const vacio = new Map<string, string>();
  const raiz = declaradas(bloque(variables, ":root"));
  const delModo = new Map(
    para.temas.map((tema) => [
      tema,
      tema === claro ? vacio : declaradas(bloque(variables, `[data-tema="${tema}"]`)),
    ]),
  );
  const delProducto =
    para.producto === para.productoDeFabrica
      ? vacio
      : declaradas(bloque(variables, `[data-producto="${para.producto}"]`));
  /** Qué variable lee cada clase de Tailwind (--color-primary lee --primary). */
  const clases = declaradas(bloque(temaWeb, "@theme inline reference"));
  /** Lo que la web declara suelto en su tema: los cortes y la letra de fábrica. */
  const sueltasDeLaWeb = new Map(
    [...declaradas(bloque(temaWeb, "@theme"))].filter(([nombre]) => nombre !== "--*"),
  );
  const claves = new Map([...sueltasDeLaWeb, ...clases]);

  /** Dónde mira el navegador, en orden, con el modo y el producto en la raíz de la página. */
  const capasDe = (tema: string) => [delProducto, delModo.get(tema) ?? vacio, raiz];

  /** El valor con cada var() reemplazado por lo que vale. */
  function resolver(valor: string, capas: readonly Map<string, string>[], camino: string[] = []) {
    return valor.replace(REFERENCIA, (_, nombre: string): string => {
      if (camino.includes(nombre)) throw new Error(`Ciclo: ${[...camino, nombre].join(" → ")}`);
      const capa = capas.find((c) => c.has(nombre));
      if (!capa) throw new Error(`Ningún bloque de variables.css declara ${nombre}`);
      return resolver(capa.get(nombre) ?? "", capas, [...camino, nombre]);
    });
  }

  /** Si el valor, siguiendo su cadena, llega a algo que algún modo cambia. */
  function cambiaConElModo(valor: string, camino: string[] = []): boolean {
    return referidas(valor).some((nombre) => {
      if (camino.includes(nombre)) return false;
      if ([...delModo.values()].some((modo) => modo.has(nombre))) return true;
      const sigue = delProducto.get(nombre) ?? raiz.get(nombre) ?? "";
      return cambiaConElModo(sigue, [...camino, nombre]);
    });
  }

  /** El valor de una clave o de una variable en un modo: resuelto, y con una sola letra. */
  function valorEn(tema: string, nombre: string, valor: string): string {
    const resuelto = resolver(valor, capasDe(tema));
    const nombraUnaLetra = esLetra(nombre) || referidas(valor).some(esLetra);
    return nombraUnaLetra ? unaSolaLetra(resuelto) : resuelto;
  }

  const clavesDelModo = [...claves].filter(([, valor]) => cambiaConElModo(valor));
  const clavesFijas = [...claves].filter(([, valor]) => !cambiaConElModo(valor));
  // Las variables con su nombre de la web. Las que ya van como clave de Tailwind con el mismo nombre
  // (--radius-button) no se repiten.
  const sueltas = [...raiz.keys()]
    .filter((nombre) => !claves.has(nombre))
    .map((nombre): [string, string] => [nombre, `var(${nombre})`]);
  const sueltasDelModo = sueltas.filter(([, valor]) => cambiaConElModo(valor));
  const sueltasFijas = sueltas.filter(([, valor]) => !cambiaConElModo(valor));
  /** Lo que nombra una letra, con la lista entera, para el navegador. */
  const letrasEnteras = [...clavesFijas, ...sueltasFijas]
    .filter(([nombre, valor]) => esLetra(nombre) || referidas(valor).some(esLetra))
    .map(([nombre, valor]): [string, string] => [nombre, resolver(valor, capasDe(claro))]);

  const paso = raiz.get(PASO_DE_LA_ESCALA);
  if (paso === undefined) throw new Error(`Los tokens ya no traen ${PASO_DE_LA_ESCALA}`);

  const declarar = (pares: readonly (readonly [string, string])[], sangria: string): string[] =>
    pares.map(([nombre, valor]) => `${sangria}${nombre}: ${valor};`);
  const enModo = (tema: string, pares: readonly (readonly [string, string])[]) =>
    pares.map(([nombre, valor]): [string, string] => [nombre, valorEn(tema, nombre, valor)]);

  return [
    `/* ${para.cabecera} */`,
    "",
    "/* El tema del teléfono, para Uniwind. Todo va en la capa «theme», y esta hoja se",
    "   importa antes que Uniwind: así las variables del tema quedan debajo de las de",
    "   cada modo. Fuera de la capa, taparían los colores. */",
    "@layer theme {",
    "  /* Lo que no cambia con el modo: cada clase de Tailwind con su valor ya resuelto.",
    `     Las esquinas son las de la escala «${para.radioDeFabrica}», la de fábrica; las otras van en`,
    "     radios.movil.ts y la app las pone sin cerrarse. */",
    "  @theme {",
    "    /* Uniwind lo pide: sus utilidades del área segura llaman a --spacing(). Es el",
    `       paso de la escala, ${PASO_DE_LA_ESCALA}. Con él existen en el teléfono los pasos`,
    "       fuera de la escala (p-5), que la web no tiene. */",
    `    --spacing: ${resolver(paso, capasDe(claro))};`,
    ...declarar(enModo(claro, clavesFijas), "    "),
    "  }",
    "",
    "  :root {",
    "    /* Las variables con su nombre de la web, para lo que una receta lee por su",
    "       variable y no por una clase. */",
    ...declarar(enModo(claro, sueltasFijas), "    "),
    "",
    "    /* Lo que cambia con el modo, con los nombres de Uniwind. Los dos traen las",
    "       mismas variables: primero las claves de Tailwind y después las de la web. */",
    ...para.temas.flatMap((tema) => [
      `    @variant ${modoDeUniwind.get(tema)} {`,
      ...declarar(enModo(tema, [...clavesDelModo, ...sueltasDelModo]), "      "),
      "    }",
    ]),
    "",
    "    /* Solo en el navegador, para el catálogo: la lista entera de cada letra. Sin el",
    "       archivo de la letra cae a la del sistema, como la web. En el teléfono queda",
    "       el nombre solo de arriba: React Native no acepta una lista. */",
    "    @variant web {",
    ...declarar(letrasEnteras, "      "),
    "    }",
    "  }",
    "}",
    "",
  ].join("\n");
}
