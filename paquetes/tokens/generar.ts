// Arma, desde fuente/, lo que usan la web y los paquetes de interfaz:
//
// - generado/variables.css: cada token como una variable CSS. En :root van el
//   modo claro y la escala suave de radios; después, el modo oscuro (con la
//   preferencia del teléfono o de la computadora, y con data-tema="oscuro") y
//   las otras escalas de radio (data-radio="recto" o "redondo"). Lo escribe el
//   complemento de CSS de Terrazzo.
// - generado/tema.web.css: lo que lee Tailwind 4. Importa variables.css, borra
//   todo lo que Tailwind trae de fábrica (sus colores, espacios y anchos) y le
//   dice qué clase lee qué variable (bg-primary lee --primary). El bloque va
//   con «inline reference»: la clase lee la variable en vez de copiar su valor,
//   y Tailwind no vuelve a declararla. Así el tema del negocio cambia una
//   variable y cambia en toda la pantalla (skill sistema-de-diseno).
// - generado/nombres.ts: la lista tipada de las variables, los modos, las
//   escalas de radio y lo que el color del negocio puede cambiar.
// - generado/correo.ts: los colores de un correo, en claro y ya resueltos,
//   porque un correo no lee variables CSS (paquetes/correo).
// - generado/tema.movil.css, y uno más por producto (tema.movil.talento.css):
//   el tema del teléfono, que lee Uniwind. Sale de variables.css y de
//   tema.web.css, con cada valor ya resuelto (tema-movil.ts).
// - generado/radios.movil.ts: las esquinas de cada escala, en píxeles. La hoja
//   del teléfono lleva las de fábrica; la app pone las otras sin cerrarse.
// - generado/letras.movil.ts: los archivos de letra que lleva la app de cada
//   producto, uno por peso, de marca/fuentes/ (letras-movil.ts).
//
// Lo generado no se edita: se cambia fuente/ y se corre «pnpm --filter
// @coddvisor/tokens generar». Una prueba exige que lo guardado sea lo que sale
// de aquí. Se usa @terrazzo/parser y no su CLI, que traería esbuild y vite solo
// para leer una configuración.
import { readFile } from "node:fs/promises";
import type { Plugin, TokenNormalized } from "@terrazzo/parser";
import { build, defineConfig, parse } from "@terrazzo/parser";
import css from "@terrazzo/plugin-css";
import { type ArchivoDeLetra, type LetraDeLaFuente, letrasDeUnProducto } from "./letras-movil.ts";
import { archivoDelTemaMovil, temaMovil } from "./tema-movil.ts";

const FUENTE = new URL("./fuente/", import.meta.url);
const RESOLVER = new URL("resolver.json", FUENTE);

const CABECERA = (de: string) =>
  `Generado por paquetes/tokens/generar.ts desde ${de}. No se edita a mano: se cambia la fuente y se corre «pnpm --filter @coddvisor/tokens generar».`;

/** El nombre de la variable CSS de un token. Los colores van sin su grupo, como
 * en los catálogos de componentes que se copian (--primary, --border); lo demás
 * lleva su grupo (--space-4, --radius-card, --duration-press). */
export function nombreDeVariable(id: string): string {
  const partes = id.split(".");
  const sinGrupo = partes[0] === "color" ? partes.slice(1) : partes;
  return `--${sinGrupo.join("-")}`;
}

/** Los modos, las escalas de radio y los productos, leídos del resolver. */
interface Contextos {
  temas: string[];
  radios: string[];
  productos: string[];
  temaDeFabrica: string;
  radioDeFabrica: string;
  productoDeFabrica: string;
}

/** Los grupos que cada modificador puede cambiar. variables.css escribe, en el
 * bloque de cada modo y de cada escala, solo estos grupos: si el bloque de una
 * escala de radio trajera los colores, un negocio con radios rectos perdería el
 * modo oscuro. Por eso un archivo de modo o de escala que traiga otro grupo
 * detiene la generación, en vez de quedar fuera del CSS sin aviso. */
