// El convertidor de los documentos legales (RF-TAL-34), sin librería: títulos
// (#, ##, ###), párrafos y listas. No entiende nada más, a propósito: todo lo
// demás que traiga el texto sale escrito tal cual, escapado, y así un documento
// no puede meter código en la página.

const ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapar = (t: string): string => t.replace(/[&<>"']/g, (c) => ESCAPES[c] as string);

const TITULO = /^(#{1,3})\s+(.*)$/;
const PUNTO = /^(?:-|(\d+)[.)])\s+(.*)$/;

interface Bloque {
  readonly tipo: "p" | "ul" | "ol";
  /** El número que trae cada punto de una lista numerada. */
  readonly numeros: number[];
  readonly textos: string[];
}

function escribir({ tipo, numeros, textos }: Bloque): string {
  if (tipo === "p") return `<p>${escapar(textos.join(" "))}</p>`;
  // Los números son los del documento: el abogado cita sus cláusulas por ellos.
  const primero = numeros[0] ?? 1;
  const inicio = tipo === "ol" && primero !== 1 ? ` start="${primero}"` : "";
  let sigue = primero;
  const puntos = textos.map((t, i) => {
    const n = numeros[i] ?? sigue;
    const valor = tipo === "ol" && n !== sigue ? ` value="${n}"` : "";
    sigue = n + 1;
    return `<li${valor}>${escapar(t)}</li>`;
  });
  return `<${tipo}${inicio}>${puntos.join("")}</${tipo}>`;
}

/** El HTML de un documento. `nivel` es el del encabezado que toma «#» dentro de la página. */
export function convertirDocumento(texto: string, nivel: 2 | 3): string {
  const salida: string[] = [];
  let bloque: Bloque | undefined;
  const cerrar = () => {
    if (bloque) salida.push(escribir(bloque));
    bloque = undefined;
  };
  for (const renglon of texto.split(/\r?\n/)) {
    const limpio = renglon.trim();
    const titulo = TITULO.exec(limpio);
    let punto = PUNTO.exec(limpio);
    // Como en CommonMark: a un párrafo solo lo corta una lista que empieza en 1. Así «Ley N.°»
    // seguido de «29733. …» en el renglón de abajo sigue siendo el párrafo, con su número.
    if (bloque?.tipo === "p" && punto?.[1] !== undefined && punto[1] !== "1") punto = null;
    if (limpio === "") cerrar();
    else if (titulo) {
      cerrar();
      const h = `h${nivel + (titulo[1] as string).length - 1}`;
      salida.push(`<${h}>${escapar(titulo[2] as string)}</${h}>`);
    } else if (punto) {
      const tipo = punto[1] === undefined ? "ul" : "ol";
      if (bloque?.tipo !== tipo) {
        cerrar();
        bloque = { tipo, numeros: [], textos: [] };
      }
      if (punto[1] !== undefined) bloque.numeros.push(Number(punto[1]));
      bloque.textos.push(punto[2] as string);
    } else if (bloque && (bloque.tipo === "p" || /^\s/.test(renglon))) {
      // El párrafo sigue; en una lista, solo el renglón con sangría sigue en su punto.
      if (bloque.tipo === "p") bloque.textos.push(limpio);
      else bloque.textos.push(`${bloque.textos.pop()} ${limpio}`);
    } else {
      cerrar();
      bloque = { tipo: "p", numeros: [], textos: [limpio] };
    }
  }
  cerrar();
  return salida.join("\n");
}
