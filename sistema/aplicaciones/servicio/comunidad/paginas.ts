/**
 * Las páginas de la comunidad, armadas en el servidor para que Google las lea
 * (comunidad-etapa-2.md, sección 11), como las del prototipo aprobado al
 * terminar la etapa 2: la comunidad se puede leer y nadie escribe todavía.
 *
 * Promete: cada página es HTML completo, sin programas del navegador, con todo
 * su texto del catálogo y todo texto de una persona escapado (html.ts). La
 * descripción de quien escribe sale solo de lo que la base dejó mostrar, y
 * junto a los espacios de su publicación solo si no dice de más
 * (dominio/negocio.ts). Toda página lleva el pie del sitio (el correo del
 * equipo, el libro de reclamaciones y la privacidad) y, en la cabecera, el
 * botón «Preguntar», que hoy lleva a las guías; las que Google guarda, su
 * dirección única. Lo que sale de una guía verificada lleva su sello, en la
 * lista y en el hilo, con la misma regla (dominio/sello.ts).
 * Asume: los datos ya vienen leídos y revisados; aquí no se consulta nada.
 */
import {
  armarHilo, escribirCursor, LIMITES_DE_LA_COMUNIDAD, negocioJuntoASusEspacios, verificadaDesde, VISTA_POR_OMISION, VISTAS,
  type Autor, type Caso, type Cursor, type Espacio, type EspacioDeLaPublicacion, type HiloEnLista, type HiloLeido, type Presentacion,
  type FuenteLeida, type Procedencia, type RamaDelHilo, type RespuestaLeida, type Vista,
} from "#modulos/comunidad";
import { cuando, decir, delDia, dondeVa, firmaDe, nombreDelEspacio, respuestas, sirvio, type ClavesDelDia, type FirmaVisible, type Reloj } from "./frases.ts";
import { html, NADA, type Html } from "./html.ts";
import type { ClaveDeTexto, Textos } from "./textos.ts";

/** Las direcciones de la comunidad, en su propia dirección (comunidad.coddvisor.com). */
export const CAMINOS = {
  inicio: "/",
  espacios: "/espacios",
  espacio: "/espacio/",
  hilo: "/hilo/",
  buscar: "/buscar",
  /** La lista de páginas para los buscadores, y lo que pueden recorrer. */
  mapa: "/sitemap.xml",
  robots: "/robots.txt",
} as const;

/**
 * Las guías del sitio, adonde lleva «Preguntar» mientras la comunidad solo se
 * lee. El origen del sitio es un dato de la configuración; los enlaces legales
 * del pie dependen del país y van en su catálogo de textos (comunidad.pie.*.camino).
 */
export const DEL_SITIO = { guias: "/blog/" } as const;

/** Lo que pide la dirección para una vista y su cursor. */
export const PARAMETROS = { vista: "vista", desde: "desde", texto: "q" } as const;

/** Los archivos fijos que usan las páginas: los sirve Cloudflare. */
const ARCHIVOS = {
  colores: "/marca/colores.css",
  medidas: "/diseno/medidas.css",
  letras: "/diseno/letras.css",
  /** La letra de todo el texto: se pide antes de que la nombre la hoja de estilos. */
  letraPrincipal: "/diseno/fuentes/space-grotesk-latin.woff2",
  estilos: "/comunidad/comunidad.css",
  icono: "/marca/logo/favicon.svg",
  /** La cabecera es siempre cobalto: el logo para fondo oscuro, con el gato ámbar. */
  logo: "/marca/logo/coddvisor-logotipo-horizontal-fondo-oscuro.svg",
  /** El gato solo, ámbar sobre cobalto: lo que firma el equipo dentro del sistema (marca/LEEME.md, regla 1). */
  gato: "/marca/logo/coddvisor-isotipo-fondo-oscuro.svg",
} as const;

/** El largo de lo que se muestra de una publicación en el título de su página y en su descripción para Google. */
const LARGO_DEL_TITULO = 70;
const LARGO_DE_LA_DESCRIPCION = 160;

export interface Contexto {
  readonly textos: Textos;
  /** El idioma de los textos, para el lang de la página (es-PE). */
  readonly idioma: string;
  readonly ahoraMs: number;
  /**
   * La zona horaria del país de la comunidad (nucleo.pais.zona_horaria): con ella
   * se cuentan hoy y ayer (EX-19). Null solo antes de leer la base, en las
   * páginas que no muestran fechas (no existe, cerrada, error).
   */
  readonly zona: string | null;
  /** El origen de la comunidad (https://comunidad.coddvisor.com): la dirección única de cada página. */
  readonly origen: string;
  /** El origen del sitio (https://www.coddvisor.com): las guías, el libro de reclamaciones y la privacidad. */
  readonly sitio: string;
}

/** Con qué se cuentan hoy y ayer en una página con fechas. Sin la zona del país es un error del programa, nunca la del servidor. */
function relojDe(c: Contexto): Reloj {
  if (c.zona === null) throw new Error("Una página con fechas necesita la zona horaria del país (EX-19)");
  return { idioma: c.idioma, zona: c.zona, ahoraMs: c.ahoraMs };
}

/** «Hoy», «Ayer» o «25/11/2026»: cuándo se publicó algo, junto a lo publicado (EX-19). */
const cuandoSePublico = (c: Contexto, publicadoMs: number): string => cuando(c.textos, relojDe(c), publicadoMs);