const QUE_CAMBIA = {
  tema: ["color", "shadow"],
  radio: ["radius"],
  // Un producto solo cambia la letra (plan de R12, decisión 1): un radio o un color en su variante
  // sería un segundo diseño.
  producto: ["font"],
} as const satisfies Record<string, readonly string[]>;

type Modificador = keyof typeof QUE_CAMBIA;

interface Resolver {
  modifiers: Record<string, { contexts: Record<string, { $ref: string }[]>; default: string }>;
}

async function revisarQueCambia(resolver: Resolver): Promise<void> {
  for (const nombre of Object.keys(QUE_CAMBIA) as Modificador[]) {
    const permitidos: readonly string[] = QUE_CAMBIA[nombre];
    for (const [contexto, fuentes] of Object.entries(resolver.modifiers[nombre]?.contexts ?? {})) {
      for (const { $ref } of fuentes) {
        const archivo = JSON.parse(await readFile(new URL($ref, FUENTE), "utf8")) as object;
        const grupos = Object.keys(archivo).filter((g) => !g.startsWith("$"));
        const deMas = grupos.filter((g) => !permitidos.includes(g));
        if (deMas.length > 0) {
          throw new Error(
            `fuente/${$ref} (${nombre} ${contexto}) cambia ${deMas.join(", ")}, y ${nombre} solo puede cambiar ${permitidos.join(", ")}: sáquelo del archivo. El bloque de cada modo y de cada escala se arma con los valores de fábrica del otro modificador, así que un grupo de más pisaría al otro (un negocio con radios rectos perdería el modo oscuro).`,
          );
        }
      }
    }
  }
}

async function leerContextos(): Promise<Contextos> {
  const resolver = JSON.parse(await readFile(RESOLVER, "utf8")) as Resolver;
  const tema = resolver.modifiers.tema;
  const radio = resolver.modifiers.radio;
  const producto = resolver.modifiers.producto;
  if (!tema || !radio || !producto)
    throw new Error("fuente/resolver.json: faltan los modificadores tema, radio y producto");
  await revisarQueCambia(resolver);
  return {
    temas: Object.keys(tema.contexts),
    radios: Object.keys(radio.contexts),
    productos: Object.keys(producto.contexts),
    temaDeFabrica: tema.default,
    radioDeFabrica: radio.default,
    productoDeFabrica: producto.default,
  };
}

/** Los globos de include del complemento de CSS para un modificador. */
const incluir = (nombre: Modificador) =>
  // De un producto solo viajan las letras: font.family.*, no los pesos ni los tamaños.
  nombre === "producto" ? ["font.family.**"] : QUE_CAMBIA[nombre].map((g) => `${g}.**`);

/** Lo que Tailwind lee de cada grupo de tokens. Lo que no está aquí (los
 * valores de palette.*, los tiempos, las líneas, el foco y el movimiento) queda
 * solo como variable CSS: se usa con var(--duration-press) o
 * duration-(--duration-press). */
