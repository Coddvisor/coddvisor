/**
 * Las páginas de la comunidad, armadas en el servidor para que Google las lea
 * (comunidad-etapa-2.md, sección 11), como las del prototipo aprobado al
 * terminar la etapa 2: la comunidad se puede leer y nadie escribe todavía.
 *
 * Promete: cada página es HTML completo, sin programas del navegador, con todo
 * su texto del catálogo y todo texto de una persona escapado (html.ts). La
 * descripción de quien escribe sale solo de lo que la base dejó mostrar.
 * Asume: los datos ya vienen leídos y revisados; aquí no se consulta nada.
 */
import {
  armarHilo, escribirCursor, VISTA_POR_OMISION, VISTAS,
  type Caso, type Cursor, type Espacio, type HiloEnLista, type HiloLeido, type Presentacion, type Procedencia, type RamaDelHilo,
  type RespuestaLeida, type Vista,
} from "#modulos/comunidad";
import { cuando, decir, dondeVa, fecha, firmaDe, nombreDelEspacio, respuestas, sirvio, type FirmaVisible } from "./frases.ts";
import { html, NADA, type Html } from "./html.ts";
import type { ClaveDeTexto, Textos } from "./textos.ts";

/** Las direcciones de la comunidad, en su propia dirección (comunidad.coddvisor.com). */
export const CAMINOS = {
  inicio: "/",
  espacios: "/espacios",
  espacio: "/espacio/",
  hilo: "/hilo/",
  buscar: "/buscar",
} as const;

/** Lo que pide la dirección para una vista y su cursor. */
export const PARAMETROS = { vista: "vista", desde: "desde", texto: "q" } as const;

/** Los archivos fijos que usan las páginas: los sirve Cloudflare. */
const ARCHIVOS = {
  colores: "/marca/colores.css",
  medidas: "/diseno/medidas.css",
  estilos: "/comunidad/comunidad.css",
  icono: "/marca/logo/favicon.svg",
  logo: "/marca/logo/coddvisor-logotipo-horizontal.svg",
  logoOscuro: "/marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg",
} as const;

/** El largo de lo que se muestra de una publicación en el título de su página y en su descripción para Google. */
const LARGO_DEL_TITULO = 70;
const LARGO_DE_LA_DESCRIPCION = 160;
const LARGO_MAXIMO_DE_LA_BUSQUEDA_EN_EL_CAMPO = 100;

export interface Contexto {
  readonly textos: Textos;
  readonly ahoraMs: number;
}

/** Corta un texto en una palabra, sin pasar del largo. */
function corto(texto: string, largo: number): string {
  const limpio = texto.replace(/\s+/g, " ").trim();
  if (limpio.length <= largo) return limpio;
  const cortado = limpio.slice(0, largo);
  const espacio = cortado.lastIndexOf(" ");
  return (espacio > largo / 2 ? cortado.slice(0, espacio) : cortado).replace(/[\s,;:.]+$/, "");
}

const d = (c: Contexto, clave: ClaveDeTexto, valores?: Readonly<Record<string, string | number>>): string => decir(c.textos, clave, valores);

// ---------------------------------------------------------------------------
// El marco de toda página
// ---------------------------------------------------------------------------

type Seccion = "inicio" | "espacios" | "buscar" | null;

interface Marco {
  readonly titulo: string;
  readonly descripcion: string | null;
  /** Si Google la puede guardar: las de un error o de algo que ya no está, no. */
  readonly indexar: boolean;
  readonly seccion: Seccion;
  readonly contenido: Html;
}

const ICONOS: Readonly<Record<"inicio" | "espacios" | "buscar" | "elegida", Html>> = {
  inicio: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`,
  espacios: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  buscar: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>`,
  elegida: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
};

function enlaceDeLaBarra(c: Contexto, seccion: "inicio" | "espacios" | "buscar", actual: Seccion, camino: string, clave: ClaveDeTexto): Html {
  const marca = seccion === actual ? html` aria-current="page"` : NADA;
  return html`<a class="barra-enlace" href="${camino}"${marca}>${ICONOS[seccion]}<span>${d(c, clave)}</span></a>`;
}

