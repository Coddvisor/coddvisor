/**
 * El HTML de las páginas de la comunidad, seguro desde su forma: todo lo que se
 * mete en una página se escapa, salvo otro pedazo que ya pasó por aquí. Así un
 * texto que escribió una persona nunca se vuelve una etiqueta, aunque traiga
 * «<script>» (comunidad-etapa-2.md, sección 11: todo texto de una persona sale
 * escapado).
 *
 * Promete: `html` escapa cada valor que recibe; solo el texto escrito en el
 * código del servicio queda tal cual. Asume: ningún valor de la base ni de la
 * dirección se escribe en ese texto del código.
 */

/** Un pedazo de HTML que ya está seguro. Se arma solo con `html` y `unir`. */
export interface Html {
  readonly seguro: string;
}

const ESCAPES: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const PARA_ESCAPAR = /[&<>"']/g;

/** Un texto escrito como texto: sus signos de HTML dejan de serlo. */
export function escapar(texto: string): string {
  return texto.replace(PARA_ESCAPAR, (signo) => ESCAPES[signo] ?? signo);
}

export type Valor = Html | string | number | null | readonly Html[];

const esHtml = (valor: unknown): valor is Html => typeof valor === "object" && valor !== null && "seguro" in valor;

function comoHtml(valor: Valor): string {
  if (valor === null) return "";
  if (typeof valor === "string") return escapar(valor);
  if (typeof valor === "number") return escapar(String(valor));
  if (esHtml(valor)) return valor.seguro;
  return valor.map((v) => v.seguro).join("");
}

/** Arma un pedazo de HTML: el texto del código queda tal cual, y cada valor se escapa. */
export function html(partes: TemplateStringsArray, ...valores: readonly Valor[]): Html {
  let seguro = partes[0] ?? "";
  valores.forEach((valor, i) => {
    seguro += comoHtml(valor) + (partes[i + 1] ?? "");
  });
  return { seguro };
}

/** Varios pedazos, uno después de otro. */
export const unir = (piezas: readonly Html[]): Html => ({ seguro: piezas.map((p) => p.seguro).join("") });

export const NADA: Html = { seguro: "" };