function lineasDeTailwind(tokens: Record<string, TokenNormalized>): string[] {
  const ids = Object.keys(tokens).sort();
  const hay = (id: string) => id in tokens;
  const lineas: string[] = [];
  const grupo = (prefijo: string) => ids.filter((id) => id.startsWith(prefijo));
  const resto = (id: string, prefijo: string) => id.slice(prefijo.length).replaceAll(".", "-");

  for (const id of grupo("color.")) {
    lineas.push(`--color-${resto(id, "color.")}: var(${nombreDeVariable(id)});`);
  }
  for (const id of [...grupo("space."), ...grupo("size.")]) {
    const prefijo = id.startsWith("space.") ? "space." : "size.";
    lineas.push(`--spacing-${resto(id, prefijo)}: var(${nombreDeVariable(id)});`);
  }
  for (const id of grupo("radius.")) {
    lineas.push(`--radius-${resto(id, "radius.")}: var(${nombreDeVariable(id)});`);
  }
  for (const id of grupo("font.family.")) {
    lineas.push(`--font-${resto(id, "font.family.")}: var(${nombreDeVariable(id)});`);
  }
  for (const id of grupo("font.weight.")) {
    lineas.push(`--font-weight-${resto(id, "font.weight.")}: var(${nombreDeVariable(id)});`);
  }
  for (const id of grupo("font.size.")) {
    const nombre = resto(id, "font.size.");
    lineas.push(`--text-${nombre}: var(${nombreDeVariable(id)});`);
    // lead-wide, card-wide y h2-wide toman el alto y la separación de su
    // tamaño de siempre.
    const base = nombre.replace(/-wide$/, "");
    if (hay(`leading.${base}`)) {
      lineas.push(`--text-${nombre}--line-height: var(${nombreDeVariable(`leading.${base}`)});`);
    }
    if (hay(`tracking.${base}`)) {
      lineas.push(
        `--text-${nombre}--letter-spacing: var(${nombreDeVariable(`tracking.${base}`)});`,
      );
    }
  }
  for (const id of grupo("leading.")) {
    lineas.push(`--leading-${resto(id, "leading.")}: var(${nombreDeVariable(id)});`);
  }
  for (const id of grupo("tracking.")) {
    lineas.push(`--tracking-${resto(id, "tracking.")}: var(${nombreDeVariable(id)});`);
  }
  for (const id of grupo("ease.")) {
    lineas.push(`--ease-${resto(id, "ease.")}: var(${nombreDeVariable(id)});`);
  }
  for (const id of grupo("shadow.")) {
    lineas.push(`--shadow-${resto(id, "shadow.")}: var(${nombreDeVariable(id)});`);
  }
  revisarNombres(lineas);
  return lineas;
}

/** Los espacios de nombres de Tailwind que comparten la raíz de una clase:
 * text-X puede ser el color X o el tamaño X, shadow-X la sombra X o su color,
 * font-X la letra X o el peso X. */
const COMPARTEN_CLASE: [string, string][] = [
  ["--text-", "--color-"],
  ["--shadow-", "--color-"],
  ["--font-", "--font-weight-"],
];

/** Detiene la generación si una clase podría leer otra variable sin aviso: un
 * nombre repetido en el tema (space.* y size.* van los dos a --spacing-*), o el
 * mismo nombre en dos espacios que comparten clase (color.body y font.size.body
 * darían los dos text-body, y Tailwind elegiría uno). */
export function revisarNombres(lineas: readonly string[]): void {
  const vistos = new Map<string, string>();
  for (const linea of lineas) {
    const clave = linea.slice(0, linea.indexOf(":"));
    const antes = vistos.get(clave);
    if (antes)
      throw new Error(`${clave} sale dos veces en el tema de Tailwind:\n  ${antes}\n  ${linea}`);
    vistos.set(clave, linea);
  }
  const claves = [...vistos.keys()];
  // El nombre de la clase: lo que sigue al espacio, sin lo que Tailwind pega con
  // «--» (--text-body--line-height es parte de text-body).
  const nombres = (espacio: string, otro: string) =>
    claves
      .filter((c) => c.startsWith(espacio) && !(otro.startsWith(espacio) && c.startsWith(otro)))
      .map((c) => c.slice(espacio.length).split("--")[0]);
  for (const [a, b] of COMPARTEN_CLASE) {
    const deB = new Set(nombres(b, a));
    for (const nombre of new Set(nombres(a, b))) {
      if (deB.has(nombre)) {
        throw new Error(
          `${a}${nombre} y ${b}${nombre} darían la misma clase: cambie el nombre de uno de los dos tokens.`,
        );
      }
    }
  }
}

/** Un ancho donde cambia el diseño, en rem. Tailwind lo necesita escrito: un
 * @media no puede leer una variable. */
function anchoEscrito(token: TokenNormalized): string {
  const valor = token.$value as { value: number; unit: string };
  return `${valor.value}${valor.unit}`;
}