function marco(c: Contexto, m: Marco): Html {
  return html`<!doctype html>
<html lang="es-PE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
${m.indexar ? NADA : html`<meta name="robots" content="noindex">`}
<title>${m.titulo}</title>
${m.descripcion === null ? NADA : html`<meta name="description" content="${m.descripcion}">`}
<link rel="icon" href="${ARCHIVOS.icono}" type="image/svg+xml">
<link rel="stylesheet" href="${ARCHIVOS.colores}">
<link rel="stylesheet" href="${ARCHIVOS.medidas}">
<link rel="stylesheet" href="${ARCHIVOS.estilos}">
</head>
<body>
<div class="app">
<header class="cabecera">
<div class="cabecera-in">
<a class="logo" href="${CAMINOS.inicio}" aria-label="${d(c, "comunidad.inicio-del-logo")}">
<picture><source srcset="${ARCHIVOS.logoOscuro}" media="(prefers-color-scheme: dark)"><img src="${ARCHIVOS.logo}" width="160" height="24" alt=""></picture>
<span class="logo-seccion">${d(c, "comunidad.marca.seccion")}</span>
</a>
</div>
<div class="franja"></div>
</header>
<main class="pantalla">
${m.contenido}
</main>
<nav class="barra" aria-label="${d(c, "comunidad.barra")}">
<div class="barra-in">
${enlaceDeLaBarra(c, "inicio", m.seccion, CAMINOS.inicio, "comunidad.barra.inicio")}
${enlaceDeLaBarra(c, "espacios", m.seccion, CAMINOS.espacios, "comunidad.barra.espacios")}
${enlaceDeLaBarra(c, "buscar", m.seccion, CAMINOS.buscar, "comunidad.barra.buscar")}
</div>
</nav>
</div>
</body>
</html>
`;
}

const soloLeer = (c: Contexto): Html =>
  html`<div class="caja caja-hielo"><p><b>${d(c, "comunidad.solo-leer.titulo")}</b> ${d(c, "comunidad.solo-leer.texto")}</p></div>`;

// ---------------------------------------------------------------------------
// Las listas
// ---------------------------------------------------------------------------

/** Lo que se sabe de quien escribió cada cosa de una página: cómo se presenta y, sin firma, su caso. */
export interface Firmas {
  readonly presentaciones: ReadonlyMap<string, Presentacion>;
  readonly casos: ReadonlyMap<string, Caso>;
}

function firmaDelAporte(c: Contexto, firmas: Firmas, id: string, autor: HiloEnLista["autor"]): FirmaVisible {
  return firmaDe(c.textos, autor, autor.perfil === null ? undefined : firmas.presentaciones.get(autor.perfil), firmas.casos.get(id));
}

function verFirma(firma: FirmaVisible, cuandoTexto: string | null, clase = "firma"): Html {
  return html`<span class="${clase}"><b>${firma.nombre}</b>${firma.detalle === null ? NADA : html`<span>${firma.detalle}</span>`}${cuandoTexto === null ? NADA : html`<span class="cuando">${cuandoTexto}</span>`}</span>`;
}

const marcaDeEjemplo = (c: Contexto, origen: HiloEnLista["origen"]): Html =>
  origen === "contenido_inicial" ? html`<span class="acciones"><span class="marca-ejemplo">${d(c, "comunidad.hilo.ejemplo")}</span></span>` : NADA;

