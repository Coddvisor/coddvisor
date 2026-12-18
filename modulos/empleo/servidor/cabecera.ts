// La cabecera de un aviso que se comparte (RF-TAL-31): el título y las metas que
// lee un chat sin ejecutar la página. La puerta de talento.coddvisor.com la pega
// tal cual, así que aquí se escapa todo y solo se arman <title> y <meta>. No
// lleva el nombre del negocio, las tareas ni ninguna dirección; y de un aviso
// que no está a la vista, ningún dato suyo.
import { dineroDesdeBase, monedaDesdeCatalogo } from "@coddvisor/nucleo";
import { existe, formatoDe, importe, texto } from "@coddvisor/textos";
import { type DeOpcion, opcionEnFrase } from "../contratos/frases.ts";

/** El nombre fijo de la imagen de la marca en la web de Talento. */
export const IMAGEN_PARA_COMPARTIR = "/compartir.png";

/** Lo que se lee de un aviso a la vista para su cabecera. */
export interface DatosDeLaCabecera {
  readonly pais: string;
  readonly oficio: string;
  readonly puesto: string;
  readonly puestoViaja: boolean;
  readonly distrito: string;
  readonly distritoViaja: boolean;
  readonly opciones: readonly DeOpcion[];
}

// Los largos se cortan antes de escapar, así nunca queda una marca a medias.
const LARGO_DEL_PUESTO = 80;
const LARGO_DEL_DISTRITO = 60;
const LARGO_DE_LA_DESCRIPCION = 300;

const MARCAS: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Sin saltos de línea ni caracteres de control, en una sola línea y cortado por letras enteras. */
function limpio(valor: string, largo: number): string {
  const linea = valor.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim();
  return [...linea].slice(0, largo).join("").trim();
}
const escapado = (valor: string): string => valor.replace(/[&<>"']/g, (c) => MARCAS[c] ?? c);

const titulo = (valor: string) => `<title>${escapado(valor)}</title>`;
const meta = (atributo: "name" | "property", nombre: string, valor: string) =>
  `<meta ${atributo}="${nombre}" content="${escapado(valor)}">`;

function armar(t: {
  pestana: string;
  nombre: string;
  descripcion: string;
  imagen: string;
  url?: string;
}): string {
  return [
    titulo(t.pestana),
    meta("name", "description", t.descripcion),
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", texto("talento.marco.nombre")),
    meta("property", "og:title", t.nombre),
    meta("property", "og:description", t.descripcion),
    meta("property", "og:image", t.imagen),
    ...(t.url ? [meta("property", "og:url", t.url)] : []),
  ].join("\n");
}

const enPestana = (nombre: string) =>
  texto("talento.enlace.pestana", { nombre, marca: texto("talento.marco.nombre") });

/** El nombre que sale en lugar de un puesto que no puede viajar. */
function nombreDelOficio(oficio: string): string {
  const clave = `talento.oficios.${oficio}`;
  return oficio !== "otro" && existe(clave) ? texto(clave) : texto("talento.enlace.sin_oficio");
}

function montoDelPais(pais: string) {
  const formato = formatoDe(pais);
  return (valor: string, moneda: string): string => {
    const decimales = (valor.split(".")[1] ?? "").length;
    const laMoneda = monedaDesdeCatalogo(moneda, decimales);
    const elMonto = dineroDesdeBase(moneda, valor);
    if (!laMoneda.ok || !elMonto.ok)
      throw new TypeError(`Un sueldo en «${moneda}» no se entiende.`);
    return importe(elMonto.value, laMoneda.value, formato);
  };
}

/** La cabecera de un aviso a la vista. */
export function cabeceraDeAviso(d: DatosDeLaCabecera, origen: string, camino: string): string {
  const nombre = limpio(d.puestoViaja ? d.puesto : nombreDelOficio(d.oficio), LARGO_DEL_PUESTO);
  const monto = montoDelPais(d.pais);
  const opciones = d.opciones.map((o) => opcionEnFrase({ ...o, personas: null }, monto));
  const distrito = d.distritoViaja ? limpio(d.distrito, LARGO_DEL_DISTRITO) : "";
  const con = (lista: string) =>
    distrito
      ? texto("talento.enlace.descripcion", { opciones: lista, distrito })
      : texto("talento.enlace.descripcion_sin_distrito", { opciones: lista });
  // Se quitan opciones enteras hasta que quepa: nunca una a medias ni sin el distrito.
  let caben = opciones.length;
  let descripcion = con(opciones.join("; "));
  while (caben > 1 && descripcion.length > LARGO_DE_LA_DESCRIPCION) {
    caben -= 1;
    descripcion = con(
      texto("talento.enlace.hay_mas", { opciones: opciones.slice(0, caben).join("; ") }),
    );
  }
  return armar({
    pestana: enPestana(nombre),
    nombre,
    descripcion: limpio(descripcion, LARGO_DE_LA_DESCRIPCION),
    imagen: `${origen}${IMAGEN_PARA_COMPARTIR}`,
    url: `${origen}${camino}`,
  });
}

/** La cabecera de lo que no está a la vista: la misma para todos, sin ningún dato del aviso. */
export function cabeceraDeLoQueNoEsta(origen: string): string {
  const nombre = texto("talento.enlace.no_esta");
  return armar({
    pestana: enPestana(nombre),
    nombre,
    descripcion: texto("talento.enlace.no_esta_descripcion"),
    imagen: `${origen}${IMAGEN_PARA_COMPARTIR}`,
  });
}