function temaWeb(tokens: Record<string, TokenNormalized>, contextos: Contextos): string {
  const anchos = Object.keys(tokens)
    .filter((id) => id.startsWith("breakpoint."))
    .sort()
    .map((id) => {
      const token = tokens[id];
      if (!token) throw new Error(id);
      return `  --breakpoint-${id.slice("breakpoint.".length)}: ${anchoEscrito(token)};`;
    });
  const oscuro = contextos.temas.find((t) => t !== contextos.temaDeFabrica);
  const claro = contextos.temaDeFabrica;
  return [
    `/* ${CABECERA("fuente/")} */`,
    "",
    "/* En la capa de tema, donde Tailwind pone sus variables: el tema del negocio,",
    "   que va sin capa, gana siempre, sin importar en qué orden se carguen las hojas. */",
    '@import "./variables.css" layer(theme);',
    "",
    "/* Nada de lo que Tailwind trae de fábrica: ni sus colores (bg-red-500), ni sus",
    "   espacios fuera de la escala (p-5, h-9), ni sus anchos (md:). Solo existen las clases de abajo. */",
    "@theme {",
    "  --*: initial;",
    ...anchos,
    "  /* La letra y la curva de lo que no dice otra. Un movimiento sin su tiempo",
    "     dura 0 s: el tiempo se pide siempre por su nombre (EX-17). */",
    "  --default-font-family: var(--font-family-sans);",
    "  --default-mono-font-family: var(--font-family-mono);",
    "  --default-transition-timing-function: var(--ease-ui);",
    "}",
    "",
    "/* Cada clase lee su variable: bg-primary lee --primary, rounded-card lee",
    "   --radius-card. Con «inline reference» la clase no copia el valor y Tailwind no",
    "   vuelve a declarar la variable: el tema del negocio la cambia una sola vez. */",
    "@theme inline reference {",
    ...lineasDeTailwind(tokens).map((l) => `  ${l}`),
    "}",
    "",
    `/* dark: sigue al modo, igual que las variables: la preferencia del equipo,`,
    `   salvo data-tema="${claro}", o data-tema="${oscuro}" en la página o en un bloque. */`,
    "@custom-variant dark {",
    "  @media (prefers-color-scheme: dark) {",
    `    &:where(:root:not([data-tema="${claro}"]) *, :root:not([data-tema="${claro}"])) {`,
    "      @slot;",
    "    }",
    "  }",
    `  &:where([data-tema="${oscuro}"], [data-tema="${oscuro}"] *) {`,
    "    @slot;",
    "  }",
    "}",
    "",
  ].join("\n");
}

function nombresTs(tokens: Record<string, TokenNormalized>, contextos: Contextos): string {
  const ids = Object.keys(tokens).sort();
  const variables = ids.map(nombreDeVariable);
  const delNegocio = ids
    .filter((id) => {
      const ext = tokens[id]?.$extensions as { coddvisor?: { delNegocio?: boolean } } | undefined;
      return ext?.coddvisor?.delNegocio === true;
    })
    .map(nombreDeVariable);
  const lista = (xs: string[]) => `[\n${xs.map((x) => `  ${JSON.stringify(x)},`).join("\n")}\n]`;
  return [
    `// ${CABECERA("fuente/")}`,
    "",
    "/** Todas las variables CSS que trae el tema, en orden alfabético de su token. */",
    `export const variables = ${lista(variables)} as const;`,
    "",
    "export type Variable = (typeof variables)[number];",
    "",
    "/** Los modos de color: el valor de data-tema. El primero es el de fábrica. */",
    `export const temas = ${lista(contextos.temas)} as const;`,
    "",
    "export type Tema = (typeof temas)[number];",
    "",
    "/** Las escalas de radio que el negocio puede elegir: el valor de data-radio. La primera es la de fábrica. */",
    `export const escalasDeRadio = ${lista(contextos.radios)} as const;`,
    "",
    "export type EscalaDeRadio = (typeof escalasDeRadio)[number];",
    "",
    "/** Los productos con su variante de letra: el valor de data-producto. El primero es el de fábrica. */",
    `export const productos = ${lista(contextos.productos)} as const;`,
    "",
    "export type Producto = (typeof productos)[number];",
    "",
    "/** Lo único que cambia el color del negocio. Nunca los neutros, el texto, los",
    " * estados ni el anillo de foco (skill sistema-de-diseno, tema del negocio). */",
    `export const delNegocio = ${lista(delNegocio)} as const satisfies readonly Variable[];`,
    "",
  ].join("\n");
}

