// RF-TAL-29 (R17, T5): el PDF del CV a toques, escrito a mano y sin librería: una hoja,
// una columna, texto que se selecciona, con las letras estándar de todo lector
// (Helvetica y Helvetica en negrita, en WinAnsi) y sin foto, edad, fecha de
// nacimiento, DNI, estado civil, sexo ni puntaje. Lo que no entra al documento no
// entra al PDF: este archivo solo dibuja lo que armarDocumento le da.
//
// Nada sale de aquí salvo los bytes del archivo. Las letras que no existen en este
// PDF se cambian o se quitan antes de escribir (letra.ts).
import { IDIOMA } from "@coddvisor/textos/cv";
import type { Hoja } from "./datos.ts";
import { aLetraDelPdf, anchoDeTexto, byteDeWinAnsi, type Letra } from "./letra.ts";
import type { Documento } from "./modelo.ts";

/** Los títulos de las secciones, que salen del catálogo de textos (nunca de aquí). */
export interface Rotulos {
  readonly celular: string;
  readonly busca: string;
  readonly horarios: string;
  readonly experiencia: string;
  readonly sabeHacer: string;
  readonly estudios: string;
}

/** El tamaño de cada hoja en puntos (1 punto = 1/72 de pulgada). */
const HOJAS: Readonly<Record<Hoja, readonly [number, number]>> = {
  A4: [595.28, 841.89],
  Carta: [612, 792],
};

const MARGEN = 50;
const SANGRIA = 14;
/**
 * Del más cómodo de leer al más apretado: el primero que cabe en la hoja. Los de menos de 9 son para lo que casi nadie
 * escribe, todo lleno y con las letras más anchas: chico, pero baja.
 */
const TAMANOS = [12, 11.5, 11, 10.5, 10, 9.5, 9, 8.5, 8, 7.5, 7, 6.5, 6] as const;

interface Linea {
  readonly texto: string;
  readonly letra: Letra;
  readonly tamano: number;
  readonly x: number;
  /** Cuánto se baja antes de escribirla. */
  readonly antes: number;
}

/** Un texto en los renglones que caben en `ancho`, partiendo por palabras y, si no cabe, por letras. */
function partir(texto: string, letra: Letra, tamano: number, ancho: number): string[] {
  const renglones: string[] = [];
  let actual = "";
  const cabe = (t: string) => anchoDeTexto(t, letra, tamano) <= ancho;
  for (const palabra of texto.split(" ").filter((p) => p !== "")) {
    const prueba = actual === "" ? palabra : `${actual} ${palabra}`;
    if (cabe(prueba)) {
      actual = prueba;
      continue;
    }
    if (actual !== "") renglones.push(actual);
    actual = "";
    let resto = palabra;
    while (!cabe(resto)) {
      // Se parte la palabra en lo más largo que cabe.
      const letras = [...resto];
      let n = letras.length - 1;
      while (n > 1 && !cabe(letras.slice(0, n).join(""))) n--;
      renglones.push(letras.slice(0, n).join(""));
      resto = letras.slice(n).join("");
    }
    actual = resto;
  }
  if (actual !== "") renglones.push(actual);
  return renglones;
}

/** Un texto ya con las letras que tiene el PDF y los espacios de más fuera. */
function paraElPdf(texto: string): string {
  return aLetraDelPdf(texto).texto.replace(/ {2,}/g, " ").trim();
}