function tarjeta(c: Contexto, firmas: Firmas, h: HiloEnLista, mostrarEspacio: boolean): Html {
  const donde = mostrarEspacio ? dondeVa(c.textos, h.espacio, h.segundoEspacio) : null;
  const leSirvio = sirvio(c.textos, h.personas);
  const estado = h.elegidaEsDelEquipo ? d(c, "comunidad.hilo.respondida-por-el-equipo") : respuestas(c.textos, h.respuestas);
  const resuelta = h.tieneElegida && !h.elegidaEsDelEquipo ? html`<span>${d(c, "comunidad.hilo.resuelta")}</span>` : NADA;
  return html`<a class="hilo" href="${CAMINOS.hilo}${h.raiz}">
${donde === null ? NADA : html`<span class="hilo-espacio">${donde}</span>`}
<span class="hilo-texto">${h.texto}</span>
${marcaDeEjemplo(c, h.origen)}
${verFirma(firmaDelAporte(c, firmas, h.raiz, h.autor), null)}
<span class="hilo-meta">${leSirvio === null ? NADA : html`<span>${leSirvio}</span>`}<span>${estado}</span>${resuelta}<span class="cuando">${cuando(c.textos, c.ahoraMs, h.publicadoMs)}</span></span>
</a>`;
}

function direccionDeLaVista(base: string, vista: Vista, cursor: Cursor | null): string {
  const consulta = new URLSearchParams();
  if (vista !== VISTA_POR_OMISION) consulta.set(PARAMETROS.vista, vista);
  if (cursor !== null) consulta.set(PARAMETROS.desde, escribirCursor(cursor));
  const texto = consulta.toString();
  return texto === "" ? base : `${base}?${texto}`;
}

const CLAVE_DE_LA_VISTA: Readonly<Record<Vista, ClaveDeTexto>> = {
  sirvio: "comunidad.vista.sirvio",
  nuevo: "comunidad.vista.nuevo",
  sin_responder: "comunidad.vista.sin_responder",
};

function pestanas(c: Contexto, base: string, actual: Vista): Html {
  const enlaces = VISTAS.map((v) => html`<a class="pestana" href="${direccionDeLaVista(base, v, null)}"${v === actual ? html` aria-current="page"` : NADA}>${d(c, CLAVE_DE_LA_VISTA[v])}</a>`);
  return html`<nav class="pestanas" aria-label="${d(c, "comunidad.vistas")}">${enlaces}</nav>`;
}

export interface Lista {
  readonly vista: Vista;
  readonly hilos: readonly HiloEnLista[];
  readonly siguiente: Cursor | null;
  readonly firmas: Firmas;
}

function verLista(c: Contexto, base: string, lista: Lista, mostrarEspacio: boolean): Html {
  const nota = lista.vista === "sin_responder" ? html`<p class="nota">${d(c, "comunidad.vista.sin_responder.nota")}</p>` : NADA;
  const contenido = lista.hilos.length === 0
    ? html`<p class="nota">${d(c, "comunidad.lista.vacia")}</p>`
    : html`<div class="lista">${lista.hilos.map((h) => tarjeta(c, lista.firmas, h, mostrarEspacio))}</div>`;
  const mas = lista.siguiente === null ? NADA
    : html`<a class="boton boton-linea boton-ancho" href="${direccionDeLaVista(base, lista.vista, lista.siguiente)}">${d(c, "comunidad.lista.mas")}</a>`;
  return html`${pestanas(c, base, lista.vista)}${nota}${contenido}${mas}`;
}

function formularioDeBuscar(c: Contexto, id: string, valor: string, primario: boolean): Html {
  const clase = primario ? "boton boton-principal" : "boton boton-secundario";
  return html`<form class="campo" role="search" action="${CAMINOS.buscar}" method="get">
<label for="${id}">${d(c, primario ? "comunidad.buscar.campo" : "comunidad.buscar.etiqueta")}</label>
<div class="buscar-fila"><input id="${id}" name="${PARAMETROS.texto}" type="search" value="${valor}" placeholder="${d(c, "comunidad.buscar.ejemplo")}" maxlength="${LARGO_MAXIMO_DE_LA_BUSQUEDA_EN_EL_CAMPO}" autocomplete="off"><button class="${clase}" type="submit">${d(c, "comunidad.buscar.boton")}</button></div>
</form>`;
}