/** Una medida en píxeles. El rem vale 16, como en el navegador y en Uniwind. */
const PIXELES_POR_REM = 16;
function enPixeles(token: TokenNormalized): number {
  const valor = token.$type === "dimension" ? token.$value : undefined;
  if (valor?.unit === "px") return valor.value;
  if (valor?.unit === "rem") return valor.value * PIXELES_POR_REM;
  throw new Error(`${token.id}: una esquina del teléfono va en px o en rem`);
}

/** Las esquinas de cada escala para el teléfono. `porEscala` trae los tokens resueltos de cada una. */
function radiosMovilTs(porEscala: ReadonlyMap<string, Record<string, TokenNormalized>>): string {
  const idsDe = (tokens: Record<string, TokenNormalized>) =>
    Object.keys(tokens)
      .filter((id) => id.startsWith("radius."))
      .sort();
  const [deFabrica] = [...porEscala.values()];
  if (!deFabrica) throw new Error("fuente/resolver.json: no hay ninguna escala de radios");
  const ids = idsDe(deFabrica);
  const escalas = [...porEscala].map(([escala, tokens]) => {
    // Cada escala cambia las mismas esquinas: si una trae otra, el teléfono la perdería al cambiar.
    if (idsDe(tokens).join() !== ids.join()) {
      throw new Error(`La escala ${escala} no trae las mismas esquinas que la de fábrica`);
    }
    const lineas = ids.map((id) => {
      const token = tokens[id];
      if (!token) throw new Error(id);
      return `    ${JSON.stringify(nombreDeVariable(id))}: ${enPixeles(token)},`;
    });
    return `  ${JSON.stringify(escala)}: {\n${lineas.join("\n")}\n  },`;
  });
  return [
    `// ${CABECERA("fuente/")}`,
    "",
    'import type { EscalaDeRadio } from "./nombres.ts";',
    "",
    "/** Las variables de las esquinas: las que cambian cuando el negocio elige otra escala. */",
    `export const variablesDeRadio = [\n${ids.map((id) => `  ${JSON.stringify(nombreDeVariable(id))},`).join("\n")}\n] as const;`,
    "",
    "export type VariableDeRadio = (typeof variablesDeRadio)[number];",
    "",
    "/** Las esquinas de una escala, en píxeles y como número: React Native no acepta «12px». */",
    "export type RadiosMovil = Readonly<Record<VariableDeRadio, number>>;",
    "",
    "/** Las esquinas del teléfono, escala por escala. La hoja del teléfono (tema.movil.css) lleva las de",
    " * fábrica; cuando el negocio elige otra, la app pone estas con Uniwind, sin cerrarse. */",
    `export const radiosMovil: Readonly<Record<EscalaDeRadio, RadiosMovil>> = {\n${escalas.join("\n")}\n};`,
    "",
  ].join("\n");
}

/** Las dos letras que lleva un producto: la del texto y la de las cifras y los códigos. */
const LETRAS_DE_UN_PRODUCTO = ["font.family.sans", "font.family.mono"] as const;

/** Dónde viven los archivos de las letras, desde la raíz del repositorio. */
const CARPETA_DE_LAS_LETRAS = "marca/fuentes";

/** La primera letra de la lista de un token: su nombre. */
function familiaDe(token: TokenNormalized | undefined): string {
  const lista = token?.$type === "fontFamily" ? token.$value : undefined;
  const [primera] = Array.isArray(lista) ? lista : [lista];
  if (typeof primera !== "string") throw new Error(`${token?.id}: no es una letra`);
  return primera;
}

