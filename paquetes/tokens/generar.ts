// Arma tema.web.css desde tokens.json (DTCG 2025.10). Lo generado no se edita:
// se cambia tokens.json y se corre «pnpm --filter @coddvisor/tokens generar».
// Una prueba frena si el archivo quedó atrás.
//
// Qué sale:
// - :root con los primitivos (--marca-*), los papeles en claro (--primary,
//   --foreground...) y, abajo, los mismos papeles en oscuro: por
//   prefers-color-scheme y con data-theme="dark" (data-theme="light" lo fuerza claro);
// - @theme con las medidas, que Tailwind 4 vuelve utilidades (p-4, rounded-card,
//   text-body, h-control-height...). Primero borra lo de fábrica de Tailwind
//   (--*: initial): solo existe lo que está aquí;
// - @theme inline con los colores, que apuntan al papel con var(): así el modo
//   oscuro y, después, el tema del negocio cambian el valor sin tocar las clases.
//
// Por qué un generador propio y no Terrazzo: R1 necesita solo la hoja de la
// web, y así no entra una herramienta más. tokens.json sigue el formato DTCG,
// así que Terrazzo puede reemplazar este archivo sin cambiar los tokens.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const AQUI = import.meta.dirname;
const OSCURO = "com.coddvisor.oscuro";

type Nodo = { readonly [clave: string]: unknown };
interface Token {
  readonly $value: unknown;
  readonly $type?: string;
  readonly $extensions?: Readonly<Record<string, unknown>>;
}

export type Tokens = Nodo;

export function leerTokens(): Tokens {
  return JSON.parse(readFileSync(join(AQUI, "tokens.json"), "utf8")) as Tokens;
}

const esToken = (v: unknown): v is Token =>
  typeof v === "object" && v !== null && Object.hasOwn(v, "$value");

/** Los tokens de un grupo, en orden, con su ruta desde el grupo («oscuro.fondo»). */
function hojas(grupo: unknown, prefijo = "", tipo?: string): [string, Token][] {
  if (typeof grupo !== "object" || grupo === null) return [];
  // El $type de un grupo vale para sus tokens que no dicen el suyo (DTCG).
  const propio = (grupo as { $type?: unknown }).$type;
  const heredado = typeof propio === "string" ? propio : tipo;
  return Object.entries(grupo).flatMap(([clave, valor]): [string, Token][] => {
    if (clave.startsWith("$")) return [];
    const ruta = prefijo ? `${prefijo}.${clave}` : clave;
    if (!esToken(valor)) return hojas(valor, ruta, heredado);
    const conTipo = valor.$type === undefined && heredado ? { ...valor, $type: heredado } : valor;
    return [[ruta, conTipo]];
  });
}

function grupo(tokens: Tokens, nombre: string): unknown {
  return tokens[nombre];
}

/** El hex de un primitivo de color. */
function hex(valor: unknown): string {
  const h = (valor as { hex?: unknown }).hex;
  if (typeof h !== "string") throw new Error(`Un color sin hex: ${JSON.stringify(valor)}`);
  return h.toUpperCase();
}

/** Los primitivos de color, con su nombre («ambar», «oscuro.fondo») y su hex. */
export function primitivos(tokens: Tokens): [string, string][] {
  return hojas(grupo(tokens, "color")).map(([ruta, t]) => [ruta, hex(t.$value)]);
}

/** «{color.oscuro.fondo}» → «oscuro.fondo». */
function referencia(valor: unknown): string {
  const m = typeof valor === "string" ? /^\{color\.(.+)\}$/.exec(valor) : null;
  if (!m?.[1]) throw new Error(`Un papel tiene que nombrar un color primitivo: ${String(valor)}`);
  return m[1];
}

const variable = (ruta: string) => `--marca-${ruta.replace(/\./g, "-")}`;