// ---------------------------------------------------------------------------
// Las páginas
// ---------------------------------------------------------------------------

export function paginaDeInicio(c: Contexto, lista: Lista): Html {
  return marco(c, {
    titulo: d(c, "comunidad.inicio.titulo-de-la-pagina"),
    descripcion: d(c, "comunidad.inicio.descripcion"),
    indexar: true,
    seccion: "inicio",
    contenido: html`<div class="encabezado"><h1>${d(c, "comunidad.inicio.titulo")}</h1><p class="bajada">${d(c, "comunidad.inicio.bajada")}</p></div>
${soloLeer(c)}
${formularioDeBuscar(c, "buscar-inicio", "", false)}
${verLista(c, CAMINOS.inicio, lista, true)}`,
  });
}

export function paginaDeEspacios(c: Contexto, espacios: readonly Espacio[]): Html {
  const temas = espacios.filter((e) => e.tipo === "tema");
  const rubros = espacios.filter((e) => e.tipo === "rubro");
  const enlace = (e: Espacio, clase: string): Html => {
    const nombre = nombreDelEspacio(c.textos, e.codigo, e.tipo);
    return nombre === null ? NADA : html`<a class="${clase}" href="${CAMINOS.espacio}${e.codigo}">${nombre}</a>`;
  };
  return marco(c, {
    titulo: d(c, "comunidad.espacios.titulo-de-la-pagina"),
    descripcion: d(c, "comunidad.espacios.bajada"),
    indexar: true,
    seccion: "espacios",
    contenido: html`<div class="encabezado"><h1>${d(c, "comunidad.espacios.titulo")}</h1><p class="bajada">${d(c, "comunidad.espacios.bajada")}</p></div>
<h2>${d(c, "comunidad.espacios.temas")}</h2>
<nav class="indice" aria-label="${d(c, "comunidad.espacios.temas")}">${temas.map((e) => enlace(e, "indice-enlace"))}</nav>
<h2>${d(c, "comunidad.espacios.rubros")}</h2>
<nav class="acciones" aria-label="${d(c, "comunidad.espacios.rubros")}">${rubros.map((e) => enlace(e, "accion"))}</nav>`,
  });
}

export function paginaDelEspacio(c: Contexto, espacio: Espacio, nombre: string, lista: Lista): Html {
  const bajada = espacio.tipo === "tema" ? deLaBajada(c, espacio.codigo) : null;
  return marco(c, {
    titulo: d(c, "comunidad.espacio.titulo-de-la-pagina", { espacio: nombre }),
    descripcion: bajada,
    indexar: true,
    seccion: "espacios",
    contenido: html`<nav class="miga"><a class="miga-enlace" href="${CAMINOS.espacios}">${d(c, "comunidad.miga.espacios")}</a></nav>
<div class="encabezado"><h1>${nombre}</h1>${bajada === null ? NADA : html`<p class="bajada">${bajada}</p>`}</div>
${verLista(c, `${CAMINOS.espacio}${espacio.codigo}`, lista, false)}`,
  });
}

function deLaBajada(c: Contexto, codigo: string): string | null {
  const clave = `comunidad.espacio.${codigo}.bajada`;
  return Object.prototype.hasOwnProperty.call(c.textos, clave) ? (c.textos as Readonly<Record<string, string>>)[clave] ?? null : null;
}

function origenDe(c: Contexto, procedencia: Procedencia): Html {
  if (procedencia.origen !== "guia" || procedencia.guia === null) return NADA;
  const guia = procedencia.guia;
  const [antes = "", despues = ""] = d(c, "comunidad.hilo.origen.guia").split("{guia}");
  const verificada = procedencia.verificadaEl === null ? null : fecha(c.textos, procedencia.verificadaEl);
  // Un enlace dentro de una frase: mide lo que la frase (WCAG 2.5.8, en una oración).
  return html`<p class="origen">${antes}<a class="enlace-en-el-texto" href="${guia.ruta}">${guia.titulo}</a>${despues}${verificada === null ? NADA : html` ${d(c, "comunidad.hilo.origen.verificada", { fecha: verificada })}`}</p>`;
}