/** Lo que cada letra dice de sus archivos, por su nombre. Se lee de los tokens de fábrica: en la
 * variante de un producto, la letra del texto apunta a otra (la de Talento es Space Grotesk) y
 * arrastra lo que decía la de fábrica. */
function letrasDeLaFuente(
  deFabrica: Record<string, TokenNormalized>,
): Map<string, LetraDeLaFuente> {
  const letras = new Map<string, LetraDeLaFuente>();
  for (const id of Object.keys(deFabrica).filter((i) => i.startsWith("font.family."))) {
    const familia = familiaDe(deFabrica[id]);
    const dice = (deFabrica[id]?.$extensions as { coddvisor?: Omit<LetraDeLaFuente, "familia"> })
      ?.coddvisor;
    if (letras.has(familia)) {
      throw new Error(`Dos letras de fuente/ se llaman ${familia}: sus archivos se pisarían`);
    }
    letras.set(familia, { familia, ...dice });
  }
  return letras;
}

/** Los archivos de letra que lleva la app de cada producto. `porProducto` trae los tokens resueltos
 * de cada uno. */
function letrasMovilTs(
  porProducto: ReadonlyMap<string, Record<string, TokenNormalized>>,
  productoDeFabrica: string,
): string {
  const deFabrica = porProducto.get(productoDeFabrica);
  if (!deFabrica) throw new Error("fuente/resolver.json: falta el producto de fábrica");
  const deLaFuente = letrasDeLaFuente(deFabrica);
  const productos = [...porProducto].map(([producto, tokens]) => {
    const letras = LETRAS_DE_UN_PRODUCTO.map((id) => {
      const familia = familiaDe(tokens[id]);
      return deLaFuente.get(familia) ?? { familia };
    });
    const pesos = Object.keys(tokens)
      .filter((id) => id.startsWith("font.weight."))
      .map((id) => {
        const peso = tokens[id]?.$value;
        // Un peso escrito como texto no se salta: dejaría a la app sin el archivo de ese peso.
        if (typeof peso !== "number") throw new Error(`${id}: el peso de una letra es un número`);
        return peso;
      })
      .sort((a, b) => a - b);
    const archivos = letrasDeUnProducto(producto, letras, pesos);
    if (archivos === null) return `  ${JSON.stringify(producto)}: null,`;
    const linea = (a: ArchivoDeLetra) =>
      `    { familia: ${JSON.stringify(a.familia)}, peso: ${a.peso}, archivo: ${JSON.stringify(a.archivo)}${a.prestadoDe === undefined ? "" : `, prestadoDe: ${a.prestadoDe}`} },`;
    return `  ${JSON.stringify(producto)}: [\n${archivos.map(linea).join("\n")}\n  ],`;
  });
  return [
    `// ${CABECERA("fuente/")}`,
    "",
    'import type { Producto } from "./nombres.ts";',
    "",
    "/** Un archivo de una letra que va dentro de la app: un TTF fijo, de un solo peso. */",
    "export interface ArchivoDeLetra {",
    "  readonly familia: string;",
    "  /** El peso que pide una clase: font-regular, font-medium o font-bold. */",
    "  readonly peso: number;",
    "  /** El nombre del archivo, dentro de la carpeta de las letras. */",
    "  readonly archivo: string;",
    "  /** Si la letra no tiene ese peso: el peso del archivo con que se ve, como hace la web sola. */",
    "  readonly prestadoDe?: number;",
    "}",
    "",
    "/** Dónde viven los archivos de las letras, desde la raíz del repositorio. */",
    `export const carpetaDeLasLetras = ${JSON.stringify(CARPETA_DE_LAS_LETRAS)};`,
    "",
    "/** Los archivos de letra que lleva la app de cada producto, uno por cada letra y cada peso: así se",
    " * ve igual sin internet. null: las letras de ese producto todavía no van dentro de ninguna app. */",
    `export const letrasMovil: Readonly<Record<Producto, readonly ArchivoDeLetra[] | null>> = {\n${productos.join("\n")}\n};`,
    "",
  ].join("\n");
}