function armarLineas(doc: Documento, rotulos: Rotulos, ancho: number, tamano: number): Linea[] {
  const lineas: Linea[] = [];
  const poner = (
    texto: string,
    letra: Letra,
    t: number,
    x: number,
    antes: number,
    maximo: number,
  ) => {
    const partido = partir(texto, letra, t, maximo);
    partido.forEach((p, i) => {
      lineas.push({ texto: p, letra, tamano: t, x, antes: i === 0 ? antes : t * 1.3 });
    });
  };
  const util = ancho - 2 * MARGEN;
  const titulo = (texto: string) =>
    poner(paraElPdf(texto), "negrita", tamano + 1.5, MARGEN, tamano * 1.9, util);
  const punto = (texto: string, antes: number) => {
    // La viñeta es un círculo de WinAnsi (el 149); el texto sigue con sangría.
    const partido = partir(paraElPdf(texto), "normal", tamano, util - SANGRIA);
    partido.forEach((p, i) => {
      if (i === 0) lineas.push({ texto: "•", letra: "normal", tamano, x: MARGEN, antes });
      lineas.push({
        texto: p,
        letra: "normal",
        tamano,
        x: MARGEN + SANGRIA,
        antes: i === 0 ? 0 : tamano * 1.35,
      });
    });
  };

  poner(paraElPdf(doc.nombre), "negrita", tamano + 9, MARGEN, 0, util);
  poner(paraElPdf(doc.distrito), "normal", tamano + 1, MARGEN, tamano * 2.1, util);
  if (doc.celular !== undefined) {
    poner(
      `${paraElPdf(rotulos.celular)}: ${paraElPdf(doc.celular)}`,
      "normal",
      tamano + 1,
      MARGEN,
      tamano * 1.35,
      util,
    );
  }
  if (doc.busca.length > 0) {
    titulo(rotulos.busca);
    poner(doc.busca.map(paraElPdf).join(", "), "normal", tamano, MARGEN, tamano * 1.4, util);
  }
  if (doc.horarios.length > 0) {
    titulo(rotulos.horarios);
    poner(doc.horarios.map(paraElPdf).join(", "), "normal", tamano, MARGEN, tamano * 1.4, util);
  }
  if (doc.trabajos.length > 0) {
    titulo(rotulos.experiencia);
    for (const t of doc.trabajos) {
      const cabecera = [t.oficio, t.lugar, t.tiempo]
        .map(paraElPdf)
        .filter((x) => x !== "")
        .join(" - ");
      if (cabecera !== "") poner(cabecera, "negrita", tamano, MARGEN, tamano * 1.7, util);
      t.tareas.forEach((tarea, i) => {
        punto(tarea, i === 0 ? tamano * 1.4 : tamano * 1.35);
      });
    }
  }
  if (doc.primerTrabajo.length > 0) {
    titulo(rotulos.sabeHacer);
    doc.primerTrabajo.forEach((tarea, i) => {
      punto(tarea, i === 0 ? tamano * 1.4 : tamano * 1.35);
    });
  }
  if (doc.estudios !== undefined) {
    titulo(rotulos.estudios);
    poner(paraElPdf(doc.estudios), "normal", tamano, MARGEN, tamano * 1.4, util);
  }
  return lineas;
}

/** Un texto como una cadena PDF entre paréntesis, con cada letra como su número WinAnsi en octal. */
function cadena(texto: string): string {
  let salida = "";
  for (const c of texto) {
    const b = byteDeWinAnsi(c.codePointAt(0) ?? 0);
    if (b === null) continue;
    if (b >= 32 && b < 127 && b !== 40 && b !== 41 && b !== 92) salida += String.fromCharCode(b);
    else salida += `\\${b.toString(8).padStart(3, "0")}`;
  }
  return `(${salida})`;
}

const numero = (n: number): string => (Math.round(n * 100) / 100).toString();

/**
 * El CV como los bytes de un PDF de una hoja. Si ni con la letra más chica cabe, es un
 * error de quien cambió los topes: la prueba del CV más largo lo frena antes de unir.
 */
export function armarPdf(doc: Documento, rotulos: Rotulos, hoja: Hoja): Uint8Array {
  const [ancho, alto] = HOJAS[hoja];
  let elegida: { lineas: Linea[]; ys: number[] } | null = null;
  for (const tamano of TAMANOS) {
    const lineas = armarLineas(doc, rotulos, ancho, tamano);
    let y = alto - MARGEN - (lineas[0]?.tamano ?? tamano);
    const ys: number[] = [];
    lineas.forEach((l, i) => {
      if (i > 0) y -= l.antes;
      ys.push(y);
    });
    if (y >= MARGEN) {
      elegida = { lineas, ys };
      break;
    }
  }
  if (elegida === null) throw new Error("El CV no cabe en una hoja.");

  let contenido = "BT\n";
  elegida.lineas.forEach((l, i) => {
    const fuente = l.letra === "normal" ? "F1" : "F2";
    contenido += `/${fuente} ${numero(l.tamano)} Tf 1 0 0 1 ${numero(l.x)} ${numero(elegida?.ys[i] ?? 0)} Tm ${cadena(l.texto)} Tj\n`;
  });
  contenido += "ET\n";

  const objetos = [
    `<< /Type /Catalog /Pages 2 0 R /Lang (${IDIOMA}) >>`,
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${numero(ancho)} ${numero(alto)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`,
    `<< /Length ${contenido.length} >>\nstream\n${contenido}endstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];
  // Todo el archivo es ASCII: el largo de la cadena es el largo en bytes.
  let salida = "%PDF-1.4\n";
  const posiciones: number[] = [];
  objetos.forEach((o, i) => {
    posiciones.push(salida.length);
    salida += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = salida.length;
  salida += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const p of posiciones) salida += `${String(p).padStart(10, "0")} 00000 n \n`;
  salida += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(salida);
}