function verRespuesta(c: Contexto, firmas: Firmas, r: RespuestaLeida): Html {
  const leSirvio = sirvio(c.textos, r.personas);
  return html`${verFirma(firmaDelAporte(c, firmas, r.id, r.autor), cuando(c.textos, c.ahoraMs, r.publicadoMs))}
<p class="texto">${r.texto ?? ""}</p>
${origenDe(c, r.procedencia)}
${leSirvio === null ? NADA : html`<p class="nota">${leSirvio}</p>`}`;
}

function verRama(c: Contexto, firmas: Firmas, rama: RamaDelHilo<RespuestaLeida>): Html {
  const r = rama.respuesta;
  const cuerpo = r.enCirculacion ? verRespuesta(c, firmas, r) : html`<p class="nota">${d(c, "comunidad.hilo.retirada")}</p>`;
  const segundas = rama.respuestas.length === 0 ? NADA
    : html`<div class="respuestas-2">${rama.respuestas.map((x) => html`<div class="respuesta-2">${verRespuesta(c, firmas, x)}</div>`)}</div>`;
  const elegida = rama.esLaElegida ? html`<span class="elegida-rotulo">${ICONOS.elegida}${d(c, "comunidad.hilo.elegida")}</span>` : NADA;
  return html`<article class="aporte${rama.esLaElegida ? " elegida" : ""}">${elegida}${cuerpo}${segundas}</article>`;
}

/** El nombre de cada espacio que pide un hilo, para su miga: el tema y, si va también ahí, el rubro. */
function miga(c: Contexto, tema: string, rubro: string | null): Html {
  const primero = nombreDelEspacio(c.textos, tema, "tema");
  const segundo = rubro === null ? null : nombreDelEspacio(c.textos, rubro, "rubro");
  return html`<nav class="miga">${primero === null ? NADA : html`<a class="miga-enlace" href="${CAMINOS.espacio}${tema}">${primero}</a>`}${segundo === null || rubro === null ? NADA : html`<a class="miga-enlace" href="${CAMINOS.espacio}${rubro}">${segundo}</a>`}</nav>`;
}

export function paginaDelHilo(c: Contexto, hilo: HiloLeido, firmas: Firmas): Html {
  const p = hilo.publicacion;
  const texto = p.texto ?? "";
  const ramas = armarHilo(hilo.respuestas, p.elegida);
  const leSirvio = sirvio(c.textos, p.personas);
  const firma = firmaDelAporte(c, firmas, p.id, p.autor);
  const enLaGuia = p.procedencia.origen === "guia" && p.procedencia.guia !== null && p.autor.autoria === "guia"
    ? html`<p class="nota">${d(c, "comunidad.hilo.pregunto-en-la-guia", { guia: p.procedencia.guia.titulo })}</p>` : NADA;
  const tambien = p.tambienEnLaGuia === null || p.tambienEnLaGuia <= 0 ? NADA
    : html`<span class="nota">${d(c, "comunidad.hilo.tambien-en-la-guia", { n: p.tambienEnLaGuia })}</span>`;
  const respuestasTitulo = html`<h2>${respuestas(c.textos, p.respuestas)}</h2>`;
  const cuerpo = ramas.length === 0
    ? html`<div class="caja"><p><b>${d(c, "comunidad.hilo.sin-respuestas")}</b></p></div>`
    : html`${respuestasTitulo}${ramas.map((r) => verRama(c, firmas, r))}`;
  return marco(c, {
    titulo: d(c, "comunidad.hilo.titulo-de-la-pagina", { texto: corto(texto, LARGO_DEL_TITULO) }),
    descripcion: corto(texto, LARGO_DE_LA_DESCRIPCION),
    indexar: true,
    seccion: null,
    contenido: html`${miga(c, p.espacio, p.segundoEspacio)}
<article class="aporte publicacion">
${marcaDeEjemplo(c, p.procedencia.origen)}
${verFirma(firma, cuando(c.textos, c.ahoraMs, p.publicadoMs), "firma firma-grande")}
${enLaGuia}
<h1 class="hilo-texto texto">${texto}</h1>
${leSirvio === null && tambien === NADA ? NADA : html`<div class="acciones">${leSirvio === null ? NADA : html`<span class="nota">${leSirvio}</span>`}${tambien}</div>`}
</article>
${cuerpo}
${hilo.hayMas ? html`<p class="nota">${d(c, "comunidad.hilo.hay-mas")}</p>` : NADA}
${soloLeer(c)}`,
  });
}