/** Los papeles que usa un correo (paquetes/correo). Uno nuevo se suma aquí. */
const PAPELES_DEL_CORREO = [
  "border",
  "brand-stripe-1",
  "brand-stripe-2",
  "brand-stripe-3",
  "brand-stripe-4",
  "brand-stripe-5",
  "brand-stripe-6",
  "brand-stripe-7",
  "card",
  "emphasis",
  "foreground",
  "muted",
  "muted-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "subtle-foreground",
] as const;

/** Un color opaco como #RRGGBB, la única forma que leen todos los programas de correo. */
function hexadecimal(id: string, token: TokenNormalized | undefined): string {
  const valor = token?.$type === "color" ? token.$value : undefined;
  if (valor?.colorSpace !== "srgb" || (valor.alpha ?? 1) !== 1)
    throw new Error(`${id}: un correo necesita un color sRGB opaco`);
  const canal = (c: number | null) =>
    Math.round((c ?? 0) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${valor.components.map((c) => canal(typeof c === "number" ? c : 0)).join("")}`.toUpperCase();
}

function correoTs(tokens: Record<string, TokenNormalized>): string {
  return [
    `// ${CABECERA("fuente/")}`,
    "",
    "/** Los colores de un correo, en claro y ya resueltos: un correo no lee variables CSS. Cada uno",
    " * lleva el nombre de su papel. Los usa solo paquetes/correo: una pantalla usa su clase. */",
    "export const coloresDelCorreo = {",
    ...PAPELES_DEL_CORREO.map(
      (papel) =>
        `  ${JSON.stringify(papel)}: ${JSON.stringify(hexadecimal(papel, tokens[`color.${papel}`]))},`,
    ),
    "} as const;",
    "",
  ].join("\n");
}

/** La separación de las letras se escribe en la fuente como número (DTCG no
 * tiene em), y la variable sale ya en em: letter-spacing: var(--tracking-title)
 * vale tal cual, sin multiplicar. */
function conUnidad(token: TokenNormalized): string | undefined {
  if (!token.id.startsWith("tracking.")) return undefined;
  if (typeof token.$value !== "number") throw new Error(`${token.id} debe ser un número`);
  return `${token.$value}em`;
}

/** Lo que escribe el complemento de CSS, por modo y por escala de radio. */
function complementoCss(contextos: Contextos) {
  const claro = contextos.temaDeFabrica;
  const suave = contextos.radioDeFabrica;
  const sistema = contextos.productoDeFabrica;
  const permutaciones: {
    input: Record<Modificador, string>;
    include?: string[];
    prepare: (c: string) => string;
  }[] = [
    {
      input: { tema: claro, radio: suave, producto: sistema },
      prepare: (c: string) => `:root {\n  color-scheme: light;\n  ${c}\n}`,
    },
  ];
  for (const tema of contextos.temas.filter((t) => t !== claro)) {
    permutaciones.push(
      {
        input: { tema, radio: suave, producto: sistema },
        include: incluir("tema"),
        prepare: (c: string) =>
          `@media (prefers-color-scheme: dark) {\n  :root:not([data-tema="${claro}"]) {\n    color-scheme: dark;\n    ${c}\n  }\n}`,
      },
      {
        input: { tema, radio: suave, producto: sistema },
        include: incluir("tema"),
        prepare: (c: string) => `[data-tema="${tema}"] {\n  color-scheme: dark;\n  ${c}\n}`,
      },
    );
  }
  for (const radio of contextos.radios.filter((r) => r !== suave)) {
    permutaciones.push({
      input: { tema: claro, radio, producto: sistema },
      include: incluir("radio"),
      prepare: (c: string) => `[data-radio="${radio}"] {\n  ${c}\n}`,
    });
  }
  for (const producto of contextos.productos.filter((p) => p !== sistema)) {
    permutaciones.push({
      input: { tema: claro, radio: suave, producto },
      include: incluir("producto"),
      prepare: (c: string) => `[data-producto="${producto}"] {\n  ${c}\n}`,
    });
  }
  return css({
    filename: "variables.css",
    legacyHex: true,
    variableName: (token) => nombreDeVariable(token.id),
    permutations: permutaciones.map((p) => ({ ...p, transform: conUnidad })),
  });
}