/** La clave de una frase con fecha y su fecha escrita, para un día AAAA-MM-DD que puede faltar. */
const delDiaQuePuedeFaltar = (c: Contexto, dia: string | null, claves: ClavesDelDia): ReturnType<typeof delDia> =>
  (dia === null ? null : delDia(relojDe(c), dia, claves));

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
  /**
   * Si Google la puede guardar, con su dirección única (camino y consulta), o
   * null si no: las de un error, de una búsqueda o de algo que ya no está.
   */
  readonly canonico: string | null;
  readonly seccion: Seccion;
  readonly contenido: Html;
  /** Lo que va al lado del contenido en la computadora: los espacios. En el celular no va. */
  readonly alLado?: Html | null;
  /**
   * Si la cabecera lleva «Preguntar» y la línea que dice que por ahora solo se
   * lee. No, solo en la página que ella misma lleva a las guías (cerrada).
   */
  readonly preguntaArriba?: boolean;
}

const ICONOS: Readonly<Record<"inicio" | "espacios" | "buscar" | "elegida" | "libro" | "sello" | "volver", Html>> = {
  inicio: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`,
  espacios: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`,
  buscar: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>`,
  elegida: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  // El mismo dibujo del libro que el pie del sitio (src/components/EnlaceLibro.astro de Coddvisor/web): propio de Coddvisor.
  libro: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7"/><path d="M9 12h5"/></svg>`,
  // Un escudo con su visto: lo verificado. El texto va siempre al lado (EX-18).
  sello: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5.5c0 4.3-2.9 7.9-7 9.5-4.1-1.6-7-5.2-7-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>`,
  volver: html`<svg class="icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>`,
};

/** Un texto del catálogo con un enlace en el lugar de su marca: «Escríbanos a {correo}». */
function conEnlace(texto: string, marca: string, enlace: Html): Html {
  const [antes = "", despues = ""] = texto.split(`{${marca}}`);
  return html`${antes}${enlace}${despues}`;
}

/** Un enlace legal del pie, en el sitio, si el catálogo del país le da un camino. Sin camino, no va. */
function enlaceDelPie(c: Contexto, camino: ClaveDeTexto, contenido: Html): Html {
  const adonde = d(c, camino);
  return adonde === "" ? NADA : html`<a class="pie-enlace" href="${c.sitio}${adonde}">${contenido}</a>`;
}

/**
 * Lo que el sitio pone al pie de toda página pública: el correo del equipo, el
 * libro de reclamaciones (Ley 29571, arts. 150 y 151: un enlace visible y
 * permanente) y la privacidad. En la comunidad también (sección 3, punto 6).
 */
function pie(c: Contexto): Html {
  const correo = d(c, "comunidad.pie.correo-del-equipo");
  const escribanos = conEnlace(d(c, "comunidad.pie.correo"), "correo", html`<a class="enlace-en-el-texto" href="mailto:${correo}">${correo}</a>`);
  return html`<footer class="pie">
<p>${escribanos}</p>
<nav class="pie-enlaces" aria-label="${d(c, "comunidad.pie")}">
${enlaceDelPie(c, "comunidad.pie.libro.camino", html`${ICONOS.libro}<span>${d(c, "comunidad.pie.libro")}</span>`)}
${enlaceDelPie(c, "comunidad.pie.privacidad.camino", html`${d(c, "comunidad.pie.privacidad")}`)}
</nav>
</footer>`;
}

/** Las tres secciones de la comunidad: van abajo en el celular y en la cabecera en la computadora. */
function enlacesDeLaComunidad(c: Contexto, actual: Seccion, clase: string): Html {
  const enlace = (seccion: "inicio" | "espacios" | "buscar", camino: string, clave: ClaveDeTexto): Html => {
    const marca = seccion === actual ? html` aria-current="page"` : NADA;
    return html`<a class="${clase}" href="${camino}"${marca}>${ICONOS[seccion]}<span>${d(c, clave)}</span></a>`;
  };
  return html`${enlace("inicio", CAMINOS.inicio, "comunidad.barra.inicio")}
${enlace("espacios", CAMINOS.espacios, "comunidad.barra.espacios")}
${enlace("buscar", CAMINOS.buscar, "comunidad.barra.buscar")}`;
}

/**
 * La cabecera: cobalto, como la del sitio (data-tema="oscuro" da sus papeles,
 * sin colores nuevos), con el único botón ámbar de la página. Mientras la
 * comunidad solo se lee, «Preguntar» lleva a las guías y una línea dice cómo se
 * pregunta ahí (sección 3). En la etapa 4 llevará a publicar, en el mismo lugar,
 * y a su izquierda irá «Entrar» (Continuar con Google), que se enciende junto
 * con escribir: hasta entonces no se muestra, porque prometer y no cumplir
 * frustra.
 */
function cabecera(c: Contexto, m: Marco): Html {
  const pregunta = m.preguntaArriba !== false;
  return html`<header class="cabecera" data-tema="oscuro">
<div class="cabecera-in">
<a class="logo" href="${CAMINOS.inicio}" aria-label="${d(c, "comunidad.inicio-del-logo")}"><img src="${ARCHIVOS.logo}" width="160" height="24" alt=""><span class="logo-seccion">${d(c, "comunidad.marca.seccion")}</span></a>
<nav class="cabecera-nav" aria-label="${d(c, "comunidad.barra")}">${enlacesDeLaComunidad(c, m.seccion, "cabecera-enlace")}</nav>
${pregunta ? html`<a class="boton boton-principal boton-preguntar" href="${c.sitio}${DEL_SITIO.guias}">${d(c, "comunidad.preguntar")}</a>` : NADA}
</div>
${pregunta ? html`<p class="cabecera-linea">${d(c, "comunidad.solo-leer.linea")}</p>` : NADA}
<div class="franja"></div>
</header>`;
}