/** Lo que dice la búsqueda: nada que buscar, un texto muy largo, o lo que encontró. */
export type Busqueda =
  | { readonly estado: "vacia" }
  | { readonly estado: "larga"; readonly texto: string; readonly tope: number }
  | { readonly estado: "hecha"; readonly texto: string; readonly hilos: readonly HiloEnLista[]; readonly firmas: Firmas };

export function paginaDeBuscar(c: Contexto, busqueda: Busqueda): Html {
  const valor = busqueda.estado === "vacia" ? "" : busqueda.texto;
  let resultado: Html;
  if (busqueda.estado === "vacia") resultado = html`<p class="nota">${d(c, "comunidad.buscar.vacio")}</p>`;
  else if (busqueda.estado === "larga") resultado = html`<p class="aviso">${d(c, "comunidad.buscar.largo", { n: busqueda.tope })}</p>`;
  else if (busqueda.hilos.length === 0) resultado = html`<p class="nota">${d(c, "comunidad.buscar.sin-resultados")}</p>`;
  else resultado = html`<div class="lista">${busqueda.hilos.map((h) => tarjeta(c, busqueda.firmas, h, true))}</div>`;
  return marco(c, {
    titulo: d(c, "comunidad.buscar.titulo-de-la-pagina"),
    descripcion: null,
    // Cada búsqueda es otra dirección: Google no guarda resultados.
    indexar: false,
    seccion: "buscar",
    contenido: html`<div class="encabezado"><h1>${d(c, "comunidad.buscar.titulo")}</h1></div>
${formularioDeBuscar(c, "buscar-texto", valor, true)}
<p class="nota">${d(c, "comunidad.buscar.nota")}</p>
${resultado}`,
  });
}

function paginaDeUnAviso(c: Contexto, titulo: ClaveDeTexto, encabezado: ClaveDeTexto, texto: ClaveDeTexto, conVolver: boolean): Html {
  return marco(c, {
    titulo: d(c, titulo),
    descripcion: null,
    indexar: false,
    seccion: null,
    contenido: html`<div class="encabezado"><h1>${d(c, encabezado)}</h1><p class="bajada">${d(c, texto)}</p></div>
${conVolver ? html`<a class="boton boton-secundario boton-ancho" href="${CAMINOS.inicio}">${d(c, "comunidad.volver-al-inicio")}</a>` : NADA}`,
  });
}

export const paginaDeNoExiste = (c: Contexto): Html => paginaDeUnAviso(c, "comunidad.no-existe.titulo-de-la-pagina", "comunidad.no-existe.titulo", "comunidad.no-existe.texto", true);
export const paginaFuera = (c: Contexto): Html => paginaDeUnAviso(c, "comunidad.hilo.fuera.titulo-de-la-pagina", "comunidad.hilo.fuera.titulo", "comunidad.hilo.fuera.texto", true);
export const paginaCerrada = (c: Contexto): Html => paginaDeUnAviso(c, "comunidad.cerrada.titulo-de-la-pagina", "comunidad.cerrada.titulo", "comunidad.cerrada.texto", false);
export const paginaDeError = (c: Contexto): Html => paginaDeUnAviso(c, "comunidad.error.titulo-de-la-pagina", "comunidad.error.titulo", "comunidad.error.texto", true);