function complementoPropio(contextos: Contextos): Plugin {
  return {
    name: "coddvisor-tokens",
    enforce: "post",
    build({ tokens, outputFile }) {
      outputFile("tema.web.css", temaWeb(tokens, contextos));
      outputFile("nombres.ts", nombresTs(tokens, contextos));
      outputFile("correo.ts", correoTs(tokens));
    },
  };
}

/** El complemento de CSS pone encima de cada variable la descripción de su
 * token, pero en un alias pone la del token al que apunta: --popover diría «La
 * tarjeta». Se quitan esos comentarios, también los de varias líneas, y la
 * cabecera en inglés; la descripción de cada token está en fuente/. */
function variablesSinComentarios(css: string): string {
  const cuerpo = css.replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n?/gm, "");
  if (cuerpo.includes("/*")) throw new Error("variables.css: quedó un comentario sin quitar");
  return `/* ${CABECERA("fuente/")} */\n\n${cuerpo.trimStart()}`;
}

/** Lee fuente/ y devuelve cada archivo de generado/ con su contenido. */
export async function generar(): Promise<Map<string, string>> {
  const contextos = await leerContextos();
  const cwd = new URL("./", import.meta.url);
  const config = defineConfig(
    {
      tokens: ["./fuente/resolver.json"],
      outDir: "./generado/",
      plugins: [complementoCss(contextos), complementoPropio(contextos)],
    },
    { cwd },
  );
  const { tokens, sources, resolver } = await parse(
    [{ src: await readFile(RESOLVER, "utf8"), filename: RESOLVER }],
    { config, req: async (url) => readFile(url, "utf8") },
  );
  const { outputFiles } = await build(tokens, { resolver, sources, config });
  const archivos = new Map<string, string>();
  for (const archivo of outputFiles) {
    let contenido =
      typeof archivo.contents === "string" ? archivo.contents : archivo.contents.toString("utf8");
    if (archivo.filename === "variables.css") contenido = variablesSinComentarios(contenido);
    archivos.set(archivo.filename, contenido.endsWith("\n") ? contenido : `${contenido}\n`);
  }
  // Las esquinas del teléfono: los tokens resueltos con cada escala, en el modo y el producto de fábrica.
  archivos.set(
    "radios.movil.ts",
    radiosMovilTs(
      new Map(
        contextos.radios.map((radio) => [
          radio,
          resolver.apply({
            tema: contextos.temaDeFabrica,
            radio,
            producto: contextos.productoDeFabrica,
          }),
        ]),
      ),
    ),
  );
  // Las letras que lleva la app de cada producto, con los tokens resueltos de cada uno.
  archivos.set(
    "letras.movil.ts",
    letrasMovilTs(
      new Map(
        contextos.productos.map((producto) => [
          producto,
          resolver.apply({
            tema: contextos.temaDeFabrica,
            radio: contextos.radioDeFabrica,
            producto,
          }),
        ]),
      ),
      contextos.productoDeFabrica,
    ),
  );
  // El tema del teléfono sale de lo que ya se armó para la web, uno por producto.
  const variables = archivos.get("variables.css");
  const temaDeLaWeb = archivos.get("tema.web.css");
  if (variables === undefined || temaDeLaWeb === undefined) {
    throw new Error("Faltan variables.css o tema.web.css: de ahí sale el tema del teléfono");
  }
  for (const producto of contextos.productos) {
    archivos.set(
      archivoDelTemaMovil(producto, contextos.productoDeFabrica),
      temaMovil({
        variables,
        temaWeb: temaDeLaWeb,
        temas: contextos.temas,
        temaDeFabrica: contextos.temaDeFabrica,
        producto,
        productoDeFabrica: contextos.productoDeFabrica,
        radioDeFabrica: contextos.radioDeFabrica,
        cabecera: CABECERA("fuente/"),
      }),
    );
  }
  return archivos;
}