function marco(c: Contexto, m: Marco): Html {
  const lado = m.alLado ?? null;
  return html`<!doctype html>
<html lang="${c.idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
${m.canonico === null ? html`<meta name="robots" content="noindex">` : html`<link rel="canonical" href="${c.origen}${m.canonico}">`}
<title>${m.titulo}</title>
${m.descripcion === null ? NADA : html`<meta name="description" content="${m.descripcion}">`}
<link rel="icon" href="${ARCHIVOS.icono}" type="image/svg+xml">
<link rel="preload" href="${ARCHIVOS.letraPrincipal}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${ARCHIVOS.colores}">
<link rel="stylesheet" href="${ARCHIVOS.medidas}">
<link rel="stylesheet" href="${ARCHIVOS.letras}">
<link rel="stylesheet" href="${ARCHIVOS.estilos}">
</head>
<body>
<div class="app">
${cabecera(c, m)}
<div class="cuerpo${lado === null ? "" : " con-lado"}">
<main class="pantalla">
${m.contenido}
</main>
${lado === null ? NADA : html`<aside class="al-lado">${lado}</aside>`}
</div>
${pie(c)}
<nav class="barra" aria-label="${d(c, "comunidad.barra")}">
<div class="barra-in">
${enlacesDeLaComunidad(c, m.seccion, "barra-enlace")}
</div>
</nav>
</div>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Las listas
// ---------------------------------------------------------------------------

/** Lo que se sabe de quien escribió cada cosa de una página: cómo se presenta, su caso si fue sin firma, y lo que dice cada espacio. */
export interface Firmas {
  readonly presentaciones: ReadonlyMap<string, Presentacion>;
  readonly casos: ReadonlyMap<string, Caso>;
  /** Los espacios del país, por su código: lo que cada uno dice de quien publica en él. */
  readonly espacios: ReadonlyMap<string, Espacio>;
  /** Por perfil, los espacios de un rubro o de una región donde tiene algo publicado en circulación. */
  readonly espaciosDeCadaPerfil: ReadonlyMap<string, readonly EspacioDeLaPublicacion[]>;
}

/** Los espacios de una publicación: el suyo y, si va también en otro, ese otro. */
const espaciosDe = (p: { readonly espacio: EspacioDeLaPublicacion; readonly segundoEspacio: EspacioDeLaPublicacion | null }): readonly EspacioDeLaPublicacion[] =>
  p.segundoEspacio === null ? [p.espacio] : [p.espacio, p.segundoEspacio];

/**
 * La firma de algo, con lo que la base dejó mostrar, y lo de su negocio solo si
 * no dice más que los espacios donde publicó (dominio/negocio.ts, decisión h).
 * Con perfil, se decide por persona: su nombre une sus publicaciones, así que
 * cuentan todos los espacios de un rubro o de una región donde tiene algo, en
 * toda página y también en lo que responde. Lo sin firma, por su publicación.
 */
function firmaDelAporte(c: Contexto, firmas: Firmas, id: string, autor: Autor, espaciosDeLaPublicacion: readonly EspacioDeLaPublicacion[]): FirmaVisible {
  const enLosEspacios = (espacios: readonly EspacioDeLaPublicacion[]) => espacios.map((e) => firmas.espacios.get(e.codigo));
  const presentacion = autor.perfil === null ? undefined : firmas.presentaciones.get(autor.perfil);
  const deLaPersona = autor.perfil === null ? [] : firmas.espaciosDeCadaPerfil.get(autor.perfil) ?? [];
  const caso = firmas.casos.get(id);
  return firmaDe(
    c.textos,
    autor,
    presentacion === undefined ? undefined
      : { ...presentacion, ...negocioJuntoASusEspacios(presentacion, enLosEspacios([...deLaPersona, ...espaciosDeLaPublicacion])) },
    caso === undefined ? undefined : { ...caso, ...negocioJuntoASusEspacios(caso, enLosEspacios(espaciosDeLaPublicacion)) },
  );
}

/** El gato que firma lo del equipo. Al lado de su nombre, sin texto propio; solo, con el nombre del equipo para quien no lo ve. */
const gato = (alt: string): Html => html`<img class="avatar" src="${ARCHIVOS.gato}" width="24" height="24" alt="${alt}">`;

/**
 * Una firma en una sola línea. Lo del equipo lleva el gato como avatar: así, cuando
 * lleguen las respuestas de las personas, nunca se confundirán con las suyas.
 */
function verFirma(firma: FirmaVisible, autor: Autor, cuandoTexto: string | null): Html {
  const avatar = autor.autoria === "equipo" ? gato("") : NADA;
  return html`<span class="firma">${avatar}${firma.nombre === null ? NADA : html`<b>${firma.nombre}</b>`}${firma.detalle === null ? NADA : html`<span>${firma.detalle}</span>`}${cuandoTexto === null ? NADA : html`<span class="cuando">${cuandoTexto}</span>`}</span>`;
}

const marcaDeEjemplo = (c: Contexto, origen: HiloEnLista["origen"]): Html =>
  origen === "contenido_inicial" ? html`<span class="marca-ejemplo">${d(c, "comunidad.hilo.ejemplo")}</span>` : NADA;

/** El sello de lo que sale de una guía verificada: ícono y texto, nunca solo el color (EX-18). */
const sello = (c: Contexto): Html => html`<span class="sello">${ICONOS.sello}<span>${d(c, "comunidad.hilo.sello")}</span></span>`;

/**
 * Una tarjeta responde de un vistazo de qué trata, si está respondida y si es
 * confiable: la pregunta, el comienzo de la respuesta que se ve primero (con el
 * gato y el filete del equipo si es suya) y, si sale de una guía verificada, su
 * sello encima y el día en que se verificó en lugar del día en que se publicó:
 * el de la publicación es el mismo en todas las de ejemplo, y el de la
 * verificación dice desde cuándo vale.
 * Quien usa lector de pantalla oye la pregunta como nombre del enlace, y lo
 * demás como su descripción: no 400 letras cada vez que pasa por una tarjeta.
 */
function tarjeta(c: Contexto, firmas: Firmas, h: HiloEnLista, mostrarEspacio: boolean): Html {
  const donde = mostrarEspacio ? dondeVa(c.textos, h.espacio, h.segundoEspacio) : null;
  const leSirvio = sirvio(c.textos, h.personas);
  const estado = h.elegidaEsDelEquipo ? d(c, "comunidad.hilo.respondida-por-el-equipo") : respuestas(c.textos, h.respuestas);
  const resuelta = h.tieneElegida && !h.elegidaEsDelEquipo ? html`<span>${d(c, "comunidad.hilo.resuelta")}</span>` : NADA;
  const primera = h.primeraRespuesta;
  const desde = primera === null ? null : verificadaDesde(primera.procedencia);
  const verificada = delDiaQuePuedeFaltar(c, desde, { hoy: "comunidad.hilo.verificada-hoy", ayer: "comunidad.hilo.verificada-ayer", otro: "comunidad.hilo.verificada-el" });
  const delEquipo = primera?.autoria === "equipo";
  const [titulo, resto] = [`t-${h.raiz}`, `d-${h.raiz}`];
  const respuesta = primera === null ? NADA
    : html`<span class="hilo-respuesta${delEquipo ? " del-equipo" : ""}">${desde === null ? NADA : sello(c)}<span class="hilo-adelanto">${delEquipo ? gato(d(c, "comunidad.firma.equipo")) : NADA}${corto(primera.texto, LIMITES_DE_LA_COMUNIDAD.largoDeLaPrimeraRespuesta)}</span></span>`;
  const cuandoTexto = verificada === null ? cuandoSePublico(c, h.publicadoMs) : d(c, verificada.clave, { fecha: verificada.fecha });
  return html`<a class="hilo" href="${CAMINOS.hilo}${h.raiz}" aria-labelledby="${titulo}" aria-describedby="${resto}">
${donde === null ? NADA : html`<span class="hilo-espacio">${donde}</span>`}
<span class="hilo-texto" id="${titulo}">${h.texto}</span>
<span class="hilo-resto" id="${resto}">${respuesta}
<span class="hilo-pie">${verFirma(firmaDelAporte(c, firmas, h.raiz, h.autor, espaciosDe(h)), h.autor, null)}${marcaDeEjemplo(c, h.origen)}${leSirvio === null ? NADA : html`<span>${leSirvio}</span>`}<span>${estado}</span>${resuelta}<span class="cuando">${cuandoTexto}</span></span></span>
</a>`;
}

/**
 * Al lado del contenido, en la computadora: los temas del país, para ir de uno a
 * otro sin volver al índice. Son los mismos espacios que ya se leyeron para las
 * firmas: no piden nada más a la base.
 */
function losEspacios(c: Contexto, espacios: ReadonlyMap<string, Espacio>, actual: { readonly codigo: string; readonly esSuPagina: boolean } | null): Html | null {
  const temas = espaciosDelIndice([...espacios.values()]).filter((e) => e.tipo === "tema");
  // En la página del espacio, es la página actual; en uno de sus hilos, solo el espacio donde está.
  const marca = (codigo: string): Html => (codigo !== actual?.codigo ? NADA : actual.esSuPagina ? html` aria-current="page"` : html` aria-current="true"`);
  const enlaces = temas.flatMap((e) => {
    const nombre = nombreDelEspacio(c.textos, e.codigo, e.tipo);
    return nombre === null ? [] : [html`<a class="al-lado-enlace" href="${CAMINOS.espacio}${e.codigo}"${marca(e.codigo)}>${nombre}</a>`];
  });
  if (enlaces.length === 0) return null;
  return html`<h2 class="rotulo">${d(c, "comunidad.al-lado")}</h2>
<nav class="al-lado-lista" aria-label="${d(c, "comunidad.al-lado")}">${enlaces}</nav>
<a class="al-lado-enlace al-lado-todos" href="${CAMINOS.espacios}">${d(c, "comunidad.al-lado.todos")}</a>`;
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
  /** Desde dónde sigue esta página, o null si es la primera: va en su dirección única. */
  readonly desde: Cursor | null;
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

/**
 * El buscador. Su botón es secundario: el ámbar es de «Preguntar» (EX-10). En el
 * inicio la etiqueta queda solo para quien lee con lector de pantalla: el campo
 * ya dice qué hace, y la pregunta sube en la pantalla.
 */
function formularioDeBuscar(c: Contexto, id: string, valor: string, enSuPagina: boolean): Html {
  return html`<form class="campo" role="search" action="${CAMINOS.buscar}" method="get">
<label for="${id}"${enSuPagina ? NADA : html` class="oculto"`}>${d(c, enSuPagina ? "comunidad.buscar.campo" : "comunidad.buscar.etiqueta")}</label>
<div class="buscar-fila"><input id="${id}" name="${PARAMETROS.texto}" type="search" value="${valor}" placeholder="${d(c, "comunidad.buscar.ejemplo")}" maxlength="${LIMITES_DE_LA_COMUNIDAD.largoMaximoDeLaBusqueda}" autocomplete="off"><button class="boton boton-secundario" type="submit">${d(c, "comunidad.buscar.boton")}</button></div>
</form>`;
}

// ---------------------------------------------------------------------------
// Las páginas
// ---------------------------------------------------------------------------

export function paginaDeInicio(c: Contexto, lista: Lista): Html {
  return marco(c, {
    titulo: d(c, "comunidad.inicio.titulo-de-la-pagina"),
    descripcion: d(c, "comunidad.inicio.descripcion"),
    // Con cursor, Google no la guarda: su dirección cambia con cada publicación. Sigue sus enlaces igual.
    canonico: lista.desde === null ? direccionDeLaVista(CAMINOS.inicio, lista.vista, null) : null,
    seccion: "inicio",
    // El contenido primero: en el celular, la primera pregunta se ve sin bajar.
    contenido: html`<div class="encabezado"><h1>${d(c, "comunidad.inicio.titulo")}</h1></div>
${formularioDeBuscar(c, "buscar-inicio", "", false)}
${verLista(c, CAMINOS.inicio, lista, true)}`,
    alLado: losEspacios(c, lista.firmas.espacios, null),
  });
}

/**
 * Los espacios del índice, y de la lista para los buscadores: los vivos de un
 * tema o de un rubro, como el prototipo. Los de una región y «Oportunidades»
 * tienen su página, a la que se llega desde lo que se publicó ahí; si el índice
 * los muestra, lo decide la fundadora.
 */
export const espaciosDelIndice = (espacios: readonly Espacio[]): readonly Espacio[] =>
  espacios.filter((e) => e.vivo && (e.tipo === "tema" || e.tipo === "rubro"));

export function paginaDeEspacios(c: Contexto, espacios: readonly Espacio[]): Html {
  const delIndice = espaciosDelIndice(espacios);
  const temas = delIndice.filter((e) => e.tipo === "tema");
  const rubros = delIndice.filter((e) => e.tipo === "rubro");
  const enlace = (e: Espacio, clase: string): Html => {
    const nombre = nombreDelEspacio(c.textos, e.codigo, e.tipo);
    return nombre === null ? NADA : html`<a class="${clase}" href="${CAMINOS.espacio}${e.codigo}">${nombre}</a>`;
  };
  return marco(c, {
    titulo: d(c, "comunidad.espacios.titulo-de-la-pagina"),
    descripcion: d(c, "comunidad.espacios.bajada"),
    canonico: CAMINOS.espacios,
    seccion: "espacios",
    contenido: html`<div class="encabezado"><h1>${d(c, "comunidad.espacios.titulo")}</h1><p class="bajada">${d(c, "comunidad.espacios.bajada")}</p></div>
<h2>${d(c, "comunidad.espacios.temas")}</h2>
<nav class="indice" aria-label="${d(c, "comunidad.espacios.temas")}">${temas.map((e) => enlace(e, "indice-enlace"))}</nav>
<h2>${d(c, "comunidad.espacios.rubros")}</h2>
<nav class="acciones" aria-label="${d(c, "comunidad.espacios.rubros")}">${rubros.map((e) => enlace(e, "accion"))}</nav>`,
  });
}

export function paginaDelEspacio(c: Contexto, espacio: Espacio, nombre: string, lista: Lista): Html {
  // Los temas y «Oportunidades» dicen de qué tratan; un rubro o una región se entiende por su nombre.
  const bajada = espacio.tipo === "rubro" || espacio.tipo === "region" ? null : deLaBajada(c, espacio.codigo);
  const base = `${CAMINOS.espacio}${espacio.codigo}`;
  return marco(c, {
    titulo: d(c, "comunidad.espacio.titulo-de-la-pagina", { espacio: nombre }),
    descripcion: bajada,
    canonico: lista.desde === null ? direccionDeLaVista(base, lista.vista, null) : null,
    seccion: "espacios",
    contenido: html`<nav class="miga"><a class="miga-enlace" href="${CAMINOS.espacios}">${ICONOS.volver}<span>${d(c, "comunidad.miga.espacios")}</span></a></nav>
<div class="encabezado"><h1>${nombre}</h1>${bajada === null ? NADA : html`<p class="bajada">${bajada}</p>`}</div>
${verLista(c, base, lista, false)}`,
    alLado: losEspacios(c, lista.firmas.espacios, { codigo: espacio.codigo, esSuPagina: true }),
  });
}

function deLaBajada(c: Contexto, codigo: string): string | null {
  const clave = `comunidad.espacio.${codigo}.bajada`;
  return Object.prototype.hasOwnProperty.call(c.textos, clave) ? (c.textos as Readonly<Record<string, string>>)[clave] ?? null : null;
}

/**
 * Una frase del catálogo con pedazos de HTML adentro (un enlace): cada {nombre}
 * de partes va en su lugar, y lo demás del texto, escapado. Así la frase entera
 * vive en el catálogo y el código no pega pedazos ni signos (EX-19).
 */
function conPartes(c: Contexto, clave: ClaveDeTexto, partes: Readonly<Record<string, Html>>, valores: Readonly<Record<string, string>> = {}): Html {
  const marcas = Object.fromEntries(Object.keys(partes).map((k) => [k, `{${k}}`]));
  const trozos = d(c, clave, { ...valores, ...marcas }).split(/\{([a-z]+)\}/);
  return html`${trozos.map((t, i) => (i % 2 === 1 ? partes[t] ?? NADA : html`${t}`))}`;
}

/** Una lista de pedazos unidos con las dos frases del catálogo: la de las del medio y la de la última. */
function enLista(c: Contexto, items: readonly Html[], dos: ClaveDeTexto, mas: ClaveDeTexto): Html {
  const [primero, ...resto] = items;
  if (primero === undefined) return NADA;
  return resto.reduce<Html>((antes, siguiente, i) => (i === resto.length - 1
    ? conPartes(c, dos, { primera: antes, ultima: siguiente })
    : conPartes(c, mas, { antes, siguiente })), primero);
}

/**
 * «Sale de» de una respuesta de ejemplo: cada guía de su última edición, en
 * orden, con el día en que se verificó la versión que se usó. Si alguna guía se
 * verificó después, el aviso de la respuesta vieja, con el enlace a cada una
 * (comunidad-contenido-inicial.md, «Atada a su guía»). Las guías viven en el
 * sitio: su dirección lleva el origen del sitio. Una que el sitio ya no publica
 * se nombra sin enlace y nunca se anuncia como al día.
 */
function saleDe(c: Contexto, procedencia: Procedencia): Html {
  if (procedencia.origen !== "contenido_inicial" || procedencia.fuentes.length === 0) return NADA;
  const nombre = (f: FuenteLeida): Html => (f.archivada ? html`${f.titulo}` : html`<a class="enlace-en-el-texto" href="${c.sitio}${f.ruta}">${f.titulo}</a>`);
  const guias = procedencia.fuentes.map((f) => {
    const dia = delDiaQuePuedeFaltar(c, f.verificadaEl,
      { hoy: "comunidad.hilo.sale-de.verificada-hoy", ayer: "comunidad.hilo.sale-de.verificada-ayer", otro: "comunidad.hilo.sale-de.verificada" });
    return dia === null ? nombre(f) : conPartes(c, dia.clave, { guia: nombre(f) }, { fecha: dia.fecha });
  });
  const linea = html`<p class="origen">${ICONOS.libro}<span>${conPartes(c, "comunidad.hilo.sale-de", { guias: enLista(c, guias, "comunidad.hilo.sale-de.dos", "comunidad.hilo.sale-de.mas") })}</span></p>`;
  const viejas = procedencia.fuentes.filter((f) => f.hayVersionNueva && !f.archivada);
  if (viejas.length === 0) return linea;
  // La fecha de la respuesta: la de la versión más vieja que se usó de esas guías.
  const fechas = viejas.map((f) => f.verificadaEl).filter((x): x is string => x !== null).sort();
  const varias = viejas.length > 1;
  const dia = delDiaQuePuedeFaltar(c, fechas[0] ?? null, varias
    ? { hoy: "comunidad.hilo.respuesta-vieja.hoy.varias", ayer: "comunidad.hilo.respuesta-vieja.ayer.varias", otro: "comunidad.hilo.respuesta-vieja.varias" }
    : { hoy: "comunidad.hilo.respuesta-vieja.hoy.una", ayer: "comunidad.hilo.respuesta-vieja.ayer.una", otro: "comunidad.hilo.respuesta-vieja.una" });
  const lista = enLista(c, viejas.map((f) => conPartes(c, "comunidad.hilo.respuesta-vieja.guia", { guia: nombre(f) })),
    "comunidad.hilo.respuesta-vieja.dos", "comunidad.hilo.respuesta-vieja.mas");
  const aviso = dia === null
    ? conPartes(c, varias ? "comunidad.hilo.respuesta-vieja.sin-fecha.varias" : "comunidad.hilo.respuesta-vieja.sin-fecha.una", { guias: lista })
    : conPartes(c, dia.clave, { guias: lista }, { fecha: dia.fecha });
  return html`${linea}<p class="aviso aviso-vieja">${aviso}</p>`;
}

function origenDe(c: Contexto, procedencia: Procedencia): Html {
  if (procedencia.origen === "contenido_inicial") return saleDe(c, procedencia);
  if (procedencia.origen !== "guia" || procedencia.guia === null) return NADA;
  const guia = procedencia.guia;
  const [antes = "", despues = ""] = d(c, "comunidad.hilo.origen.guia").split("{guia}");
  const verificada = delDiaQuePuedeFaltar(c, procedencia.verificadaEl,
    { hoy: "comunidad.hilo.origen.verificada-hoy", ayer: "comunidad.hilo.origen.verificada-ayer", otro: "comunidad.hilo.origen.verificada" });
  // Un enlace dentro de una frase: mide lo que la frase (WCAG 2.5.8, en una oración).
  // La guía vive en el sitio, no en la comunidad: su dirección lleva el origen del sitio.
  return html`<p class="origen">${ICONOS.libro}<span>${antes}<a class="enlace-en-el-texto" href="${c.sitio}${guia.ruta}">${guia.titulo}</a>${despues}${verificada === null ? NADA : html` ${d(c, verificada.clave, { fecha: verificada.fecha })}`}</span></p>`;
}

/** Cómo firma cada cosa dentro de un hilo. */
type FirmaEnElHilo = (id: string, autor: Autor) => FirmaVisible;

/**
 * Qué dice la página de algo que salió de circulación, según quién pudo sacarlo.
 * Lo de una guía y lo del equipo solo lo saca el equipo: quien preguntó en la guía
 * no tiene cuenta aquí, y lo pide al equipo. Lo de una persona, solo ella, al
 * retirarlo. Nunca dice el motivo (el sitio lo archivó, o su corrección espera).
 */
const SALIDA = {
  delEquipo: {
    respuesta: "comunidad.hilo.quitada-por-el-equipo",
    publicacion: "comunidad.hilo.publicacion-quitada-por-el-equipo",
    fuera: "comunidad.hilo.fuera.texto-del-equipo",
  },
  deQuienLaEscribio: {
    respuesta: "comunidad.hilo.retirada",
    publicacion: "comunidad.hilo.publicacion-retirada",
    fuera: "comunidad.hilo.fuera.texto",
  },
} as const satisfies Record<string, Record<string, ClaveDeTexto>>;
const salidaDe = (autor: Autor): (typeof SALIDA)[keyof typeof SALIDA] =>
  (autor.autoria === "guia" || autor.autoria === "equipo" ? SALIDA.delEquipo : SALIDA.deQuienLaEscribio);

function verRespuesta(c: Contexto, firma: FirmaEnElHilo, r: RespuestaLeida): Html {
  const leSirvio = sirvio(c.textos, r.personas);
  return html`<div class="aporte-cabeza">${verFirma(firma(r.id, r.autor), r.autor, cuandoSePublico(c, r.publicadoMs))}${verificadaDesde(r.procedencia) === null ? NADA : sello(c)}</div>
<p class="texto">${r.texto ?? ""}</p>
${origenDe(c, r.procedencia)}
${leSirvio === null ? NADA : html`<p class="nota">${leSirvio}</p>`}`;
}

function verRama(c: Contexto, firma: FirmaEnElHilo, rama: RamaDelHilo<RespuestaLeida>): Html {
  const r = rama.respuesta;
  const cuerpo = r.enCirculacion ? verRespuesta(c, firma, r) : html`<p class="nota">${d(c, salidaDe(r.autor).respuesta)}</p>`;
  const segundas = rama.respuestas.length === 0 ? NADA
    : html`<div class="respuestas-2">${rama.respuestas.map((x) => html`<div class="respuesta-2">${verRespuesta(c, firma, x)}</div>`)}</div>`;
  const elegida = rama.esLaElegida ? html`<span class="elegida-rotulo">${ICONOS.elegida}${d(c, "comunidad.hilo.elegida")}</span>` : NADA;
  // La del equipo, con su filete azul: se distingue de la de una persona sin depender de leer la firma.
  const delEquipo = r.enCirculacion && r.autor.autoria === "equipo";
  return html`<article class="aporte${rama.esLaElegida ? " elegida" : ""}${delEquipo ? " del-equipo" : ""}">${elegida}${cuerpo}${segundas}</article>`;
}

/** La miga de un hilo: el nombre de cada uno de sus espacios, según su tipo, con su enlace. El primero, con la flecha de volver. */
function miga(c: Contexto, espacios: readonly EspacioDeLaPublicacion[]): Html {
  const enlaces = espacios.map((e, i) => {
    const nombre = nombreDelEspacio(c.textos, e.codigo, e.tipo);
    return nombre === null ? NADA : html`<a class="miga-enlace" href="${CAMINOS.espacio}${e.codigo}">${i === 0 ? ICONOS.volver : NADA}<span>${nombre}</span></a>`;
  });
  return html`<nav class="miga">${enlaces}</nav>`;
}

/**
 * Un hilo. Si quien publicó lo retiró, queda su lugar y siguen las respuestas
 * de los demás (sección 5), sin que Google guarde la página: el que no tiene
 * ninguna respuesta que mostrar ya respondió 410 antes de llegar aquí.
 */
export function paginaDelHilo(c: Contexto, hilo: HiloLeido, firmas: Firmas): Html {
  const p = hilo.publicacion;
  const ramas = armarHilo(hilo.respuestas, p.elegida);
  const espacios = espaciosDe(p);
  // Quien publicó firma con los espacios de esta publicación; cada perfil, además, con los suyos de siempre.
  const firma: FirmaEnElHilo = (id, autor) =>
    firmaDelAporte(c, firmas, id, autor, autor.perfil !== null && autor.perfil === p.autor.perfil ? espacios : []);
  // Sin número: la tarjeta de la lista cuenta solo las de otros, y aquí se ven también las de quien preguntó.
  const cuerpo = ramas.length === 0
    ? html`<div class="caja"><p><b>${d(c, "comunidad.hilo.sin-respuestas")}</b></p></div>`
    : html`<h2>${d(c, "comunidad.hilo.respuestas.titulo")}</h2>${ramas.map((r) => verRama(c, firma, r))}`;
  const hayMas = hilo.hayMas ? html`<p class="nota">${d(c, "comunidad.hilo.hay-mas")}</p>` : NADA;

  if (!p.enCirculacion || p.texto === null) {
    return marco(c, {
      titulo: d(c, "comunidad.hilo.publicacion-retirada.titulo-de-la-pagina"),
      descripcion: null,
      canonico: null,
      seccion: null,
      contenido: html`${miga(c, espacios)}
<article class="aporte publicacion"><h1>${d(c, "comunidad.hilo.fuera.titulo")}</h1><p class="nota">${d(c, salidaDe(p.autor).publicacion)}</p></article>
${cuerpo}
${hayMas}`,
      alLado: losEspacios(c, firmas.espacios, { codigo: p.espacio.codigo, esSuPagina: false }),
    });
  }

  const texto = p.texto;
  const leSirvio = sirvio(c.textos, p.personas);
  const enLaGuia = p.procedencia.origen === "guia" && p.procedencia.guia !== null && p.autor.autoria === "guia"
    ? html`<p class="nota">${d(c, "comunidad.hilo.pregunto-en-la-guia", { guia: p.procedencia.guia.titulo })}</p>` : NADA;
  const tambien = p.tambienEnLaGuia === null || p.tambienEnLaGuia <= 0 ? NADA
    : html`<span class="nota">${d(c, "comunidad.hilo.tambien-en-la-guia", { n: p.tambienEnLaGuia })}</span>`;
  return marco(c, {
    titulo: d(c, "comunidad.hilo.titulo-de-la-pagina", { texto: corto(texto, LARGO_DEL_TITULO) }),
    descripcion: corto(texto, LARGO_DE_LA_DESCRIPCION),
    canonico: `${CAMINOS.hilo}${p.id}`,
    seccion: null,
    // Se lee como una conversación: primero la pregunta, como título; debajo, quién la hizo.
    contenido: html`${miga(c, espacios)}
<article class="aporte publicacion">
<h1 class="texto">${texto}</h1>
<div class="aporte-cabeza">${verFirma(firma(p.id, p.autor), p.autor, cuandoSePublico(c, p.publicadoMs))}${marcaDeEjemplo(c, p.procedencia.origen)}</div>
${enLaGuia}
${leSirvio === null && tambien === NADA ? NADA : html`<div class="acciones">${leSirvio === null ? NADA : html`<span class="nota">${leSirvio}</span>`}${tambien}</div>`}
</article>
${cuerpo}
${hayMas}`,
    alLado: losEspacios(c, firmas.espacios, { codigo: p.espacio.codigo, esSuPagina: false }),
  });
}

/** Lo que dice la búsqueda: nada que buscar, un texto muy largo, o lo que encontró. */
export type Busqueda =
  | { readonly estado: "vacia" }
  | { readonly estado: "larga"; readonly texto: string; readonly tope: number }
  | { readonly estado: "hecha"; readonly texto: string; readonly hilos: readonly HiloEnLista[]; readonly hayMas: boolean; readonly firmas: Firmas };

export function paginaDeBuscar(c: Contexto, busqueda: Busqueda): Html {
  const valor = busqueda.estado === "vacia" ? "" : busqueda.texto;
  let resultado: Html;
  if (busqueda.estado === "vacia") resultado = html`<p class="nota">${d(c, "comunidad.buscar.vacio")}</p>`;
  else if (busqueda.estado === "larga") resultado = html`<p class="aviso">${d(c, "comunidad.buscar.largo", { n: busqueda.tope })}</p>`;
  else if (busqueda.hilos.length === 0) resultado = html`<p class="nota">${d(c, "comunidad.buscar.sin-resultados")}</p>`;
  else {
    const hayMas = busqueda.hayMas ? html`<p class="nota">${d(c, "comunidad.buscar.hay-mas")}</p>` : NADA;
    resultado = html`<div class="lista">${busqueda.hilos.map((h) => tarjeta(c, busqueda.firmas, h, true))}</div>${hayMas}`;
  }
  return marco(c, {
    titulo: d(c, "comunidad.buscar.titulo-de-la-pagina"),
    descripcion: null,
    // Cada búsqueda es otra dirección: Google no guarda resultados.
    canonico: null,
    seccion: "buscar",
    contenido: html`<div class="encabezado"><h1>${d(c, "comunidad.buscar.titulo")}</h1></div>
${formularioDeBuscar(c, "buscar-texto", valor, true)}
<p class="nota">${d(c, "comunidad.buscar.nota")}</p>
${resultado}`,
    alLado: busqueda.estado === "hecha" ? losEspacios(c, busqueda.firmas.espacios, null) : null,
  });
}

function paginaDeUnAviso(c: Contexto, titulo: ClaveDeTexto, encabezado: ClaveDeTexto, texto: ClaveDeTexto): Html {
  return marco(c, {
    titulo: d(c, titulo),
    descripcion: null,
    canonico: null,
    seccion: null,
    contenido: html`<div class="encabezado"><h1>${d(c, encabezado)}</h1><p class="bajada">${d(c, texto)}</p></div>
<a class="boton boton-secundario boton-ancho" href="${CAMINOS.inicio}">${d(c, "comunidad.volver-al-inicio")}</a>`,
  });
}

export const paginaDeNoExiste = (c: Contexto): Html => paginaDeUnAviso(c, "comunidad.no-existe.titulo-de-la-pagina", "comunidad.no-existe.titulo", "comunidad.no-existe.texto");
/** Lo que salió de circulación sin nada de los demás que mostrar: dice quién la sacó, según quién la escribió. */
export const paginaFuera = (c: Contexto, autor: Autor): Html => paginaDeUnAviso(c, "comunidad.hilo.fuera.titulo-de-la-pagina", "comunidad.hilo.fuera.titulo", salidaDe(autor).fuera);
export const paginaDeError = (c: Contexto): Html => paginaDeUnAviso(c, "comunidad.error.titulo-de-la-pagina", "comunidad.error.titulo", "comunidad.error.texto");

/**
 * Cerrada, la comunidad no se puede leer: en vez de la línea «Por ahora la
 * comunidad solo se lee» y «Preguntar» arriba, adónde ir mientras tanto, como su
 * único botón ámbar.
 */
export function paginaCerrada(c: Contexto): Html {
  return marco(c, {
    titulo: d(c, "comunidad.cerrada.titulo-de-la-pagina"),
    descripcion: null,
    canonico: null,
    seccion: null,
    preguntaArriba: false,
    contenido: html`<div class="encabezado"><h1>${d(c, "comunidad.cerrada.titulo")}</h1><p class="bajada">${d(c, "comunidad.cerrada.texto")}</p></div>
<a class="boton boton-principal boton-ancho" href="${c.sitio}${DEL_SITIO.guias}">${d(c, "comunidad.solo-leer.enlace")}</a>`,
  });
}