/** El hex de un papel en un modo: para las pruebas de contraste. */
export function colorDelPapel(tokens: Tokens, papel: string, modo: "claro" | "oscuro"): string {
  const t = hojas(grupo(tokens, "role")).find(([r]) => r === papel)?.[1];
  if (!t) throw new Error(`No existe el papel ${papel}`);
  const ref = referencia(modo === "oscuro" ? (t.$extensions?.[OSCURO] ?? t.$value) : t.$value);
  const p = primitivos(tokens).find(([r]) => r === ref);
  if (!p) throw new Error(`El papel ${papel} nombra ${ref}, que no existe`);
  return p[1];
}

function medida(t: Token): string {
  const v = t.$value as unknown;
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) {
    if (t.$type === "cubicBezier") return `cubic-bezier(${v.join(", ")})`;
    return v.map((f) => (/\s/.test(String(f)) ? `"${f}"` : String(f))).join(", ");
  }
  const { value, unit } = v as { value?: unknown; unit?: unknown };
  if (typeof value !== "number" || typeof unit !== "string")
    throw new Error(`Una medida sin valor ni unidad: ${JSON.stringify(v)}`);
  return `${value}${unit}`;
}

/** Cada grupo de medidas, con el espacio de nombres de Tailwind 4 donde va. */
const EN_EL_TEMA: readonly [string, string][] = [
  ["font", "font"],
  ["text", "text"],
  ["weight", "font-weight"],
  ["leading", "leading"],
  ["tracking", "tracking"],
  ["spacing", "spacing"],
  ["radius", "radius"],
  ["ease", "ease"],
];
/** Las que no son utilidades de Tailwind: van como propiedades en :root. */
const FUERA_DEL_TEMA: readonly [string, string][] = [
  ["border-width", "border-width"],
  ["duration", "duration"],
  ["scale", "scale"],
  ["opacity", "opacity"],
];

export function generarTemaWeb(tokens: Tokens): string {
  const papeles = hojas(grupo(tokens, "role"));
  const lineas: string[] = [
    "/* Generado por paquetes/tokens/generar.ts desde tokens.json. No se edita: se cambia",
    "   tokens.json y se corre «pnpm --filter @coddvisor/tokens generar». */",
    "",
    ":root {",
  ];
  // En minúsculas, como las deja Biome al dar formato al CSS.
  for (const [ruta, h] of primitivos(tokens))
    lineas.push(`  ${variable(ruta)}: ${h.toLowerCase()};`);
  for (const [papel, t] of papeles)
    lineas.push(`  --${papel}: var(${variable(referencia(t.$value))});`);
  for (const [nombre, espacio] of FUERA_DEL_TEMA)
    for (const [ruta, t] of hojas(grupo(tokens, nombre)))
      lineas.push(`  --${espacio}-${ruta}: ${medida(t)};`);
  lineas.push("  color-scheme: light;", "}", "");

  const oscuro = papeles
    .filter(([, t]) => t.$extensions?.[OSCURO] !== undefined)
    .map(([papel, t]) => `--${papel}: var(${variable(referencia(t.$extensions?.[OSCURO]))});`);
  lineas.push(
    "@media (prefers-color-scheme: dark) {",
    '  :root:not([data-theme="light"]) {',
    ...oscuro.map((l) => `    ${l}`),
    "    color-scheme: dark;",
    "  }",
    "}",
    "",
    '[data-theme="dark"] {',
    ...oscuro.map((l) => `  ${l}`),
    "  color-scheme: dark;",
    "}",
    "",
    "@theme {",
    "  --*: initial;",
  );
  for (const [nombre, espacio] of EN_EL_TEMA)
    for (const [ruta, t] of hojas(grupo(tokens, nombre)))
      lineas.push(`  --${espacio}-${ruta}: ${medida(t)};`);
  // Las medidas de componente también como espaciado, para h-, w-, min-h- y size-.
  for (const [ruta, t] of hojas(grupo(tokens, "size")))
    lineas.push(`  --spacing-${ruta}: ${medida(t)};`);
  lineas.push("}", "", "@theme inline {");
  for (const [papel] of papeles) lineas.push(`  --color-${papel}: var(--${papel});`);
  lineas.push("}", "");
  return lineas.join("\n");
}

if (import.meta.main) {
  writeFileSync(join(AQUI, "tema.web.css"), generarTemaWeb(leerTokens()));
}
