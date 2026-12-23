// El despliegue del repartidor (el Worker de Cloudflare de app.coddvisor.com y,
// cuando se abra, de comunidad.coddvisor.com): arma lo que Cloudflare recibe y lo
// publica con Wrangler. Lo corre solo el flujo «Desplegar el repartidor» de
// GitHub Actions, desde main y con la aprobación de un administrador
// (donde-corre-el-sistema.md, decisión 8). La guía está en LEEME.md, en esta
// misma carpeta.
//
// Tres partes:
//   - armarElDespliegue: copia las páginas de la oficina, con solo lo que ellas
//     usan de diseno/ y marca/, arma los avisos fijos de la comunidad (si hay
//     comunidad), escribe _headers y la configuración de Wrangler (wrangler.json)
//     con los frenos y las variables del Worker. Ya no escribe _redirects: la
//     raíz corre el Worker, y Cloudflare no aplica _redirects a lo que él responde
//     (developers.cloudflare.com/workers/static-assets/redirects/).
//   - desplegar: publica con Wrangler. Con «nuevo», antes genera el secreto que
//     comparten el Worker y la función del servicio y lo guarda en los dos lados,
//     sin escribirlo nunca en el registro ni en el repositorio.
//   - comprobarLoPublicado: después de publicar, pide el panel como cualquiera
//     desde afuera, sin secretos, y falla si no responde como el panel. Con la
//     comunidad, hace las comprobaciones del paso 8.6 de la guía
//     (comprobarLaComunidad) y dice un veredicto, sin fallar.

import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  API_RETIRADA, ARCHIVOS_DE_LA_COMUNIDAD, AVISOS_DE_LA_COMUNIDAD, ENCABEZADOS, ERRORES, esCookieAjena, esDeSupabase, esNombreDeDireccion, ESTADO_HACIA_LA_PORTADA, FRENOS, FRENOS_DE_TALENTO, HACIA_LA_ENTRADA, LIMITES_DEL_REPARTIDOR, OFICINA_FUERA_DE_SU_DIRECCION, PORTADA_DEL_PANEL,
  PREFIJO_DE_LA_API, PRIMER_ESTADO_DE_FALLA, SALIO_DE_LO_GUARDADO, SEGURIDAD_DE_LA_COMUNIDAD, SEGURIDAD_DE_LAS_PAGINAS, SOLO_CON_CIFRADO, TIPOS_DE_LA_COMUNIDAD, VARIABLES as DEL_WORKER,
} from '../../aplicaciones/repartidor/publico.ts';
// Los avisos de la comunidad se arman con las páginas de «algo falló» y «no
// existe» del servicio, para que lleven su mismo marco; y los orígenes del panel,
// de la comunidad y del sitio son las mismas variables que lee el servicio, los
// dos últimos leídos como él los lee (normalizarOrigen).
import { CAMINOS, paginaDeError, paginaDeNoExiste } from '../../aplicaciones/servicio/comunidad/paginas.ts';
import { IDIOMA, TEXTOS, type Textos } from '../../aplicaciones/servicio/comunidad/textos.ts';
import { normalizarOrigen, VARIABLES as DEL_SERVICIO, VARIABLES_DE_LA_COMUNIDAD } from '../../aplicaciones/servicio/configuracion.ts';
// La dirección de la función y la forma del proyecto y de la región salen del
// mismo lugar que usa «Desplegar el servicio» para comprobarla.
import { DEL_ENTORNO, direccionDeLaFuncion, direccionDelProyecto, FORMA_DE_LA_REGION, FORMA_DEL_PROYECTO, SUPABASE } from '../desplegar/supabase.ts';

export const SISTEMA = fileURLToPath(new URL('../../', import.meta.url));

/** Los nombres de las variables del flujo. Ninguna lleva un valor aquí. */
export const VARIABLES = {
  /** El identificador del proyecto coddvisor-sistema (no es secreto). */
  proyectoDeSupabase: DEL_ENTORNO.proyecto,
  /** La región de la base, la misma que pide y comprueba «Desplegar el servicio» (no es secreto). */
  regionDeSupabase: DEL_ENTORNO.region,
  /** El token de Supabase, solo para guardar el secreto nuevo («supabase secrets set»). */
  tokenDeSupabase: 'SUPABASE_ACCESS_TOKEN',
  /** El token de Cloudflare, limitado a Workers Scripts: Edit. Lo lee Wrangler con este nombre. */
  tokenDeCloudflare: 'CLOUDFLARE_API_TOKEN',
  /** La cuenta de Cloudflare (no es secreto). Lo lee Wrangler con este nombre. */
  cuentaDeCloudflare: 'CLOUDFLARE_ACCOUNT_ID',
  /**
   * El origen del panel (https://app.coddvisor.com, no es secreto): el mismo que
   * lee el servicio. De aquí sale el nombre de la dirección del panel que recibe
   * el Worker (CODDVISOR_PANEL_DIRECCION).
   */
  origenDelPanel: DEL_SERVICIO.origenDelPanel,
  /**
   * El origen de la comunidad (https://comunidad.coddvisor.com, no es secreto):
   * el mismo que lee el servicio. De aquí sale el nombre de la dirección de la
   * comunidad que recibe el Worker (CODDVISOR_COMUNIDAD_DIRECCION), como el del
   * panel sale de su origen. Opcional: sin él, el Worker atiende solo el panel.
   */
  origenDeLaComunidad: VARIABLES_DE_LA_COMUNIDAD.origen,
  /**
   * El origen del sitio (https://www.coddvisor.com, no es secreto): el mismo que
   * lee el servicio. Con la comunidad, el pie de sus avisos lleva ahí (el libro de
   * reclamaciones, la privacidad y las guías). Sin ella, ni se lee.
   */
  origenDelSitio: VARIABLES_DE_LA_COMUNIDAD.sitio,
  /**
   * El interruptor de la web nueva (arquitectura/funciones/2026-12-12-la-web-se-publica-sola):
   * la dirección de la función «gestion» y su región, las dos juntas o ninguna
   * (revisarGestion). No son secretos. Se llaman igual que las variables que
   * recibe el Worker.
   */
  direccionDeGestion: DEL_WORKER.gestion,
  regionDeGestion: DEL_WORKER.regionDeGestion,
} as const;

/** El nombre de la función del servidor del sistema nuevo en Supabase (aplicaciones/servidor/supabase/config.toml). */
export const FUNCION_DE_GESTION = 'gestion';

/**
 * El archivo de Coddvisor/web que dice la dirección de la base del sitio
 * (SUPABASE_URL): de ahí sale el proyecto del sitio, al que la web nueva nunca
 * llama (RNF-SEG-06). Lo lee construir.ts de la copia del sitio
 * (herramientas/sitio.mjs), solo con la web encendida. Un acuerdo con el sitio
 * prueba que sigue ahí (pruebas/proyecto-del-sitio.test.ts).
 */
export const ARCHIVO_DEL_PROYECTO_DEL_SITIO = 'servidor/supabase.js';

/** El catálogo de textos del que salen los avisos de la comunidad, y su idioma. */
export const CATALOGO = { archivo: `diseno/textos/${IDIOMA}.json`, prefijo: 'repartidor.' } as const;

export const DESPLIEGUE = {
  /** El nombre del Worker (decisión 1). */
  nombre: 'coddvisor-app',
  /**
   * La fecha de compatibilidad del entorno de Workers. Cambiarla cambia cómo se
   * comporta el entorno: va en su propio cambio, con las pruebas del repartidor.
   */
  fechaDeCompatibilidad: '2026-11-01',
  /** Cuánto se espera a Wrangler o a la CLI de Supabase, en milisegundos. */
  esperaPorUnProgramaMs: 300_000,
  /**
   * Cada cuánto el reloj del Worker despierta la copia de las guías, solo con la
   * comunidad. Cada cuánto copia de verdad lo dice la base (su ajuste
   * copia_de_guias_cada_minutos, 60): el reloj va más seguido para que un ajuste
   * más corto sirva sin desplegar, y si una vuelta falla antes de que la base la
   * dé por tomada (la función no respondió), la siguiente llega pronto. Una copia
   * que se cortó después de tomarse espera la hora del ajuste.
   */
  relojDeLaCopia: '*/15 * * * *',
  /**
   * El registro del Worker en Workers Logs (LEEME.md, «El registro del Worker»):
   * guarda lo que el Worker anota (anotar, en repartidor.ts: lo que falta en su
   * configuración, la función que no respondió, cada vuelta del reloj que
   * falló) para mirarlo después, no solo en vivo. Viene con el plan gratuito
   * (developers.cloudflare.com/workers/observability/logs/workers-logs/, leída
   * el 29-nov-2026).
   *
   * Sin la línea de cada pedido (invocation_logs: false): esa la escribe
   * Cloudflare sola, una por pedido, con la dirección pedida (y con ella lo que
   * alguien busca en la comunidad) y lo que Cloudflare sabe del pedido, y la
   * guarda donde elija. Lo que anota el Worker no lleva la IP, las cookies, la
   * consulta ni ningún secreto (una prueba lo exige). Lo que no se sabe es si
   * Cloudflare le agrega a cada línea la dirección del pedido en que pasó: su
   * documentación no lo dice (LEEME.md, «Lo que no está confirmado»). Se guarda
   * cada línea (head_sampling_rate 1): el Worker anota solo cuando algo falla.
   *
   * Sin trazas (traces): anotarían cada pedido del Worker a la función, con su
   * consulta. Mientras estén en prueba, «enabled» no las enciende, pero cuando
   * dejen de estarlo podría: por eso se apagan por su nombre.
   */
  registro: { enabled: true, head_sampling_rate: 1, logs: { enabled: true, invocation_logs: false }, traces: { enabled: false } },
  /** Lo que dice cada versión y cada reparto de visitas en la lista de Cloudflare (Deployments). */
  mensaje: 'Desplegar el repartidor',
} as const;

/** Lo que entra en las páginas: qué carpeta del repositorio va a qué camino. */
export const CARPETAS: ReadonlyArray<{ readonly desde: string; readonly hacia: string; readonly recursiva: boolean }> = [
  { desde: 'aplicaciones/oficina', hacia: '', recursiva: true },
  { desde: 'diseno', hacia: 'diseno', recursiva: true },
  { desde: '../marca', hacia: 'marca', recursiva: false },
  { desde: '../marca/logo', hacia: 'marca/logo', recursiva: false },
];

/** Los tipos de archivo que se publican, los mismos que sirve el modo de prueba local. */
export const EXTENSIONES: ReadonlySet<string> = new Set(['.html', '.css', '.js', '.json', '.svg', '.png', '.woff2']);

/** Carpetas que nunca se publican. */
const NUNCA = new Set(['pruebas', 'node_modules']);

/** De marca/ solo va lo que usan las páginas: los colores y los logos en SVG. */
const DE_LA_MARCA = (relativa: string): boolean => relativa === 'colores.css' || relativa.endsWith('.svg');

export function revisarProyecto(proyecto: string): string {
  if (!FORMA_DEL_PROYECTO.test(proyecto)) throw new Error(`Falta la variable ${VARIABLES.proyectoDeSupabase}, o no tiene la forma de un proyecto de Supabase (20 letras y números).`);
  return proyecto;
}

/** La región de la base (D30, São Paulo): la lee de SUPABASE_REGION, como «Desplegar el servicio». */
export function revisarRegion(region: string): string {
  if (!FORMA_DE_LA_REGION.test(region)) throw new Error(`Falta la variable ${VARIABLES.regionDeSupabase}, o no tiene la forma de una región (como la de la base, xx-nombre-1).`);
  return region;
}

async function copiarCarpeta(desde: string, hacia: string, recursiva: boolean, filtro: (relativa: string) => boolean, base = desde): Promise<string[]> {
  const copiados: string[] = [];
  for (const entrada of await readdir(desde, { withFileTypes: true })) {
    const origen = path.join(desde, entrada.name);
    if (entrada.isDirectory()) {
      if (recursiva && !NUNCA.has(entrada.name) && !entrada.name.startsWith('.')) {
        copiados.push(...await copiarCarpeta(origen, path.join(hacia, entrada.name), true, filtro, base));
      }
    } else if (entrada.isFile() && EXTENSIONES.has(path.extname(entrada.name)) && filtro(path.relative(base, origen))) {
      await mkdir(hacia, { recursive: true });
      await copyFile(origen, path.join(hacia, entrada.name));
      copiados.push(path.join(hacia, entrada.name));
    }
  }
  return copiados;
}

/** Las carpetas de lo armado que sirven los archivos fijos de la comunidad: sus estilos, los colores y los logos. */
const DE_LA_COMUNIDAD = new Set(ARCHIVOS_DE_LA_COMUNIDAD.map((prefijo) => prefijo.replace(/^\/|\/$/g, '')));

/** Un origen https, solo con el nombre de una dirección: sin puerto, ruta ni barra final. null si no lo es. */
function origenSeguro(texto: string): URL | null {
  try {
    const url = new URL(texto);
    return url.protocol === 'https:' && url.origin === texto && url.port === '' && esNombreDeDireccion(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

/**
 * El nombre de la dirección del panel, desde su origen (CODDVISOR_ORIGEN, el
 * mismo que lee el servicio): el Worker atiende el panel solo ahí.
 */
export function revisarPanel(origen: string): string {
  const url = origenSeguro(origen.trim());
  if (url === null) throw new Error(`Falta la variable ${VARIABLES.origenDelPanel}, o no es solo un origen https (https://app.ejemplo.test), sin ruta ni barra final.`);
  return url.hostname;
}

/**
 * El origen del sitio (CODDVISOR_SITIO_ORIGEN), leído como lo lee el servicio
 * (normalizarOrigen): https, sin ruta, sin barra ni punto al final, y escrito
 * como lo escribe el navegador. Solo se lee con la comunidad, que lo necesita
 * para el pie de sus avisos: sin ella, una variable de la comunidad mal puesta
 * no detiene los cambios del panel.
 */
export function revisarSitio(origen: string | null): string {
  if (origen === null || origen.trim() === '') throw new Error(`Con ${VARIABLES.origenDeLaComunidad}, falta ${VARIABLES.origenDelSitio}: el pie de los avisos de la comunidad lleva al sitio.`);
  const normal = normalizarOrigen(origen);
  if (normal === null) throw new Error(`${VARIABLES.origenDelSitio} debe ser solo un origen https, sin ruta, sin barra ni punto al final (https://www.ejemplo.test).`);
  return normal;
}

/** La dirección de la función «gestion» de un proyecto. */
const direccionDeGestion = (proyecto: string): string => `${direccionDelProyecto(proyecto)}${SUPABASE.caminoDeLasFunciones}/${FUNCION_DE_GESTION}`;

/** El proyecto de una dirección que es exactamente la de la función «gestion» de un proyecto de Supabase, o null. */
function proyectoDeGestion(direccion: string): string | null {
  let url: URL;
  try {
    url = new URL(direccion);
  } catch {
    return null;
  }
  const sufijo = `.${SUPABASE.dominio}`;
  const proyecto = url.hostname.endsWith(sufijo) ? url.hostname.slice(0, -sufijo.length) : '';
  return FORMA_DEL_PROYECTO.test(proyecto) && direccion === direccionDeGestion(proyecto) ? proyecto : null;
}

const escaparParaUnaExpresion = (texto: string): string => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SUPABASE_URL_DEL_SITIO = new RegExp(`\\bSUPABASE_URL\\s*=\\s*(['"])https://([a-z0-9]+)\\.${escaparParaUnaExpresion(SUPABASE.dominio)}/?\\1`, 'g');

/**
 * El proyecto de la base del sitio, de lo que dice su servidor/supabase.js
 * (ARCHIVO_DEL_PROYECTO_DEL_SITIO). Si no lo encuentra, o encuentra dos, lo dice
 * en vez de adivinar.
 */
export function proyectoDelSitio(texto: string): string {
  const encontrados = [...texto.matchAll(SUPABASE_URL_DEL_SITIO)].map((m) => m[2] ?? '');
  const [proyecto] = encontrados;
  if (encontrados.length !== 1 || proyecto === undefined || !FORMA_DEL_PROYECTO.test(proyecto)) {
    throw new Error(`No se encontró una sola dirección de la base del sitio en ${ARCHIVO_DEL_PROYECTO_DEL_SITIO} de Coddvisor/web (SUPABASE_URL = 'https://<proyecto>.${SUPABASE.dominio}'). Sin ella no se sabe si ${VARIABLES.direccionDeGestion} es del sitio, y la web nueva no se enciende.`);
  }
  return proyecto;
}

/** Las dos variables del interruptor, como llegan de base-real: vacías o sin poner, apagada. */
export interface VariablesDeGestion {
  readonly direccion: string | null;
  readonly region: string | null;
}

/** Con qué se comparan: el proyecto y la región de la base (base-real), y el proyecto del sitio, que se lee solo si hace falta. */
export interface LoQueNoEsDeGestion {
  readonly proyecto: string;
  readonly region: string;
  readonly proyectoDelSitio: () => string;
}

/**
 * El interruptor de la web nueva: null si está apagada (ninguna de las dos
 * variables). Con una sola, se detiene y dice cuál falta. Se niega si la
 * dirección no es la de la función «gestion» de un proyecto de Supabase, si ese
 * proyecto es el de la base vieja (SUPABASE_PROYECTO_REF) o el del sitio
 * (proyectoDelSitio), o si la región no es la de la base (SUPABASE_REGION, D30).
 * Todo sale de la configuración: ningún proyecto ni región está escrito aquí.
 * Los mensajes nombran las variables, nunca sus valores.
 */
export function revisarGestion({ direccion, region }: VariablesDeGestion, base: LoQueNoEsDeGestion): { readonly direccion: string; readonly region: string } | null {
  const escrita = (direccion ?? '').trim();
  const suRegion = (region ?? '').trim();
  if (escrita === '' && suRegion === '') return null;
  const juntas = `la web nueva se enciende con las dos juntas, ${VARIABLES.direccionDeGestion} y ${VARIABLES.regionDeGestion} (LEEME.md, «La web nueva»)`;
  if (escrita === '') throw new Error(`Falta ${VARIABLES.direccionDeGestion}: ${juntas}. Para dejarla apagada, quite también ${VARIABLES.regionDeGestion}.`);
  if (suRegion === '') throw new Error(`Falta ${VARIABLES.regionDeGestion}: ${juntas}. Para dejarla apagada, quite también ${VARIABLES.direccionDeGestion}.`);
  const proyecto = proyectoDeGestion(escrita);
  if (proyecto === null) {
    throw new Error(`${VARIABLES.direccionDeGestion} no es la dirección de la función «${FUNCION_DE_GESTION}» de un proyecto de Supabase (https://<proyecto>.${SUPABASE.dominio}${SUPABASE.caminoDeLasFunciones}/${FUNCION_DE_GESTION}), sin barra al final ni nada más.`);
  }
  if (proyecto === revisarProyecto(base.proyecto)) {
    throw new Error(`${VARIABLES.direccionDeGestion} es del mismo proyecto que ${VARIABLES.proyectoDeSupabase}, el de la base vieja: la web nueva va con la base del sistema nuevo, en su propio proyecto.`);
  }
  if (proyecto === base.proyectoDelSitio()) {
    throw new Error(`${VARIABLES.direccionDeGestion} es del proyecto de la base del sitio (${ARCHIVO_DEL_PROYECTO_DEL_SITIO} de Coddvisor/web): la base del sistema no es la del sitio.`);
  }
  if (suRegion !== revisarRegion(base.region)) {
    throw new Error(`${VARIABLES.regionDeGestion} no es la región de la base (${VARIABLES.regionDeSupabase}): la función corre junto a la base.`);
  }
  return { direccion: escrita, region: suRegion };
}

/** Lo que el armado recibe del interruptor de la web nueva. Sin nada, apagada. */
export interface ElInterruptor {
  /** Las dos variables de base-real (VARIABLES.direccionDeGestion y VARIABLES.regionDeGestion). */
  readonly gestion?: VariablesDeGestion;
  /** Cómo se lee el proyecto de la base del sitio: solo se llama con la web encendida. */
  readonly proyectoDelSitio?: () => string;
}

const sinElSitio = (): string => {
  throw new Error(`Para encender la web nueva hace falta la copia del sitio, de donde se lee su proyecto (${ARCHIVO_DEL_PROYECTO_DEL_SITIO}).`);
};

/** Lo que el armado sabe de la comunidad cuando se abre: su dirección, su origen y el del sitio, siempre juntos. */
export interface LaComunidad {
  /** El nombre de su dirección (comunidad.coddvisor.com): el Worker la atiende solo ahí. */
  readonly nombre: string;
  /** Su origen, escrito como lo guarda el servicio: la dirección única de cada página. */
  readonly origen: string;
  /** El origen del sitio, adonde lleva el pie de sus avisos. */
  readonly sitio: string;
}

/**
 * La comunidad, desde su origen (CODDVISOR_COMUNIDAD_ORIGEN, el mismo que lee el
 * servicio), o null si no viene. Se lee como lo lee el servicio
 * (normalizarOrigen), y además tiene que ser una dirección que el Worker pueda
 * atender: un nombre con punto, sin puerto. No puede ser la del panel ni la del
 * sitio: si dijera la del panel (copiada del paso de al lado de la guía), el
 * panel entero dejaría de andar.
 */
export function revisarComunidad(origen: string | null, otras: { readonly panel: string; readonly sitio: string | null }): LaComunidad | null {
  if (origen === null || origen.trim() === '') return null;
  const normal = normalizarOrigen(origen);
  if (normal === null) throw new Error(`${VARIABLES.origenDeLaComunidad} debe ser solo un origen https, sin ruta, sin barra ni punto al final (https://comunidad.ejemplo.test).`);
  const url = new URL(normal);
  if (url.port !== '' || !esNombreDeDireccion(url.hostname)) {
    throw new Error(`${VARIABLES.origenDeLaComunidad} tiene que ser el nombre de una dirección con punto y sin puerto (https://comunidad.ejemplo.test): es la que atiende el Worker.`);
  }
  if (url.hostname === otras.panel) throw new Error(`${VARIABLES.origenDeLaComunidad} es la misma dirección del panel (${VARIABLES.origenDelPanel}): la comunidad va en la suya.`);
  const sitio = revisarSitio(otras.sitio);
  if (url.hostname === new URL(sitio).hostname) throw new Error(`${VARIABLES.origenDeLaComunidad} es la misma dirección del sitio (${VARIABLES.origenDelSitio}): la comunidad va en la suya.`);
  return { nombre: url.hostname, origen: normal, sitio };
}

/**
 * Los avisos fijos de la comunidad (AVISOS_DE_LA_COMUNIDAD), armados con la
 * página de «algo falló» del servicio (paginaDeError): así llevan su mismo marco
 * (la cabecera, el pie del sitio con el libro de reclamaciones, la barra), sus
 * estilos y el pedido a Google de que no la guarde. El de «interno» es esa
 * misma página. El de «demasiados» cambia sus tres textos por los del repartidor
 * en el catálogo: así dice qué pasó y qué hacer (EX-04). El de «noExiste» es la
 * página «no existe» del servicio (paginaDeNoExiste), la misma que el servicio
 * responde con su 405 a un método que la comunidad no atiende: el Worker la
 * responde igual, sin llamarlo.
 */
export function avisosDeLaComunidad({ catalogo, origen, sitio }: { catalogo: Readonly<Record<string, string>>; origen: string; sitio: string }): ReadonlyArray<{ readonly camino: string; readonly html: string }> {
  const texto = (clave: string): string => {
    const valor = catalogo[clave];
    if (valor === undefined) throw new Error(`Falta el texto ${clave} en ${CATALOGO.archivo}.`);
    return valor;
  };
  // Las páginas de «algo falló» y «no existe» no muestran fechas: no llevan la zona del país.
  const contexto = (textos: Textos) => ({ textos, idioma: IDIOMA, ahoraMs: 0, zona: null, origen, sitio });
  const demasiados: Textos = {
    ...TEXTOS,
    'comunidad.error.titulo-de-la-pagina': texto(`${CATALOGO.prefijo}demasiados.titulo-de-la-pagina`),
    'comunidad.error.titulo': texto(`${CATALOGO.prefijo}demasiados.titulo`),
    'comunidad.error.texto': texto(`${CATALOGO.prefijo}demasiados.texto`),
  };
  return [
    { camino: AVISOS_DE_LA_COMUNIDAD.demasiados, html: paginaDeError(contexto(demasiados)).seguro },
    { camino: AVISOS_DE_LA_COMUNIDAD.interno, html: paginaDeError(contexto(TEXTOS)).seguro },
    { camino: AVISOS_DE_LA_COMUNIDAD.noExiste, html: paginaDeNoExiste(contexto(TEXTOS)).seguro },
  ];
}

/** Las direcciones del despliegue, como llegan del entorno «base-real»: los tres son orígenes que lee también el servicio. */
export interface DireccionesDelDespliegue {
  /** El origen del panel (CODDVISOR_ORIGEN). */
  readonly panel: string;
  /** El origen de la comunidad, solo cuando se abre (CODDVISOR_COMUNIDAD_ORIGEN). */
  readonly comunidad?: string | null;
  /** El origen del sitio (CODDVISOR_SITIO_ORIGEN). Solo se lee con la comunidad. */
  readonly sitio?: string | null;
}

/**
 * Revisa las direcciones juntas: el nombre del panel (sale de su origen) y, si
 * viene el origen de la comunidad, la comunidad entera (revisarComunidad), con
 * el origen del sitio que pide el pie de sus avisos.
 */
export function revisarDirecciones({ panel, comunidad = null, sitio = null }: DireccionesDelDespliegue): { readonly panel: string; readonly comunidad: LaComunidad | null } {
  const nombreDelPanel = revisarPanel(panel);
  return { panel: nombreDelPanel, comunidad: revisarComunidad(comunidad, { panel: nombreDelPanel, sitio }) };
}

/**
 * El archivo _headers: los encabezados de seguridad en toda página
 * (developers.cloudflare.com/workers/static-assets/headers/). Si hay comunidad,
 * las carpetas de la oficina, pedidas por su dirección, salen aisladas
 * (OFICINA_FUERA_DE_SU_DIRECCION): los archivos fijos no saben de direcciones.
 */
export function textoDeLosEncabezados(comunidad: string | null = null, carpetas: readonly string[] = []): string {
  const bloque = (camino: string, encabezados: Readonly<Record<string, string>>): string =>
    `${camino}\n${Object.entries(encabezados).map(([nombre, valor]) => `  ${nombre}: ${valor}`).join('\n')}\n`;
  const partes = [bloque('/*', { ...SEGURIDAD_DE_LAS_PAGINAS, ...SOLO_CON_CIFRADO })];
  if (comunidad !== null) {
    for (const carpeta of carpetas.filter((c) => !DE_LA_COMUNIDAD.has(c))) partes.push(bloque(`https://${comunidad}/${carpeta}/*`, OFICINA_FUERA_DE_SU_DIRECCION));
  }
  return `# Lo arma herramientas/repartidor/despliegue.ts desde SEGURIDAD_DE_LAS_PAGINAS y SOLO_CON_CIFRADO. No se edita a mano.\n${partes.join('')}`;
}

/**
 * La configuración de Wrangler, con caminos absolutos para que no dependa de
 * dónde se corre. El Worker corre primero en todo menos en las carpetas de
 * archivos fijos: así la portada de la comunidad llega a la función, y las
 * páginas, los estilos y los logos siguen saliendo gratis, sin correrlo. Las
 * reglas de Cloudflare miran solo el camino, nunca la dirección: lo que es de
 * cada dirección lo decide el Worker.
 */
export function configuracionDeWrangler({ sistema, paginas, proyecto, region, carpetasFijas = [], gestion: variables = { direccion: null, region: null }, proyectoDelSitio: delSitio = sinElSitio, ...direcciones }: { sistema: string; paginas: string; proyecto: string; region: string; carpetasFijas?: readonly string[] } & DireccionesDelDespliegue & ElInterruptor): Record<string, unknown> {
  const { panel, comunidad } = revisarDirecciones(direcciones);
  const gestion = revisarGestion(variables, { proyecto, region, proyectoDelSitio: delSitio });
  return {
    name: DESPLIEGUE.nombre,
    main: path.join(sistema, 'aplicaciones/repartidor/publico.ts'),
    compatibility_date: DESPLIEGUE.fechaDeCompatibilidad,
    // Solo app.coddvisor.com y comunidad.coddvisor.com, que la fundadora agrega en el
    // panel (LEEME.md). Ni la dirección *.workers.dev ni las de vista previa:
    // tendrían otro origen, y el Worker les respondería que no existen.
    workers_dev: false,
    preview_urls: false,
    assets: {
      directory: paginas,
      binding: DEL_WORKER.paginas,
      // Las carpetas de archivos fijos no corren el Worker: son gratis y no cuentan para el tope diario.
      // Con la web nueva encendida, las que llevan a la entrada (la de espera) sí
      // lo corren: si no, Cloudflare las serviría sin preguntarle.
      run_worker_first: ['/*', ...[...carpetasFijas].filter((c) => gestion === null || !HACIA_LA_ENTRADA.includes(`/${c}`)).sort().map((c) => `!/${c}/*`)],
      html_handling: 'auto-trailing-slash',
      not_found_handling: 'none',
    },
    // El reloj de la copia de las guías, solo con la comunidad (pedirLaCopia). Sin
    // ella, la lista vacía: Cloudflare borra un reloj ya desplegado solo si se le
    // dice crons: []; sin la llave, lo deja (developers.cloudflare.com/workers/configuration/cron-triggers/).
    triggers: { crons: comunidad === null ? [] : [DESPLIEGUE.relojDeLaCopia] },
    // Lo que el Worker anota queda guardado para mirarlo después (DESPLIEGUE.registro).
    observability: DESPLIEGUE.registro,
    // El número de cada versión, para que diga cuál respondió a la publicación en
    // dos pasos (publicarEnDosPasos), solo cuando se lo piden con el encabezado.
    version_metadata: { binding: DEL_WORKER.version },
    ratelimits: Object.values(FRENOS).map((f) => ({
      name: f.binding,
      namespace_id: f.espacio,
      simple: { limit: f.pedidos, period: f.periodoS },
    })),
    vars: {
      [DEL_WORKER.funcion]: direccionDeLaFuncion(revisarProyecto(proyecto)),
      [DEL_WORKER.region]: revisarRegion(region),
      [DEL_WORKER.panel]: panel,
      ...(comunidad === null ? {} : { [DEL_WORKER.comunidad]: comunidad.nombre }),
      // La web nueva, solo con el interruptor encendido: sin estas dos, el panel es el de hoy.
      ...(gestion === null ? {} : { [DEL_WORKER.gestion]: gestion.direccion, [DEL_WORKER.regionDeGestion]: gestion.region }),
    },
  };
}

/**
 * Arma en `salida` las páginas (salida/paginas) y la configuración
 * (salida/wrangler.json). Con la comunidad, también sus avisos fijos, entre sus
 * archivos (AVISOS_DE_LA_COMUNIDAD): ninguno pisa un archivo del repositorio.
 */
export async function armarElDespliegue({ sistema = SISTEMA, salida, proyecto, region, ...entrada }: { sistema?: string; salida: string; proyecto: string; region: string } & DireccionesDelDespliegue & ElInterruptor): Promise<{ configuracion: string; paginas: string; archivos: string[] }> {
  const { comunidad } = revisarDirecciones(entrada);
  // El interruptor se revisa antes de tocar nada: con una sola variable, no se arma.
  revisarGestion(entrada.gestion ?? { direccion: null, region: null }, { proyecto, region, proyectoDelSitio: entrada.proyectoDelSitio ?? sinElSitio });
  const paginas = path.join(salida, 'paginas');
  await rm(paginas, { recursive: true, force: true });
  const archivos: string[] = [];
  for (const c of CARPETAS) {
    const filtro = c.desde.startsWith('../marca') ? DE_LA_MARCA : (): boolean => true;
    archivos.push(...await copiarCarpeta(path.join(sistema, c.desde), path.join(paginas, c.hacia), c.recursiva, filtro));
  }
  if (comunidad !== null) {
    const catalogo = JSON.parse(await readFile(path.join(sistema, CATALOGO.archivo), 'utf8')) as Record<string, string>;
    for (const aviso of avisosDeLaComunidad({ catalogo, origen: comunidad.origen, sitio: comunidad.sitio })) {
      const archivo = path.join(paginas, `${aviso.camino}.html`);
      if (existsSync(archivo)) throw new Error(`${path.relative(paginas, archivo)} ya está entre las páginas: el aviso de la comunidad no lo pisa.`);
      await mkdir(path.dirname(archivo), { recursive: true });
      await writeFile(archivo, aviso.html);
      archivos.push(archivo);
    }
  }
  // Las carpetas de primer nivel de lo armado: las que sirven los archivos fijos sin el Worker.
  const carpetasFijas = (await readdir(paginas, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
  await writeFile(path.join(paginas, '_headers'), textoDeLosEncabezados(comunidad?.nombre ?? null, carpetasFijas));
  const configuracion = path.join(salida, 'wrangler.json');
  await writeFile(configuracion, `${JSON.stringify(configuracionDeWrangler({ sistema, paginas, proyecto, region, carpetasFijas, ...entrada }), null, 2)}\n`);
  return { configuracion, paginas, archivos: archivos.map((a) => path.relative(paginas, a).split(path.sep).join('/')) };
}

// ---------- Talento ----------

/**
 * Los nombres de las variables y los secretos del entorno de GitHub «talento»
 * (arquitectura/talento/rondas/r9-entorno-de-prueba/plan.md, A2). Ninguna lleva un
 * valor aquí: el origen, el proyecto y la región no son secretos, pero tampoco se
 * escriben en el código, porque cambian con el entorno.
 */
export const VARIABLES_DE_TALENTO = {
  /** El origen de Talento (https://talento.coddvisor.com): de aquí sale la dirección que atiende el Worker. */
  origen: 'TALENTO_ORIGEN',
  /** El proyecto de Supabase de Talento (20 letras y números): de aquí sale la dirección de su función. */
  proyecto: 'TALENTO_SUPABASE_PROYECTO',
  /** La región de la base de Talento, la misma que pide el Worker (x-region). */
  region: 'TALENTO_REGION',
  /** El token de Cloudflare. Lo lee Wrangler con este nombre. */
  tokenDeCloudflare: VARIABLES.tokenDeCloudflare,
  /** La cuenta de Cloudflare (no es secreto). Lo lee Wrangler con este nombre. */
  cuentaDeCloudflare: VARIABLES.cuentaDeCloudflare,
} as const;

/** El nombre de la función del servidor de Talento en Supabase (aplicaciones/servidor/supabase/config.toml). */
export const FUNCION_DE_TALENTO = 'talento';

/**
 * Lo que distingue al Worker de Talento del del panel. El nombre es el mismo
 * Worker de la maqueta, el que ya tiene conectado el dominio de Talento
 * (decisión 17 del plan de R9, confirmada por la fundadora el 15-dic-2026): el
 * dominio no se mueve de un Worker a otro.
 */
export const DESPLIEGUE_DE_TALENTO = {
  nombre: 'coddvisor-talento',
  /** Lo que dice cada versión en la lista de Cloudflare (Deployments). */
  mensaje: 'Desplegar Talento',
} as const;

/** Los dominios provisionales de Cloudflare: Talento no tiene dirección provisional, va directo a la suya. */
const DOMINIOS_PROVISIONALES: readonly string[] = ['workers.dev', 'pages.dev'];

/** El nombre de la dirección de Talento, desde su origen (TALENTO_ORIGEN). Nunca una provisional de Cloudflare. */
export function revisarOrigenDeTalento(origen: string): string {
  const url = origenSeguro(origen.trim());
  if (url === null) throw new Error(`Falta la variable ${VARIABLES_DE_TALENTO.origen}, o no es solo un origen https (https://talento.ejemplo.test), sin ruta ni barra final.`);
  // Una IP no es un dominio conectado en Cloudflare: el Worker atendería una dirección que nadie le manda.
  if (/^\d+(\.\d+){3}$/.test(url.hostname) || url.hostname.startsWith('[')) {
    throw new Error(`${VARIABLES_DE_TALENTO.origen} es una dirección numérica (IP): tiene que ser el nombre de la dirección de Talento (https://talento.ejemplo.test).`);
  }
  if (DOMINIOS_PROVISIONALES.some((dominio) => url.hostname === dominio || url.hostname.endsWith(`.${dominio}`))) {
    throw new Error(`${VARIABLES_DE_TALENTO.origen} es una dirección provisional de Cloudflare: Talento se publica directo en su dirección, sin ninguna provisional.`);
  }
  return url.hostname;
}

function revisarProyectoDeTalento(proyecto: string): string {
  if (!FORMA_DEL_PROYECTO.test(proyecto)) throw new Error(`Falta la variable ${VARIABLES_DE_TALENTO.proyecto}, o no tiene la forma de un proyecto de Supabase (20 letras y números).`);
  return proyecto;
}

function revisarRegionDeTalento(region: string): string {
  if (!FORMA_DE_LA_REGION.test(region)) throw new Error(`Falta la variable ${VARIABLES_DE_TALENTO.region}, o no tiene la forma de una región (xx-nombre-1).`);
  return region;
}

/** La dirección de la función «talento» de un proyecto de Supabase. */
const direccionDeTalento = (proyecto: string): string => `${direccionDelProyecto(proyecto)}${SUPABASE.caminoDeLasFunciones}/${FUNCION_DE_TALENTO}`;

/**
 * Si la carpeta de páginas está dentro de prototipos/, por su camino o por el que
 * resuelve un enlace simbólico, y sin distinguir mayúsculas (en macOS y Windows
 * «Prototipos» es la misma carpeta).
 */
function esDeLaMaqueta(paginas: string): boolean {
  const caminos = [path.resolve(paginas)];
  try {
    caminos.push(realpathSync(paginas));
  } catch {
    // Todavía no existe: se revisa solo el camino escrito.
  }
  return caminos.some((camino) => camino.split(path.sep).some((parte) => parte.toLowerCase() === 'prototipos'));
}

/**
 * La configuración de Wrangler del Worker de Talento, con caminos absolutos. A
 * diferencia de la del panel:
 *   - sirve la web de `paginas` (la que construye aplicaciones/talento), que no
 *     copia ni toca;
 *   - corre el Worker primero en toda dirección, para que todo lleve noindex y la
 *     política de seguridad (el Worker las pone); cuando se abra, se puede achicar a
 *     /api y poner los encabezados en el archivo _headers;
 *   - responde la página de entrada a toda dirección que no es un archivo (una web de
 *     una sola página);
 *   - no declara `routes`: el dominio ya está conectado a este Worker en el panel de
 *     Cloudflare, y sin esa clave, y con workers_dev apagado, Wrangler no lo toca
 *     (developers.cloudflare.com/workers/wrangler/configuration/, «Source of truth»);
 *   - no lleva reloj ni el freno de la búsqueda de la comunidad.
 * El secreto que comparte con la función no va aquí: lo guarda el flujo.
 */
export function configuracionDeWranglerDeTalento({ sistema, paginas, proyecto, region, origen }: { sistema: string; paginas: string; proyecto: string; region: string; origen: string }): Record<string, unknown> {
  const direccion = revisarOrigenDeTalento(origen);
  const revisado = revisarProyectoDeTalento(proyecto);
  const suRegion = revisarRegionDeTalento(region);
  // La maqueta tiene el mismo nombre de Worker: si se publicara por aquí, pisaría la web real.
  if (esDeLaMaqueta(paginas)) {
    throw new Error('La web de Talento no se arma desde prototipos/: esa es la maqueta, y se publicaría la maqueta en vez de la web real.');
  }
  return {
    name: DESPLIEGUE_DE_TALENTO.nombre,
    main: path.join(sistema, 'aplicaciones/repartidor/publico.ts'),
    compatibility_date: DESPLIEGUE.fechaDeCompatibilidad,
    workers_dev: false,
    preview_urls: false,
    assets: {
      directory: paginas,
      binding: DEL_WORKER.paginas,
      run_worker_first: true,
      html_handling: 'auto-trailing-slash',
      not_found_handling: 'single-page-application',
    },
    observability: DESPLIEGUE.registro,
    ratelimits: Object.values(FRENOS_DE_TALENTO).map((f) => ({
      name: f.binding,
      namespace_id: f.espacio,
      simple: { limit: f.pedidos, period: f.periodoS },
    })),
    vars: {
      [DEL_WORKER.talento]: direccion,
      [DEL_WORKER.funcionDeTalento]: direccionDeTalento(revisado),
      [DEL_WORKER.regionDeTalento]: suRegion,
    },
  };
}

/**
 * Arma en `salida` la configuración del Worker de Talento (salida/wrangler.json).
 * La web ya está construida en `paginas` (con su index.html): no se copia. Sin ella,
 * no arma nada, y dice cómo construirla.
 */
export async function armarElDespliegueDeTalento({ sistema = SISTEMA, salida, paginas, ...entrada }: { sistema?: string; salida: string; paginas: string; proyecto: string; region: string; origen: string }): Promise<{ configuracion: string }> {
  const configuracion = configuracionDeWranglerDeTalento({ sistema, paginas, ...entrada });
  if (!existsSync(path.join(paginas, 'index.html'))) {
    throw new Error(`No está la web de Talento construida (falta index.html en la carpeta de las páginas). Constrúyala antes: «pnpm --filter @coddvisor/talento construir», en la raíz del repositorio.`);
  }
  await mkdir(salida, { recursive: true });
  const archivo = path.join(salida, 'wrangler.json');
  await writeFile(archivo, `${JSON.stringify(configuracion, null, 2)}\n`);
  return { configuracion: archivo };
}

// ---------- Publicar ----------

export type Modo = 'conservar' | 'nuevo';

export interface Programa {
  /**
   * Corre un programa y devuelve su código de salida y lo que dijo por el error;
   * con «conSalida», también lo que escribió (si no, va al registro de la
   * corrida). Nunca recibe un secreto en los argumentos.
   */
  (programa: string, argumentos: readonly string[], entorno: Readonly<Record<string, string>>, opciones?: { readonly conSalida?: boolean }): { status: number | null; stderr: string; stdout?: string };
}

export interface OpcionesDePublicar {
  readonly modo: Modo;
  readonly configuracion: string;
  readonly wrangler: string;
  readonly proyecto: string;
  readonly entorno: Readonly<Record<string, string | undefined>>;
  readonly correr?: Programa;
  readonly generar?: () => string;
  readonly enmascarar?: (valor: string) => void;
  readonly informar?: (mensaje: string) => void;
}

const BYTES_DEL_SECRETO = 32;

/** 32 bytes al azar, en base64url (43 caracteres). */
export function secretoNuevo(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(BYTES_DEL_SECRETO));
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** GitHub tapa este valor en todo lo que se escriba después en el registro. */
export function enmascararEnGitHub(valor: string): void {
  process.stdout.write(`::add-mask::${valor}\n`);
}

export const correrDeVerdad: Programa = (programa, argumentos, entorno, opciones = {}) => {
  const conSalida = opciones.conSalida === true;
  const r = spawnSync(programa, argumentos, { env: entorno, encoding: 'utf8', stdio: ['ignore', conSalida ? 'pipe' : 'inherit', 'pipe'], timeout: DESPLIEGUE.esperaPorUnProgramaMs });
  if (r.error) return { status: null, stderr: r.error.message };
  return { status: r.status, stderr: r.stderr, ...(conSalida ? { stdout: r.stdout } : {}) };
};

/** El entorno para un programa: sin los tokens que no son suyos. */
function entornoSin(entorno: Readonly<Record<string, string | undefined>>, quitar: readonly string[]): Record<string, string> {
  return Object.fromEntries(Object.entries(entorno).filter((par): par is [string, string] => par[1] !== undefined && !quitar.includes(par[0])));
}

function exigir(entorno: Readonly<Record<string, string | undefined>>, nombre: string, para: string): void {
  if ((entorno[nombre] ?? '') === '') throw new Error(`Falta la variable ${nombre}: ${para}.`);
}

/**
 * Publica el Worker. Con «nuevo», el orden es:
 *   1. el secreto nace en esta máquina y se tapa en el registro;
 *   2. se guarda en Supabase (desde ahí la función rechaza al Worker viejo);
 *   3. se publica el Worker con el mismo secreto (vuelve a pasar).
 * Si el paso 2 falla, nada cambió. Si falla el 3, la función ya tiene el nuevo y
 * el Worker el viejo: /api responde 403 hasta correr otra vez con «nuevo».
 * Con «conservar» solo se publica el código: el Worker guarda su secreto entre
 * despliegues.
 */
export async function publicar(opciones: OpcionesDePublicar): Promise<void> {
  const { modo, configuracion, wrangler } = opciones;
  const correr = opciones.correr ?? correrDeVerdad;
  const informar = opciones.informar ?? ((m: string): void => { console.log(m); });
  const { proyecto, paraWrangler, paraSupabase } = loQueNecesitaPublicar(opciones);
  const desplegar = ['deploy', '--config', configuracion];

  if (modo === 'conservar') {
    informar('Se publica el repartidor con el secreto que ya tiene.');
    const r = correr(wrangler, desplegar, paraWrangler);
    if (r.status !== 0) throw new Error(`Wrangler no publicó el repartidor: ${r.stderr.trim()}`);
    informar('Listo: el repartidor está publicado.');
    return;
  }

  const secreto = (opciones.generar ?? secretoNuevo)();
  (opciones.enmascarar ?? enmascararEnGitHub)(secreto);
  const carpeta = await mkdtemp(path.join(tmpdir(), 'coddvisor-repartidor-'));
  try {
    const paraLaCli = path.join(carpeta, 'supabase.env');
    const paraElWorker = path.join(carpeta, 'worker.json');
    await writeFile(paraLaCli, `${DEL_WORKER.secreto}="${secreto}"\n`, { mode: 0o600 });
    await writeFile(paraElWorker, JSON.stringify({ [DEL_WORKER.secreto]: secreto }), { mode: 0o600 });

    informar(`Se guarda un secreto nuevo en Supabase (${DEL_WORKER.secreto}).`);
    const s = correr('supabase', ['secrets', 'set', '--project-ref', proyecto, '--env-file', paraLaCli], paraSupabase);
    if (s.status !== 0) throw new Error(`Supabase no guardó el secreto, y nada cambió: ${s.stderr.trim()}`);

    informar('Se publica el repartidor con el mismo secreto.');
    const w = correr(wrangler, [...desplegar, '--secrets-file', paraElWorker], paraWrangler);
    if (w.status !== 0) {
      throw new Error(
        `Supabase ya tiene el secreto nuevo, pero Wrangler no publicó el repartidor: ${w.stderr.trim()}\n` +
        'Hasta arreglarlo, /api responde 403 (la función no reconoce al Worker). Corrija lo que dice el error y corra otra vez el flujo con «nuevo».');
    }
    informar(`Listo: el repartidor está publicado, y el Worker y la función comparten un secreto nuevo (${DEL_WORKER.secreto}).`);
  } finally {
    await rm(carpeta, { recursive: true, force: true });
  }
}

/**
 * Revisa lo que hace falta para publicar, antes de correr nada: el proyecto, el
 * modo y los tokens. Devuelve el entorno de cada programa: Wrangler no ve el
 * token de Supabase, ni la CLI de Supabase el de Cloudflare.
 */
function loQueNecesitaPublicar({ modo, entorno, proyecto }: Pick<OpcionesDePublicar, 'modo' | 'entorno' | 'proyecto'>): { proyecto: string; paraWrangler: Record<string, string>; paraSupabase: Record<string, string> } {
  const revisado = revisarProyecto(proyecto);
  if (modo !== 'conservar' && modo !== 'nuevo') throw new Error('El secreto se «conserva» o se pide «nuevo».');
  exigir(entorno, VARIABLES.tokenDeCloudflare, 'el token de Cloudflare (LEEME.md, paso 2)');
  exigir(entorno, VARIABLES.cuentaDeCloudflare, 'la cuenta de Cloudflare (LEEME.md, paso 3)');
  if (modo === 'nuevo') exigir(entorno, VARIABLES.tokenDeSupabase, 'el token de Supabase que queda guardado en base-real (LEEME.md, paso 4; cómo se renueva: herramientas/desplegar/LEEME.md, «Los tokens que quedan guardados»)');
  return {
    proyecto: revisado,
    paraWrangler: { ...entornoSin(entorno, [VARIABLES.tokenDeSupabase]), WRANGLER_SEND_METRICS: 'false' },
    paraSupabase: entornoSin(entorno, [VARIABLES.tokenDeCloudflare]),
  };
}

// ---------- Publicar en dos pasos ----------

/** Dónde deja Wrangler lo que hizo, una línea JSON por orden: de ahí sale el número de la versión subida. */
const SALIDA_DE_WRANGLER = 'WRANGLER_OUTPUT_FILE_PATH';
/** El número de una versión de un Worker. */
const FORMA_DE_LA_VERSION = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** La versión con más visitas del reparto en línea, de lo que dice «deployments status --json»; null si no lo dice. */
export function versionEnLinea(salida: string | undefined): string | null {
  const texto = salida ?? '';
  let reparto: unknown;
  try {
    reparto = JSON.parse(texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1));
  } catch {
    return null;
  }
  const versiones = typeof reparto === 'object' && reparto !== null ? (reparto as { readonly versions?: unknown }).versions : undefined;
  if (!Array.isArray(versiones)) return null;
  const leidas = versiones
    .map((v: unknown) => (typeof v === 'object' && v !== null ? v as { readonly version_id?: unknown; readonly percentage?: unknown } : {}))
    .filter((v): v is { version_id: string; percentage: number } => typeof v.version_id === 'string' && FORMA_DE_LA_VERSION.test(v.version_id) && typeof v.percentage === 'number')
    .sort((a, b) => b.percentage - a.percentage);
  return leidas[0]?.version_id ?? null;
}

/** Lo que tiene un archivo, o nada si no está: Wrangler lo crea solo si llegó a escribir. */
async function leerSiEsta(archivo: string): Promise<string> {
  try {
    return await readFile(archivo, 'utf8');
  } catch {
    return '';
  }
}

/** El número de la versión que subió «versions upload», de lo que dejó en SALIDA_DE_WRANGLER; null si no lo dice. */
export function versionSubida(salida: string): string | null {
  for (const linea of salida.split('\n')) {
    try {
      const registro = JSON.parse(linea) as { readonly type?: unknown; readonly version_id?: unknown };
      if (registro.type === 'version-upload' && typeof registro.version_id === 'string' && FORMA_DE_LA_VERSION.test(registro.version_id)) return registro.version_id;
    } catch {
      // Una línea que no es JSON: la que sigue.
    }
  }
  return null;
}

export interface OpcionesDePublicarEnDosPasos extends OpcionesDePublicar {
  /** Cómo se comprueba lo publicado. En el flujo, el fetch de Node y esperas de verdad. */
  readonly comprobacion?: Pick<OpcionesDeComprobar, 'pedir' | 'dormir' | 'informar'>;
}

/**
 * Publica el Worker en dos pasos (arquitectura/funciones/2026-12-12-la-web-se-publica-sola,
 * decisión 2), también con un secreto nuevo. La guía, «Publicar en dos pasos»,
 * dice lo mismo en palabras:
 *   1. lee qué versión está en línea («deployments status»), y mira si con ella
 *      andaban el panel y la comunidad, para decirlo en los errores y para
 *      comparar la comunidad;
 *   2. sube la versión nueva sin ponerla en línea («versions upload»); con
 *      «nuevo», con el secreto nuevo, que todavía no tiene Supabase;
 *   3. la pone en línea con el 0 % de las visitas y la prueba pidiéndola con el
 *      encabezado de Cloudflare (comprobarLaVersion). Si no responde bien, se
 *      retira y nadie la vio;
 *   4. con «nuevo», recién cuando respondió bien guarda el secreto en Supabase;
 *   5. la pasa al 100 %, pone el reloj y los dominios («triggers deploy») y la
 *      comprueba otra vez, pidiéndola por su número, con la comunidad si andaba.
 *      Si falla, vuelve sola a la anterior («rollback»).
 * Antes de cada cambio en Cloudflare confirma que nadie cambió las versiones en
 * línea mientras corría. Si responde otra versión que la pedida (Cloudflare no
 * respetó el encabezado, o el reparto todavía no llegó), prueba otra vez; si
 * sigue así, publica y comprueba con todas las visitas, con la misma vuelta atrás.
 * Si Wrangler no sube la versión o no la pone con el 0 %, publica directo y
 * comprueba, con la misma vuelta atrás. Si Wrangler no dice qué versión está en
 * línea, publica directo, como antes, y lo dice: no hay a qué volver.
 */
export async function publicarEnDosPasos(opciones: OpcionesDePublicarEnDosPasos): Promise<void> {
  const { modo, configuracion, wrangler } = opciones;
  const correr = opciones.correr ?? correrDeVerdad;
  const informar = opciones.informar ?? ((m: string): void => { console.log(m); });
  const { proyecto, paraWrangler, paraSupabase } = loQueNecesitaPublicar(opciones);
  const publicada: unknown = JSON.parse(await readFile(configuracion, 'utf8'));
  const nombre = nombreDelWorker(publicada);
  const comprobacion = opciones.comprobacion ?? {};
  const conConfig = ['--config', configuracion];
  const mensaje = ['--message', DESPLIEGUE.mensaje];
  const conWrangler = (argumentos: readonly string[], extra: Readonly<Record<string, string>> = {}, conSalida = false): ReturnType<Programa> =>
    correr(wrangler, argumentos, { ...paraWrangler, ...extra }, { conSalida });
  const leerLaVersionEnLinea = (): string | null => {
    const r = conWrangler(['deployments', 'status', '--json', ...conConfig], {}, true);
    return r.status === 0 ? versionEnLinea(r.stdout) : null;
  };

  const anterior = leerLaVersionEnLinea();
  if (anterior === null) {
    informar('Wrangler no dijo qué versión está en línea, y sin ella no hay a qué volver. Se publica directo, como antes de los dos pasos (LEEME.md, «Publicar en dos pasos»), sin vuelta atrás.');
    await publicar(opciones);
    return;
  }
  informar(`La versión en línea es ${anterior}. Se mira cómo andan con ella el panel y la comunidad: si andan, se vuelve a ella si algo sale mal.`);
  const comoEstabaElPanel = await elPanelAnda({ configuracion: publicada, ...comprobacion });
  const andaban = { panel: comoEstabaElPanel === null, comunidad: await laComunidadAnda({ configuracion: publicada, ...comprobacion }) };
  if (comoEstabaElPanel !== null) informar(`Con la versión en línea, el panel ya no responde como el panel (${comoEstabaElPanel}).${pistaDelDesafio(comoEstabaElPanel)}`);

  /** Lo que se sabe del secreto nuevo («nuevo»): si ya lo tiene Supabase. */
  const estado = { supabaseLoTiene: false };
  /** Qué pasa con la comunidad, según qué versión quedó en línea: si el Worker y Supabase no tienen el mismo secreto, responde 403. */
  const notaDelSecreto = (enLineaLaNueva: boolean): string => {
    if (modo !== 'nuevo' || enLineaLaNueva === estado.supabaseLoTiene) return '';
    return enLineaLaNueva
      ? ' La versión en línea tiene el secreto nuevo y Supabase todavía el viejo: la comunidad responde 403 hasta correr otra vez el flujo con «nuevo».'
      : ' Supabase ya tiene el secreto nuevo y la versión en línea el viejo: la comunidad responde 403 hasta correr otra vez el flujo con «nuevo».';
  };
  /** Se detiene si alguien cambió las versiones en línea mientras corría (por ejemplo, una vuelta atrás a mano en Cloudflare). */
  const exigirQueSigue = (esperada: string, enLineaLaNueva: boolean): void => {
    const ahora = leerLaVersionEnLinea();
    if (ahora === esperada) return;
    throw new Error(
      `Las versiones en línea cambiaron mientras corría esta publicación: tiene el 100 % ${ahora ?? 'una versión que Wrangler no dijo'}, y esta corrida esperaba ${esperada}. ` +
      `No se toca nada más. Revise en Cloudflare, Workers & Pages → ${nombre} → Deployments, y corra el flujo otra vez.${notaDelSecreto(enLineaLaNueva)}`);
  };
  /** Vuelve a la anterior y arma el error que dice dónde quedó todo, también si con ella el panel tampoco andaba. */
  const volver = (por: string, enLinea: string | null): Error => {
    const cual = enLinea ?? 'la versión nueva';
    if (enLinea !== null) exigirQueSigue(enLinea, true);
    const vuelta = conWrangler(['rollback', anterior, '-y', ...mensaje, ...conConfig]);
    if (vuelta.status !== 0) {
      return new Error(`${por}, y no se pudo volver sola a la anterior (${anterior}): ${vuelta.stderr.trim()}. Sigue en línea ${cual}. Vuelva a mano: LEEME.md, «Si el paso Comprobar termina en rojo».${pistaDelDesafio(por)}${notaDelSecreto(true)}`);
    }
    const confirmada = leerLaVersionEnLinea() === anterior ? '' : ` (Wrangler no pudo confirmarlo: mírelo en Cloudflare, Workers & Pages → ${nombre} → Deployments)`;
    if (!andaban.panel) {
      return new Error(`${por}. Se volvió a la anterior (${anterior})${confirmada}, pero con ella el panel tampoco respondía como el panel al empezar: el panel sigue sin andar. Revise qué pasa antes de publicar otra vez.${pistaDelDesafio(por)}${notaDelSecreto(false)}`);
    }
    return new Error(`${por}, y volvió sola a la anterior (${anterior})${confirmada}.${pistaDelDesafio(por)}${notaDelSecreto(false)}`);
  };
  /** Comprueba con todas las visitas la versión en línea (el panel y, si andaba y se pide, la comunidad), y vuelve si falla. */
  const comprobarConTodas = async (version: string | null, conLaComunidad = true): Promise<void> => {
    const enLinea = version;
    try {
      await comprobarElPanel({ configuracion: publicada, ...(version === null ? {} : { version }), ...comprobacion });
    } catch (error) {
      throw volver(`La versión nueva no anduvo con todas las visitas (${motivo(error)})`, enLinea);
    }
    if (conLaComunidad && andaban.comunidad === true && !(await laComunidadAnda({ configuracion: publicada, ...(version === null ? {} : { version }), intentos: COMPROBACION.intentos, ...comprobacion }))) {
      throw volver('La comunidad respondía como debe con la versión anterior y no con la nueva', enLinea);
    }
  };
  /** Publica directo (wrangler deploy) y comprueba, con la vuelta atrás. */
  const directo = async (por: string): Promise<void> => {
    informar(`${por} Se publica directo y se comprueba con todas las visitas, con la vuelta atrás a ${anterior} (LEEME.md, «Publicar en dos pasos»).`);
    exigirQueSigue(anterior, false);
    await publicar(opciones);
    // publicar, con «nuevo», ya guardó en Supabase el secreto de esa versión.
    estado.supabaseLoTiene = modo === 'nuevo';
    const enLinea = leerLaVersionEnLinea();
    await comprobarConTodas(enLinea);
    informar(`Listo: la versión ${enLinea ?? 'nueva'} del repartidor está publicada, directo.`);
  };

  const carpeta = await mkdtemp(path.join(tmpdir(), 'coddvisor-repartidor-'));
  try {
    let secreto: string | null = null;
    const paraLaVersion: string[] = [];
    if (modo === 'nuevo') {
      secreto = (opciones.generar ?? secretoNuevo)();
      (opciones.enmascarar ?? enmascararEnGitHub)(secreto);
      const archivo = path.join(carpeta, 'worker.json');
      await writeFile(archivo, JSON.stringify({ [DEL_WORKER.secreto]: secreto }), { mode: 0o600 });
      paraLaVersion.push('--secrets-file', archivo);
    }
    const guardarElSecreto = async (): Promise<boolean> => {
      if (secreto === null || estado.supabaseLoTiene) return true;
      const archivo = path.join(carpeta, 'supabase.env');
      await writeFile(archivo, `${DEL_WORKER.secreto}="${secreto}"\n`, { mode: 0o600 });
      informar(`Se guarda el secreto nuevo en Supabase (${DEL_WORKER.secreto}).`);
      const s = correr('supabase', ['secrets', 'set', '--project-ref', proyecto, '--env-file', archivo], paraSupabase);
      if (s.status !== 0) {
        informar(`Supabase no guardó el secreto nuevo: ${s.stderr.trim()}`);
        return false;
      }
      estado.supabaseLoTiene = true;
      return true;
    };

    const salida = path.join(carpeta, 'wrangler-salida.json');
    informar(modo === 'nuevo' ? `Se sube la versión nueva, con un secreto nuevo (${DEL_WORKER.secreto}), sin ponerla en línea.` : 'Se sube la versión nueva, sin ponerla en línea.');
    const subida = conWrangler(['versions', 'upload', ...conConfig, ...mensaje, ...paraLaVersion], { [SALIDA_DE_WRANGLER]: salida });
    const nueva = subida.status === 0 ? versionSubida(await leerSiEsta(salida)) : null;
    if (nueva === null) return await directo(`Wrangler no subió la versión nueva sin publicarla${subida.status === 0 ? ', o no dijo su número' : `: ${subida.stderr.trim()}`}.`);

    /** Saca a la versión nueva del reparto: «» si salió bien; si no, por qué. */
    const retirar = (): string => {
      exigirQueSigue(anterior, false);
      const r = conWrangler(['versions', 'deploy', `${anterior}@100%`, '-y', ...mensaje, ...conConfig]);
      return r.status === 0 ? '' : r.stderr.trim();
    };
    const alRetirarla = (por: string): Error => {
      const noSalio = retirar();
      return noSalio === ''
        ? new Error(`${por}, y se retiró: nadie la vio sin pedirla.${notaDelSecreto(false)}`)
        : new Error(`${por}, y no se pudo retirar (${noSalio}): sigue con el 0 %, y la ve solo quien pide su número. Quítela en Cloudflare, Workers & Pages → ${nombre} → Deployments.${notaDelSecreto(false)}`);
    };

    exigirQueSigue(anterior, false);
    informar(`Se pone la versión ${nueva} con el 0 % de las visitas, junto a la anterior con el 100 %.`);
    const alCero = conWrangler(['versions', 'deploy', `${anterior}@100%`, `${nueva}@0%`, '-y', ...mensaje, ...conConfig]);
    if (alCero.status !== 0) return await directo(`Wrangler no puso la versión nueva con el 0 % de las visitas: ${alCero.stderr.trim()}.`);

    // Con «nuevo», la comunidad no se prueba con el 0 %: Supabase todavía no tiene el secreto.
    const probar = (): Promise<void> => comprobarLaVersion({
      configuracion: publicada, version: nueva, panelAndaba: andaban.panel, comunidadAndaba: secreto === null ? andaban.comunidad : null, ...comprobacion,
    });
    let resultado: 'bien' | 'otra' = 'bien';
    try {
      await probar();
    } catch (error) {
      if (!(error instanceof OtraVersion)) throw alRetirarla(`La versión nueva no respondió bien con el 0 % de las visitas (${motivo(error)})${pistaDelDesafio(motivo(error))}`);
      informar(`Respondió otra versión que la pedida (${error.message}). Puede que el reparto todavía no llegue a todo Cloudflare: se prueba otra vez.`);
      try {
        await probar();
      } catch (otraVez) {
        if (!(otraVez instanceof OtraVersion)) throw alRetirarla(`La versión nueva no respondió bien con el 0 % de las visitas (${motivo(otraVez)})${pistaDelDesafio(motivo(otraVez))}`);
        informar(`Sigue respondiendo otra versión que la pedida: Cloudflare no respeta el encabezado. Se pasa al 100 % y se comprueba con todas las visitas, con la vuelta atrás.`);
        resultado = 'otra';
      }
    }
    if (resultado === 'bien') informar(`La versión ${nueva} respondió bien con el 0 % de las visitas.`);

    // Supabase recibe el secreto solo si la versión respondió bien con el 0 %. Si
    // no se la pudo probar, después del 100 % y de comprobarla.
    if (resultado === 'bien' && !(await guardarElSecreto())) throw alRetirarla('Supabase no guardó el secreto nuevo, así que nada cambió: la versión nueva no pasa al 100 %');

    exigirQueSigue(anterior, false);
    informar(`Se pasa la versión ${nueva} al 100 % de las visitas.`);
    const alCien = conWrangler(['versions', 'deploy', `${nueva}@100%`, '-y', ...mensaje, ...conConfig]);
    if (alCien.status !== 0) throw alRetirarla(`Wrangler no pasó la versión nueva al 100 % (${alCien.stderr.trim()})`);

    // La que se comprueba: la nueva, o la que dejó en línea el despliegue directo.
    let laQueSeComprueba = nueva;
    const disparadores = conWrangler(['triggers', 'deploy', ...conConfig]);
    if (disparadores.status !== 0) {
      informar(`Wrangler no puso el reloj y los dominios con «triggers deploy» (${disparadores.stderr.trim()}). Se publica directo, que los pone, y se comprueba.`);
      const d = conWrangler(['deploy', ...conConfig]);
      if (d.status !== 0) throw volver(`Wrangler no puso el reloj y los dominios de la versión nueva, ni con «triggers deploy» ni publicando directo (${d.stderr.trim()})`, nueva);
      laQueSeComprueba = leerLaVersionEnLinea() ?? nueva;
    }

    // Pidiéndola por su número: el Worker dice cuál respondió solo si es esa, así la
    // comprobación no da por buena a la anterior mientras el reparto llega a todo
    // Cloudflare. Si al final responde otra, falla. Con un secreto nuevo que Supabase
    // todavía no tiene, la comunidad se mira después de guardarlo.
    const conElSecretoAlDia = secreto === null || estado.supabaseLoTiene;
    await comprobarConTodas(laQueSeComprueba, conElSecretoAlDia);
    if (!(await guardarElSecreto())) throw volver('Supabase no guardó el secreto nuevo', laQueSeComprueba);
    if (!conElSecretoAlDia && andaban.comunidad === true && !(await laComunidadAnda({ configuracion: publicada, version: laQueSeComprueba, intentos: COMPROBACION.intentos, ...comprobacion }))) {
      throw volver('La comunidad respondía como debe con la versión anterior y no con la nueva', laQueSeComprueba);
    }
    informar(secreto === null
      ? `Listo: la versión ${laQueSeComprueba} del repartidor está publicada.`
      : `Listo: la versión ${laQueSeComprueba} del repartidor está publicada, y el Worker y la función comparten un secreto nuevo (${DEL_WORKER.secreto}).`);
  } finally {
    await rm(carpeta, { recursive: true, force: true });
  }
}

// ---------- Comprobar ----------

/**
 * Lo que mira «Comprobar», el paso del flujo después de «Publicar», y cuánto
 * espera. Del panel, solo lo que garantiza este código: la raíz la responde el
 * Worker, que lleva con ESTADO_HACIA_LA_PORTADA a PORTADA_DEL_PANEL (con la
 * dirección del panel equivocada, da su 404), la portada (la página de espera
 * desde el 11-dic-2026; antes, entrar) la sirven los archivos fijos, como
 * página, y /api del panel responde que se retiró (API_RETIRADA), sin llegar a
 * la función. «Desplegar el servicio» no puede exigir eso último: este flujo
 * espera a que aquel termine, y lo vería con el Worker de antes. Con la comunidad, además, las comprobaciones del paso 8.6 de la guía
 * que no piden un navegador (comprobarLaComunidad), con un veredicto
 * en palabras simples. Eso es solo un aviso, nunca un rojo: su dirección se
 * conecta aparte, en Cloudflare (LEEME.md, paso 8.5). La guía dice estos mismos
 * tiempos, con su cuenta: una prueba exige que digan igual.
 */
export const COMPROBACION = {
  /** Con qué estado responde la portada del panel cuando está: la página, sin redirección. */
  estadoDeLaPortada: 200,
  /** Un camino de /api del panel, que tiene que responder que se retiró: cualquiera sirve, porque ninguno llega a la función. */
  apiDelPanel: `${PREFIJO_DE_LA_API}comprobar-el-corte`,
  /** La página de la comunidad que se pide, la misma del paso 8.6 de la guía. */
  paginaDeLaComunidad: CAMINOS.espacios,
  /** Con qué estado puede responder esa página: 404 con la comunidad cerrada («La comunidad abre pronto»), 200 abierta. */
  estadosDeLaComunidad: [200, 404] as readonly number[],
  /** Con qué estado responde una dirección de la comunidad que no existe: la página «Esta página no existe». */
  estadoDeLaQueNoExiste: 404,
  /** Con qué estado responde Supabase a un HEAD, si le llega: no lo atiende (supabase.com/docs/guides/functions/status-codes). */
  estadoDeSupabaseSinHead: 405,
  /** Con qué estado sale el aviso del freno de los archivos fijos: la página, sin redirección. */
  estadoDelAviso: 200,
  /**
   * Cómo empieza la dirección que no existe a la que se le pide un HEAD. Le
   * sigue la hora en milésimas: es nueva cada vez y no puede estar guardada.
   */
  laQueNoExiste: '/comprobar-',
  /**
   * Cuántas veces se pide la página otra vez, como mucho, hasta que salga de lo
   * guardado: el Worker la guarda después de responder, y el segundo pedido
   * puede llegar antes.
   */
  intentosDeLoGuardado: 3,
  /**
   * Cuánto se espera antes del primer intento, en milisegundos. Cloudflare dice
   * que una publicación tarda en llegar a cada uno de sus centros de datos, y que
   * mientras tanto pueden responder versiones distintas, sin decir cuánto
   * (developers.cloudflare.com/workers/configuration/versions-and-deployments/,
   * leída el 28-nov-2026). Sin esta espera, la versión anterior podría responder
   * por la nueva, y la comprobación pasaría con la nueva rota.
   */
  esperaAntesDeEmpezarMs: 30_000,
  /** Cuántas veces se prueba, como mucho, antes de dar la comprobación por fallida. */
  intentos: 6,
  /** Cuánto se espera entre un intento y el siguiente, en milisegundos. */
  esperaEntreIntentosMs: 10_000,
  /** Cuánto se espera cada respuesta, en milisegundos. */
  esperaPorRespuestaMs: 10_000,
} as const;

/** Cuántos pedidos hace cada intento con el panel: la raíz, la portada y /api. */
const PEDIDOS_POR_INTENTO_DEL_PANEL = 3;

/**
 * Lo más que tardan, si todo falla y se reintenta, las comprobaciones de un
 * trabajo «Desplegar el repartidor», en milisegundos: las de «Publicar» en dos
 * pasos (cómo andaba la versión en línea, dos rondas con el 0 % si responde otra
 * versión, con su comunidad, y la del 100 % con la suya) y la del paso
 * «Comprobar», con la comunidad. No cuenta lo que tardan Wrangler y la CLI de
 * Supabase: por eso el tope del trabajo es por lo menos el doble (una prueba lo exige).
 */
export function peorDeLasComprobacionesMs(): number {
  const { esperaAntesDeEmpezarMs, intentos, intentosDeLoGuardado, esperaEntreIntentosMs, esperaPorRespuestaMs } = COMPROBACION;
  const conSusEsperas = (veces: number, pedidos: number): number => (veces - 1) * esperaEntreIntentosMs + veces * pedidos * esperaPorRespuestaMs;
  const elPanel = esperaAntesDeEmpezarMs + conSusEsperas(intentos, PEDIDOS_POR_INTENTO_DEL_PANEL);
  const laComunidad = conSusEsperas(intentos, 1);
  const comoAndaban = conSusEsperas(intentosDeLoGuardado, PEDIDOS_POR_INTENTO_DEL_PANEL) + conSusEsperas(intentosDeLoGuardado, 1);
  const conElCero = 2 * elPanel + laComunidad;
  const conElCien = elPanel + laComunidad;
  const elPasoComprobar = elPanel + laComunidad + conSusEsperas(intentosDeLoGuardado, 1) + 4 * esperaPorRespuestaMs;
  return comoAndaban + conElCero + conElCien + elPasoComprobar;
}

/** Lo que se mira de una respuesta: su estado, sus encabezados y, solo si se pidió, su cuerpo. */
export interface LoQueRespondio {
  readonly status: number;
  readonly headers: Headers;
  readonly cuerpo?: string;
}

/** El tipo de una respuesta sin sus parámetros y en minúsculas: «text/html» de «text/html; charset=utf-8». */
const esenciaDelTipo = (tipo: string | null): string => (tipo ?? '').split(';')[0]?.trim().toLowerCase() ?? '';

/** Si una respuesta es una página: el tipo html, el mismo de las pantallas y de la comunidad. */
const esPagina = (r: LoQueRespondio): boolean => esenciaDelTipo(r.headers.get('content-type')) === esenciaDelTipo(TIPOS_DE_LA_COMUNIDAD.html);

/** El tipo que trae una respuesta, para decirlo en un mensaje. */
const tipoQueTrae = (r: LoQueRespondio): string => r.headers.get('content-type') ?? 'ningún tipo';

/** Una dirección escrita entera, o null si no se puede leer. */
function direccionEntera(direccion: string, base: string): string | null {
  try {
    return new URL(direccion, base).href;
  } catch {
    return null;
  }
}

/** El origen de una dirección del Worker: solo se atienden con cifrado. */
const origenDe = (nombre: string): string => `https://${nombre}`;

/**
 * La raíz del panel: tiene que llevar a la portada con ESTADO_HACIA_LA_PORTADA,
 * como la responde el Worker. null si está bien; si no, lo que respondió, en palabras.
 */
export function revisarLaRaiz(r: LoQueRespondio, origen: string): string | null {
  const hacia = r.headers.get('location');
  const aLaPortada = hacia !== null && direccionEntera(hacia, origen) === direccionEntera(PORTADA_DEL_PANEL, origen);
  if (r.status === ESTADO_HACIA_LA_PORTADA && aLaPortada) return null;
  return `${origen}/ respondió ${String(r.status)}${hacia === null ? '' : ` hacia ${hacia}`}, y tenía que llevar con ${String(ESTADO_HACIA_LA_PORTADA)} a ${PORTADA_DEL_PANEL}`;
}

/** La portada (PORTADA_DEL_PANEL): tiene que responder la página, sin redirección. null si está bien; si no, lo que respondió. */
export function revisarLaPortada(r: LoQueRespondio, origen: string): string | null {
  if (r.status === COMPROBACION.estadoDeLaPortada && esPagina(r)) return null;
  return `${origen}${PORTADA_DEL_PANEL} respondió ${String(r.status)} con ${tipoQueTrae(r)}, y tenía que responder ${String(COMPROBACION.estadoDeLaPortada)} con una página (html)`;
}

/**
 * /api del panel: tiene que responder API_RETIRADA.estado con «no_disponible»,
 * en JSON y sin llegar a la función. null si está bien; si no, lo que respondió.
 */
export function revisarLaApiDelPanel(r: LoQueRespondio, origen: string): string | null {
  let error: unknown = null;
  try {
    error = (JSON.parse(r.cuerpo ?? '') as { readonly error?: unknown }).error ?? null;
  } catch {
    error = null;
  }
  if (r.status === API_RETIRADA.estado && error === ERRORES.noDisponible) return null;
  return `${origen}${COMPROBACION.apiDelPanel} respondió ${String(r.status)}${typeof error === 'string' ? ` «${error}»` : ''}, y tenía que responder ${String(API_RETIRADA.estado)} «${ERRORES.noDisponible}»: /api del panel no puede llegar a la función`;
}

// ---------- Comprobar la comunidad (paso 8.6) ----------

/**
 * Lo que salió mal en una comprobación de la comunidad: lo que se vio, en los
 * términos de la guía, para quien revisa el registro; y qué quiere decir y qué
 * hacer, en palabras simples, para quien no lee encabezados.
 */
export interface Falla {
  readonly visto: string;
  readonly queHacer: string;
  /**
   * Si pide no seguir: las pantallas del panel sin aislar o sin protección, o
   * la página que se vería como código. Va primero en el veredicto, aunque haya
   * salido mal después de otra.
   */
  readonly urgente?: boolean;
}

/** Si una comprobación no recibió respuesta, cuando la dirección ya había respondido. */
const SE_CORTO = 'La comunidad dejó de responder a mitad de la comprobación. Corra otra vez la comprobación en unos minutos; si vuelve a pasar, avise.';

/** Las partes de un encabezado, separadas por coma o punto y coma, y en minúsculas: así se busca «sandbox» en una política. */
const partesDe = (r: LoQueRespondio, nombre: string): readonly string[] =>
  (r.headers.get(nombre) ?? '').split(/[,;]/).map((parte) => parte.trim().toLowerCase()).filter((parte) => parte !== '');

const POLITICA = 'content-security-policy';
const TIPO_JSON = 'application/json';
const QUEDARSE_EN_HTTPS = Object.keys(SOLO_CON_CIFRADO)[0] ?? 'strict-transport-security';
const MAX_AGE_DE_HTTPS = /(?:^|;)\s*max-age=(\d+)/i;

/**
 * Si la respuesta le pide al navegador quedarse en https: con cualquier max-age
 * mayor que 0. El Worker pone el suyo (SOLO_CON_CIFRADO), pero la zona de
 * Cloudflare puede cambiarlo por el propio si alguien lo enciende en su panel, y
 * eso no es una falla de la comunidad.
 */
const pideQuedarseEnHttps = (r: LoQueRespondio): boolean => Number(MAX_AGE_DE_HTTPS.exec(r.headers.get(QUEDARSE_EN_HTTPS) ?? '')?.[1] ?? '0') > 0;

/**
 * Qué quiere decir una página de la comunidad que no salió bien: los casos del
 * paso 8.6 de la guía, en su orden y con lo que hay que hacer en cada uno.
 */
function queHacerConLaPagina(r: LoQueRespondio): Omit<Falla, 'visto'> {
  const tipo = esenciaDelTipo(r.headers.get('content-type'));
  const conSuPolitica = r.headers.get(POLITICA) === SEGURIDAD_DE_LA_COMUNIDAD[POLITICA];
  if (tipo === esenciaDelTipo(TIPOS_DE_LA_COMUNIDAD.texto)) {
    return { urgente: true, queHacer: 'Las páginas de la comunidad salen como texto: quien entre vería el código de la página. No siga: corra otra vez el paso 8.3 y avise.' };
  }
  if (tipo === TIPO_JSON && conSuPolitica) {
    return { queHacer: 'El servicio no atiende la comunidad. Revise las tres variables (paso 8.1) y que el paso 8.2 haya terminado bien: el registro del servicio dice cuál falta o está mal escrita.' };
  }
  if (tipo === TIPO_JSON) {
    return {
      urgente: true,
      queHacer: `El Worker no reconoce la dirección de la comunidad, y mientras tanto las pantallas del panel salen por ella sin protección. Casi siempre es ${VARIABLES.origenDeLaComunidad} mal escrita: siga el paso 8.6 para este caso, que empieza por quitar el dominio.`,
    };
  }
  if (r.status >= PRIMER_ESTADO_DE_FALLA && esPagina(r)) {
    return { queHacer: 'La comunidad responde «Algo falló de nuestro lado»: lo más común es que la función no arranque. El registro del servicio dice por qué; si no dice nada, mire el del Worker.' };
  }
  return { queHacer: 'Las páginas de la comunidad no salen como deben. No siga y avise.' };
}

/**
 * Una página de la comunidad (paso 8.6, la primera comprobación): tiene que
 * salir como página, con 404 si está cerrada o 200 si está abierta, con la
 * seguridad que pone el Worker (la política de la comunidad y quedarse en
 * https) y sin el encabezado con que la función dice su tipo, que el Worker quita.
 */
export function revisarLaPaginaDeLaComunidad(r: LoQueRespondio, direccion: string): Falla | null {
  const faltas: string[] = [];
  if (!esPagina(r)) faltas.push(`salió con ${tipoQueTrae(r)} y no como página (html)`);
  if (!COMPROBACION.estadosDeLaComunidad.includes(r.status)) faltas.push('con un estado que no es 404 (cerrada) ni 200 (abierta)');
  const sinSeguridad = Object.entries(SEGURIDAD_DE_LA_COMUNIDAD).filter(([nombre, valor]) => r.headers.get(nombre) !== valor).map(([nombre]) => nombre);
  if (sinSeguridad.length > 0) faltas.push(`sin ${sinSeguridad.join(' ni ')} de la comunidad`);
  if (!pideQuedarseEnHttps(r)) faltas.push(`sin ${QUEDARSE_EN_HTTPS} con un max-age`);
  if (r.headers.has(ENCABEZADOS.tipo)) faltas.push(`trae ${ENCABEZADOS.tipo}, que el Worker quita`);
  if (faltas.length === 0) return null;
  return { visto: `${direccion} respondió ${String(r.status)}: ${faltas.join(', ')}`, ...queHacerConLaPagina(r) };
}

/**
 * La portada del panel (PORTADA_DEL_PANEL), pedida por la dirección de la
 * comunidad: la sirven los archivos fijos,
 * y tiene que salir aislada (OFICINA_FUERA_DE_SU_DIRECCION, que pone _headers):
 * «sandbox» en su política, después de la del panel, y «noindex».
 */
export function revisarElAislamiento(r: LoQueRespondio, direccion: string): Falla | null {
  const faltan = Object.entries(OFICINA_FUERA_DE_SU_DIRECCION)
    .filter(([nombre, valor]) => !partesDe(r, nombre).includes(valor.toLowerCase()))
    .map(([nombre, valor]) => `${valor} en ${nombre}`);
  if (faltan.length === 0) return null;
  return {
    visto: `${direccion} respondió ${String(r.status)} sin ${faltan.join(' ni ')}`,
    queHacer: 'Las pantallas del panel salen por la dirección de la comunidad sin su aislamiento. No siga: quite el dominio de la comunidad («Para dejar de atender la comunidad», en el paso 8) y avise.',
    urgente: true,
  };
}

/**
 * Un HEAD a una dirección que no existe ni está guardada, como el de quien
 * revisa si un enlace sirve: el Worker se lo pide a la función como GET, y
 * responde la página «Esta página no existe», sin cuerpo.
 */
export function revisarLaQueNoExiste(r: LoQueRespondio, direccion: string): Falla | null {
  if (r.status === COMPROBACION.estadoDeLaQueNoExiste && esPagina(r)) return null;
  return {
    visto: `un HEAD a ${direccion} respondió ${String(r.status)} con ${tipoQueTrae(r)}, y tenía que responder ${String(COMPROBACION.estadoDeLaQueNoExiste)} con una página (html)`,
    queHacer: r.status === COMPROBACION.estadoDeSupabaseSinHead
      ? 'Un pedido HEAD, el de quien revisa si un enlace sirve, llega hasta Supabase y recibe un error. Avise.'
      : 'Una dirección de la comunidad que no existe no responde con la página «Esta página no existe». Avise.',
  };
}

const MAX_AGE = /(?:^|,)\s*max-age=(\d+)/i;

/** Si el navegador no guarda la respuesta: max-age=0, como el servicio marca lo que Cloudflare puede guardar. */
const elNavegadorNoLaGuarda = (r: LoQueRespondio): boolean => MAX_AGE.exec(r.headers.get('cache-control') ?? '')?.[1] === '0';

/**
 * La misma página, pedida dos veces: la segunda sale de lo guardado (con
 * ENCABEZADOS.guardada), y las dos le dicen al navegador que no la guarde
 * (max-age=0). Si el navegador la guardara, lo retirado seguiría a la vista.
 */
export function revisarLoGuardado(primera: LoQueRespondio, segunda: LoQueRespondio, direccion: string): Falla | null {
  const faltas: string[] = [];
  for (const [cual, r] of [['la primera', primera], ['la segunda', segunda]] as const) {
    if (!elNavegadorNoLaGuarda(r)) faltas.push(`${cual} trae cache-control: ${r.headers.get('cache-control') ?? 'nada'}, sin max-age=0`);
  }
  const enElNavegador = faltas.length > 0;
  const deLoGuardado = segunda.headers.get(ENCABEZADOS.guardada) === SALIO_DE_LO_GUARDADO;
  if (!deLoGuardado) faltas.push(`la segunda no trae ${ENCABEZADOS.guardada}: ${SALIO_DE_LO_GUARDADO}`);
  if (faltas.length === 0) return null;
  // El Worker no guarda lo que pone una cookie: si las páginas traen una, esa es la
  // causa. Se separan con la misma regla del Worker (esCookieAjena): las ajenas las
  // quita el Worker nuevo; las propias impiden guardar a propósito.
  const host = new URL(direccion).hostname;
  const cookies = [...new Set([...primera.headers.getSetCookie(), ...segunda.headers.getSetCookie()])];
  const nombres = (lista: readonly string[]): string => [...new Set(lista.map((c) => (c.split(';')[0] ?? '').split('=')[0]?.trim() ?? ''))].join(', ');
  const ajenas = cookies.filter((c) => esCookieAjena(c, host));
  const propias = cookies.filter((c) => !esCookieAjena(c, host));
  if (ajenas.length > 0) faltas.push(`traen cookies que el navegador rechaza (${nombres(ajenas)})`);
  if (propias.length > 0) faltas.push(`traen cookies de esta dirección (${nombres(propias)})`);
  const porLasCookies = deLoGuardado
    ? ''
    : propias.length > 0
      ? ` La memoria no guarda porque las páginas traen una cookie de esta dirección (${nombres(propias)}), y el Worker no guarda nada que ponga una cookie. Una página igual para todos no debería ponerla. Avise.`
      : ajenas.length > 0
        ? ` La memoria no guarda porque las páginas traen una cookie que pone Supabase (${nombres(ajenas)}), y el Worker que responde todavía no la quita. Si acaba de publicar el repartidor, espere un minuto y compruebe otra vez. Si sigue igual, el Worker publicado es anterior al que la quita: corra «Desplegar el repartidor».`
        : '';
  // Se decide por la marca de cada respuesta, no por su orden: si lo que no salió de
  // lo guardado está bien y lo que salió trae un max-age mayor que 0, casi seguro es
  // el «Browser Cache TTL» de la zona (medido el 30-nov-2026). El Worker nuevo
  // vuelve a poner max-age=0 en lo guardado.
  const salioDeLoGuardado = (r: LoQueRespondio): boolean => r.headers.get(ENCABEZADOS.guardada) === SALIO_DE_LO_GUARDADO;
  const conMaxAge = (r: LoQueRespondio): boolean => Number(MAX_AGE.exec(r.headers.get('cache-control') ?? '')?.[1] ?? '0') > 0;
  const guardadas = [primera, segunda].filter(salioDeLoGuardado);
  const laZona = guardadas.some(conMaxAge) && [primera, segunda].filter((r) => !salioDeLoGuardado(r)).every(elNavegadorNoLaGuarda);
  const queHacer = laZona
    ? `Las páginas que salen de la memoria de ${String(LIMITES_DEL_REPARTIDOR.guardarComoMuchoS)} segundos le dicen al navegador que las guarde${guardadas.length === 2 ? ' (las dos pedidas salieron de la memoria)' : ''}: casi seguro es el «Browser Cache TTL» de la zona, que Cloudflare les pone. Lo que se retire seguiría a la vista para quien ya lo abrió. Si acaba de publicar el repartidor, espere un minuto y compruebe otra vez. Si sigue igual, corra «Desplegar el repartidor»: la versión nueva lo corrige. Si después de publicarla sigue igual, siga el plan B del LEEME del repartidor («Lo que no está confirmado»).`
    : enElNavegador
    ? `El navegador guardaría las páginas de la comunidad: lo que se retire seguiría a la vista para quien ya lo abrió. Avise.${porLasCookies === '' ? '' : ` Además:${porLasCookies}`}`
    : porLasCookies !== ''
      ? porLasCookies.trim()
      : `La memoria de ${String(LIMITES_DEL_REPARTIDOR.guardarComoMuchoS)} segundos no guarda: cada persona que lea haría trabajar a la función y a la base. Avise.`;
  return { visto: `${direccion}, pedida dos veces: ${faltas.join(', y ')}`, queHacer };
}

/**
 * robots.txt: le pide a los buscadores que no guarden la búsqueda y les da la
 * lista de páginas en la dirección de la comunidad, la misma que usó el
 * repartidor. Si da otra, el servicio guardó otro origen de la comunidad.
 */
export function revisarRobots(r: LoQueRespondio, origen: string, direccion: string): Falla | null {
  const lineas = (r.cuerpo ?? '').split(/\r?\n/).map((linea) => linea.trim());
  const sinBuscar = `Disallow: ${CAMINOS.buscar}`;
  const mapa = `Sitemap: ${origen}${CAMINOS.mapa}`;
  const faltan = [sinBuscar, mapa].filter((linea) => !lineas.includes(linea));
  if (r.status === 200 && faltan.length === 0) return null;
  const otroMapa = faltan.includes(mapa) ? lineas.find((linea) => linea.toLowerCase().startsWith('sitemap:')) : undefined;
  return {
    visto: `${direccion} respondió ${String(r.status)}${faltan.length === 0 ? '' : ` sin ${faltan.map((linea) => `«${linea}»`).join(' ni ')}`}${otroMapa === undefined ? '' : `: dice «${otroMapa}»`}`,
    queHacer: otroMapa === undefined
      ? 'robots.txt no les dice a los buscadores lo que debe. Avise.'
      : 'robots.txt les da a los buscadores otra dirección que la de la comunidad: el servicio guardó otra. Corra otra vez el paso 8.2.',
  };
}

/**
 * El aviso del freno, que sirven los archivos fijos desde su .html: si no sale
 * como página, el Worker no lo encuentra y quien lee vería el freno en JSON.
 */
export function revisarElAviso(r: LoQueRespondio, direccion: string): Falla | null {
  if (r.status === COMPROBACION.estadoDelAviso && esPagina(r)) return null;
  return {
    visto: `${direccion} respondió ${String(r.status)} con ${tipoQueTrae(r)}, y tenía que responder ${String(COMPROBACION.estadoDelAviso)} con una página (html)`,
    queHacer: 'El aviso «Hay mucha gente consultando» no está donde lo busca el Worker: cuando el freno corte, quien lee vería un código en vez del aviso. Avise.',
  };
}

/**
 * Lo que el Worker quita de lo que agrega Supabase a lo que responde la función
 * (esDeSupabase, la misma regla): el proyecto, la región, la versión y el número
 * de cada pedido. No puede salir en ninguna respuesta de la comunidad. Un
 * encabezado nuevo de Supabase que la regla no reconoce no lo quita el Worker ni
 * lo ve esta comprobación. Recibe todo lo que respondió la comunidad, también
 * cada intento de lo que se reintenta, con cómo se pidió, y dice en cuáles salió
 * y con qué nombres (una vez cada cosa), nunca con sus valores: el registro de
 * una corrida de este repositorio, que es público, lo lee cualquiera. Es solo un
 * aviso: laComunidadAnda no lo mira, así que no hace volver atrás (allí, por qué).
 */
export function revisarLoQueAgregaSupabase(respuestas: ReadonlyArray<readonly [string, LoQueRespondio]>): Falla | null {
  const conEso = respuestas
    .map(([como, r]) => [como, [...r.headers.keys()].filter(esDeSupabase)] as const)
    .filter(([, nombres]) => nombres.length > 0);
  if (conEso.length === 0) return null;
  return {
    visto: [...new Set(conEso.map(([como, nombres]) => `${como} trae ${nombres.join(', ')}`))].join('; '),
    queHacer: 'Las páginas de la comunidad dejan ver datos de Supabase que el Worker debería quitar, como detrás de qué proyecto está la función. ' +
      'Si acaba de publicar el repartidor, espere un minuto y compruebe otra vez: puede que todavía responda una versión anterior. Si sigue igual, avise.',
  };
}

/**
 * Las direcciones con que se publicó el Worker, de las variables de su
 * configuración (wrangler.json): son las que él atiende, y las que se piden.
 */
export function direccionesPublicadas(configuracion: unknown): { readonly panel: string; readonly comunidad: string | null } {
  const vars = typeof configuracion === 'object' && configuracion !== null ? (configuracion as { readonly vars?: unknown }).vars : undefined;
  const leer = (nombre: string): string | null => {
    const valor = typeof vars === 'object' && vars !== null ? (vars as Readonly<Record<string, unknown>>)[nombre] : undefined;
    return typeof valor === 'string' && esNombreDeDireccion(valor) ? valor : null;
  };
  const panel = leer(DEL_WORKER.panel);
  if (panel === null) throw new Error(`La configuración publicada no dice la dirección del panel (${DEL_WORKER.panel}): no hay qué comprobar. Revise el paso «Armar las páginas y la configuración».`);
  return { panel, comunidad: leer(DEL_WORKER.comunidad) };
}

/**
 * La dirección de la comunidad que se comprueba a mano (comprobar.ts
 * --comunidad), desde su origen, leído como lo lee el servicio.
 */
export function direccionDeLaComunidadParaComprobar(origen: string): string {
  const normal = normalizarOrigen(origen);
  const url = normal === null ? null : new URL(normal);
  if (url === null || url.port !== '' || !esNombreDeDireccion(url.hostname)) {
    throw new Error('Después de --comunidad va el origen de la comunidad, como https://comunidad.coddvisor.com: con https, sin ruta ni barra al final.');
  }
  return url.hostname;
}

/** Por qué no respondió un pedido, con su causa (en Node, fetch dice «fetch failed» y la causa va aparte). */
function motivo(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  return error.cause instanceof Error ? `${error.message}: ${error.cause.message}` : error.message;
}

export interface OpcionesDeComprobar {
  /** La configuración que se acaba de publicar (wrangler.json). */
  readonly configuracion: unknown;
  /** Cómo se pide una dirección. En el flujo, el fetch de Node. */
  readonly pedir?: (direccion: string, opciones: RequestInit) => Promise<Response>;
  /** Cómo se espera. */
  readonly dormir?: (ms: number) => Promise<void>;
  /** Lo que se escribe en el registro de la corrida. */
  readonly informar?: (mensaje: string) => void;
  /** La hora, en milésimas: hace nueva cada vez la dirección que no existe. */
  readonly ahora?: () => number;
}

const dormirDeVerdad = (ms: number): Promise<void> => new Promise((listo) => { setTimeout(listo, ms); });
const informarDeVerdad = (mensaje: string): void => { console.log(mensaje); };

/**
 * Pide una dirección como cualquiera desde afuera: sin seguir la redirección y
 * con su tope de espera. El cuerpo se suelta, salvo que se pida. Si no respondió,
 * lo dice.
 */
async function pedirSinSeguir(
  pedir: NonNullable<OpcionesDeComprobar['pedir']>, direccion: string, { metodo = 'GET', conCuerpo = false }: { readonly metodo?: string; readonly conCuerpo?: boolean } = {},
): Promise<LoQueRespondio | string> {
  let r: Response;
  try {
    r = await pedir(direccion, { method: metodo, redirect: 'manual', signal: AbortSignal.timeout(COMPROBACION.esperaPorRespuestaMs) });
  } catch (error) {
    return `${direccion} no respondió (${motivo(error)})`;
  }
  if (conCuerpo) {
    try {
      return { status: r.status, headers: r.headers, cuerpo: await r.text() };
    } catch (error) {
      return `${direccion} no terminó de responder (${motivo(error)})`;
    }
  }
  // Lo que importa está en el estado y los encabezados: el cuerpo se suelta.
  try {
    await r.body?.cancel();
  } catch {
    // Si no se puede soltar, se suelta solo al terminar el programa.
  }
  return { status: r.status, headers: r.headers };
}

/** Prueba hasta que pase o se acaben los intentos, con su espera entre uno y otro. null si pasó; si no, lo último que vio. */
async function hastaQuePase(
  que: string, probar: () => Promise<string | null>, dormir: (ms: number) => Promise<void>, informar: (mensaje: string) => void, intentos: number = COMPROBACION.intentos,
): Promise<string | null> {
  let visto: string | null = null;
  for (let intento = 1; intento <= intentos; intento += 1) {
    if (intento > 1) await dormir(COMPROBACION.esperaEntreIntentosMs);
    visto = await probar();
    if (visto === null) return null;
    informar(`${que}, intento ${String(intento)} de ${String(intentos)}: ${visto}.`);
  }
  return visto;
}

/** El veredicto de la comunidad: si pasó todo, y qué quiere decir, en una frase que no pide leer encabezados. */
export interface VeredictoDeLaComunidad {
  readonly lista: boolean;
  readonly veredicto: string;
}

/**
 * Las comprobaciones del paso 8.6 de la guía que no piden un navegador, en su
 * orden, como cualquiera desde afuera: la página (hasta que responda bien,
 * porque la versión nueva tarda en llegar), la portada del panel aislada, un HEAD a una
 * dirección nueva, la misma página otra vez (que salga de lo guardado),
 * robots.txt y el aviso del freno; y al final, sin pedir nada más, que nada de
 * lo que respondió traiga lo que el Worker quita de lo que agrega Supabase
 * (revisarLoQueAgregaSupabase). Escribe en el registro qué
 * salió bien (✔) y qué no (✘), y termina con un solo veredicto: o está lista, o
 * qué hacer con lo primero que salió mal. Si la dirección no responde nunca, no
 * sigue: todavía no está conectada. Nunca lanza.
 */
export async function comprobarLaComunidad({ comunidad, pedir = fetch, dormir = dormirDeVerdad, informar = informarDeVerdad, ahora = Date.now }: Omit<OpcionesDeComprobar, 'configuracion'> & { readonly comunidad: string }): Promise<VeredictoDeLaComunidad> {
  const origen = origenDe(comunidad);
  const pagina = `${origen}${COMPROBACION.paginaDeLaComunidad}`;
  const fallas: Falla[] = [];
  let pasaron = 0;
  const anotar = (que: string, falla: Falla | null): void => {
    if (falla === null) {
      pasaron += 1;
      informar(`✔ ${que}.`);
    } else {
      fallas.push(falla);
      informar(`✘ ${que}: ${falla.visto}.`);
    }
  };
  /** Todo lo que respondió la comunidad, también cada intento de lo que se reintenta, con cómo se pidió: ahí se busca lo que agrega Supabase. */
  const respondido: Array<readonly [string, LoQueRespondio]> = [];
  const revisar = async (que: string, direccion: string, revisarla: (r: LoQueRespondio) => Falla | null, opciones: { readonly metodo?: string; readonly conCuerpo?: boolean } = {}): Promise<void> => {
    const r = await pedirSinSeguir(pedir, direccion, opciones);
    if (typeof r !== 'string') respondido.push([opciones.metodo === undefined ? direccion : `un ${opciones.metodo} a ${direccion}`, r]);
    anotar(que, typeof r === 'string' ? { visto: r, queHacer: SE_CORTO } : revisarla(r));
  };
  informar(`Se comprueba la comunidad en ${origen}, como el paso 8.6 de la guía.`);

  const ultima: { respuesta: LoQueRespondio | string; falla: Falla | null } = { respuesta: '', falla: null };
  await hastaQuePase('La comunidad', async () => {
    ultima.respuesta = await pedirSinSeguir(pedir, pagina);
    if (typeof ultima.respuesta !== 'string') respondido.push([pagina, ultima.respuesta]);
    ultima.falla = typeof ultima.respuesta === 'string' ? { visto: ultima.respuesta, queHacer: SE_CORTO } : revisarLaPaginaDeLaComunidad(ultima.respuesta, pagina);
    return ultima.falla?.visto ?? null;
  }, dormir, informar);
  const primera = ultima.respuesta;
  if (typeof primera === 'string') {
    return {
      lista: false,
      veredicto: `La comunidad todavía no responde en ${origen}. Si todavía no agregó su dominio al Worker (paso 8.5), es lo esperado. ` +
        `Si ya lo agregó, compare primero esta dirección con la que agregó: si no son iguales, ${VARIABLES.origenDeLaComunidad} está mal escrita, ` +
        'y mientras tanto las pantallas del panel salen sin protección por la que agregó: siga el paso 8.6 para este caso, que empieza por quitar el dominio. ' +
        'Si son iguales, espere unos minutos, que el certificado tarda, y compruebe otra vez.',
    };
  }
  anotar(`${pagina} sale como página, con la seguridad de la comunidad`, ultima.falla);

  await revisar(`${PORTADA_DEL_PANEL} sale aislada por la dirección de la comunidad`, `${origen}${PORTADA_DEL_PANEL}`, (r) => revisarElAislamiento(r, `${origen}${PORTADA_DEL_PANEL}`));
  const nueva = `${origen}${COMPROBACION.laQueNoExiste}${String(ahora())}`;
  await revisar('Un HEAD a una dirección que no existe responde «Esta página no existe»', nueva, (r) => revisarLaQueNoExiste(r, nueva), { metodo: 'HEAD' });

  if (ultima.falla === null) {
    const guardada: { falla: Falla | null } = { falla: null };
    await hastaQuePase('Lo guardado', async () => {
      const segunda = await pedirSinSeguir(pedir, pagina);
      if (typeof segunda !== 'string') respondido.push([`${pagina} (pedida otra vez)`, segunda]);
      guardada.falla = typeof segunda === 'string' ? { visto: segunda, queHacer: SE_CORTO } : revisarLoGuardado(primera, segunda, pagina);
      return guardada.falla?.visto ?? null;
    }, dormir, informar, COMPROBACION.intentosDeLoGuardado);
    anotar(`${pagina}, pedida otra vez, sale de lo guardado, y el navegador no la guarda`, guardada.falla);
  } else {
    informar('– Lo guardado no se comprueba: la página no salió bien.');
  }

  const robots = `${origen}${CAMINOS.robots}`;
  await revisar(`${CAMINOS.robots} lleva la dirección de la comunidad`, robots, (r) => revisarRobots(r, origen, robots), { conCuerpo: true });
  const aviso = `${origen}${AVISOS_DE_LA_COMUNIDAD.demasiados}`;
  await revisar('El aviso del freno sale como página', aviso, (r) => revisarElAviso(r, aviso));
  anotar('Ninguna respuesta de la comunidad trae lo que agrega Supabase', revisarLoQueAgregaSupabase(respondido));

  // Lo que pide no seguir va primero; lo demás, en el orden del paso 8.6.
  const [primeraFalla] = [...fallas.filter((f) => f.urgente === true), ...fallas.filter((f) => f.urgente !== true)];
  if (primeraFalla === undefined) {
    return { lista: true, veredicto: `La comunidad está lista: pasó las ${String(pasaron)} comprobaciones del paso 8.6 en ${origen}. Falta solo lo que se mira en el navegador, en el mismo paso.` };
  }
  const mas = fallas.length - 1;
  const ademas = mas === 0 ? '' : ` Además, ${mas === 1 ? 'otra comprobación no salió bien' : `otras ${String(mas)} comprobaciones no salieron bien`}: arregle esto primero y compruebe otra vez.`;
  return { lista: false, veredicto: `La comunidad no está lista. ${primeraFalla.queHacer}${ademas}` };
}

/**
 * Comprueba lo publicado como cualquiera desde afuera, sin ningún secreto:
 * espera a que la versión nueva llegue, y prueba el panel hasta que responde
 * como el panel (la raíz, la portada y /api retirada). Si se acaban los intentos, lanza un error que dice qué vio y
 * qué hacer (LEEME.md, «Si el paso Comprobar termina en rojo»). Con la
 * comunidad, después la comprueba (comprobarLaComunidad) y devuelve su
 * veredicto, sin lanzar: su dirección se conecta aparte.
 */
export async function comprobarLoPublicado({ configuracion, pedir = fetch, dormir = dormirDeVerdad, informar = informarDeVerdad, ahora = Date.now }: OpcionesDeComprobar): Promise<{ readonly comunidad: VeredictoDeLaComunidad | null }> {
  const { panel, comunidad } = direccionesPublicadas(configuracion);
  const origen = origenDe(panel);
  const { visto: delPanel } = await esperarYProbarElPanel({ origen, pedir, dormir, informar });
  if (delPanel !== null) {
    throw new Error(
      `Después de ${String(COMPROBACION.intentos)} intentos, el panel no responde como el panel: ${delPanel}. El Worker nuevo ya está publicado. ` +
      'Si es la primera vez y todavía no agregó el dominio del panel (LEEME.md, paso 6), es lo esperado: agréguelo y publique otra vez. ' +
      `Si no, vuelva a la versión anterior en Cloudflare, revise ${VARIABLES.origenDelPanel} en base-real y publique otra vez (LEEME.md, «Si el paso Comprobar termina en rojo»). ` +
      'Si respondió 403, mire antes en Cloudflare, Security → Events, si le pidió a la máquina de GitHub que pruebe que es una persona: entonces el panel puede estar bien.');
  }
  informar(`El panel responde como el panel: ${origen}/ lleva a ${PORTADA_DEL_PANEL}, ${PORTADA_DEL_PANEL} sale como página, y ${COMPROBACION.apiDelPanel} responde ${String(API_RETIRADA.estado)} «${ERRORES.noDisponible}», sin llegar a la función.`);
  if (comunidad === null) return { comunidad: null };
  return { comunidad: await comprobarLaComunidad({ comunidad, pedir, dormir, informar, ahora }) };
}

/**
 * La versión que respondió no es la que se pidió con el encabezado: Cloudflare
 * no lo respetó (por ejemplo, en un dominio propio o en los archivos fijos, que
 * su documentación no nombra). Entonces la publicación no pasa al 100 % por lo
 * que vio: publica directo y comprueba (publicarEnDosPasos).
 */
export class OtraVersion extends Error {}

/** Lo que lleva el encabezado que pide una versión: «<Worker>="<versión>"», un diccionario de los encabezados estructurados. */
export const pedidoDeVersion = (worker: string, version: string): string => `${worker}="${version}"`;

/** El nombre del Worker publicado, de su configuración. */
function nombreDelWorker(configuracion: unknown): string {
  const nombre = typeof configuracion === 'object' && configuracion !== null ? (configuracion as { readonly name?: unknown }).name : undefined;
  return typeof nombre === 'string' && nombre !== '' ? nombre : DESPLIEGUE.nombre;
}

type Pedir = NonNullable<OpcionesDeComprobar['pedir']>;

/** Pide como `pedir`, con el encabezado que pide una versión. */
const pidiendoLaVersion = (pedir: Pedir, encabezado: string): Pedir => (direccion, opciones) => {
  const encabezados = new Headers(opciones.headers);
  encabezados.set(ENCABEZADOS.pedirVersion, encabezado);
  return pedir(direccion, { ...opciones, headers: encabezados });
};

/** Lo que el registro dice de la versión que se prueba: pedida con el encabezado que la elige, o solo esperada. */
const comoSeLaPide = (version: string | undefined, preguntando: boolean): string => {
  if (version === undefined) return '';
  return preguntando ? `, y se espera que responda la versión ${version}, sin elegirla` : `, pidiendo la versión ${version} con el encabezado ${ENCABEZADOS.pedirVersion}`;
};

/**
 * Espera a que lo publicado llegue a Cloudflare, y prueba el panel hasta que
 * responde como el panel (la raíz, la portada y /api retirada), como cualquiera
 * desde afuera. Con `version`, además la raíz, que la responde el Worker, tiene
 * que decir que respondió esa versión: se mira después de ver que responde bien,
 * así una versión rota nunca pasa por «otra versión». Devuelve lo último que vio
 * (null si respondió bien) y si eso fue otra versión.
 */
async function esperarYProbarElPanel({ origen, pedir, dormir, informar, version, preguntando = false, sinEsperar = false, intentos = COMPROBACION.intentos }: {
  readonly origen: string; readonly pedir: Pedir; readonly dormir: (ms: number) => Promise<void>; readonly informar: (mensaje: string) => void; readonly version?: string;
  /** Con `version`: `pedir` no la elige, solo pregunta cuál responde. Cambia lo que se dice en el registro. */
  readonly preguntando?: boolean;
  /** Sin la espera de antes: para la versión que ya estaba en línea. */
  readonly sinEsperar?: boolean;
  readonly intentos?: number;
}): Promise<{ readonly visto: string | null; readonly otraVersion: boolean }> {
  if (!sinEsperar) {
    informar(`Se esperan ${String(COMPROBACION.esperaAntesDeEmpezarMs / 1000)} segundos a que la versión nueva llegue a Cloudflare, y se prueba ${origen}${comoSeLaPide(version, preguntando)}.`);
    await dormir(COMPROBACION.esperaAntesDeEmpezarMs);
  }
  // «Otra versión» solo si la pedida nunca respondió mal: una versión que en algún
  // intento respondió y anduvo mal no pasa por «otra versión» porque el último
  // intento lo haya respondido otra.
  let otraVersion = false;
  let laPedidaRespondioMal = false;
  const visto = await hastaQuePase(version === undefined ? 'El panel' : `El panel con la versión ${version}`, async () => {
    otraVersion = false;
    const raiz = await pedirSinSeguir(pedir, `${origen}/`);
    if (typeof raiz === 'string') return raiz;
    const respondio = raiz.headers.get(ENCABEZADOS.version);
    const esLaPedida = version !== undefined && respondio === version;
    const mal = revisarLaRaiz(raiz, origen);
    if (mal !== null) {
      if (esLaPedida) laPedidaRespondioMal = true;
      return mal;
    }
    if (version !== undefined && !esLaPedida) {
      otraVersion = true;
      return `${origen}/ respondió ${respondio === null ? 'sin decir qué versión es' : `con la versión ${respondio}`}, y se pidió la ${version}`;
    }
    const portada = await pedirSinSeguir(pedir, `${origen}${PORTADA_DEL_PANEL}`);
    const malPortada = typeof portada === 'string' ? portada : revisarLaPortada(portada, origen);
    const api = malPortada === null ? await pedirSinSeguir(pedir, `${origen}${COMPROBACION.apiDelPanel}`, { conCuerpo: true }) : null;
    const malApi = api === null ? malPortada : typeof api === 'string' ? api : revisarLaApiDelPanel(api, origen);
    if (malApi !== null && esLaPedida) laPedidaRespondioMal = true;
    return malApi;
  }, dormir, informar, intentos);
  return { visto, otraVersion: visto !== null && otraVersion && !laPedidaRespondioMal };
}

/** Si respondió 403, la pista de siempre: Cloudflare puede haberle pedido a la máquina de GitHub que pruebe que es una persona. */
export function pistaDelDesafio(visto: string): string {
  return /\b403\b/.test(visto) ? ' Si respondió 403, mire en Cloudflare, Security → Events, si le pidió a la máquina de GitHub que pruebe que es una persona: entonces el panel puede estar bien.' : '';
}

/**
 * Cómo anda el panel con la versión en línea, sin el encabezado y sin la espera
 * de antes: null si responde como el panel; si no, lo que vio. Lo mira la
 * publicación antes de tocar nada: si ya no andaba, no se vuelve a esa versión.
 */
export async function elPanelAnda({ configuracion, pedir = fetch, dormir = dormirDeVerdad, informar = informarDeVerdad }: Omit<OpcionesDeComprobar, 'ahora'>): Promise<string | null> {
  const { visto } = await esperarYProbarElPanel({ origen: origenDe(direccionesPublicadas(configuracion).panel), pedir, dormir, informar, sinEsperar: true, intentos: COMPROBACION.intentosDeLoGuardado });
  return visto;
}

/**
 * Si la página de la comunidad sale como debe (revisarLaPaginaDeLaComunidad): con
 * `version`, exigiendo que responda esa, eligiéndola con el encabezado de
 * Cloudflare (con el 0 %) o solo preguntando cuál responde (con el 100 %). null
 * si no hay comunidad.
 *
 * Lo que agrega Supabase no cuenta aquí, a propósito: lo mira «Comprobar»
 * (revisarLoQueAgregaSupabase), como un aviso, y no hace retirar ni volver
 * atrás. Lo que sale no es un secreto ni un dato personal: la función exige su
 * propio secreto. Un Worker que deja de quitarlo no llega a publicarse: lo atrapan
 * antes de unir sus pruebas y las de «Comprobar», con un Supabase de prueba que
 * lo agrega. Lo que queda por ver después de publicar es sobre todo una versión
 * anterior que todavía responde, y volver atrás no lo arregla. Y retirar o volver
 * atrás detiene toda la versión nueva, con lo demás que traiga.
 */
export async function laComunidadAnda({ configuracion, version, eligiendola = false, intentos = COMPROBACION.intentosDeLoGuardado, pedir = fetch, dormir = dormirDeVerdad, informar = informarDeVerdad }: Omit<OpcionesDeComprobar, 'ahora'> & {
  readonly version?: string; readonly eligiendola?: boolean; readonly intentos?: number;
}): Promise<boolean | null> {
  const { comunidad } = direccionesPublicadas(configuracion);
  if (comunidad === null) return null;
  const pagina = `${origenDe(comunidad)}${COMPROBACION.paginaDeLaComunidad}`;
  const conEsa = version === undefined ? pedir : eligiendola ? pidiendoLaVersion(pedir, pedidoDeVersion(nombreDelWorker(configuracion), version)) : preguntandoLaVersion(pedir);
  const visto = await hastaQuePase(version === undefined ? 'La comunidad con la versión en línea' : `La comunidad con la versión ${version}`, async () => {
    const r = await pedirSinSeguir(conEsa, pagina);
    if (typeof r === 'string') return r;
    const falla = revisarLaPaginaDeLaComunidad(r, pagina);
    if (falla !== null) return falla.visto;
    return version === undefined || r.headers.get(ENCABEZADOS.version) === version ? null : `${pagina} respondió bien, pero no la versión ${version}`;
  }, dormir, informar, intentos);
  return visto === null;
}

/** Pide como `pedir`, preguntándole al Worker qué versión responde, sin elegirla (ENCABEZADOS.preguntarVersion). */
const preguntandoLaVersion = (pedir: Pedir): Pedir => (direccion, opciones) => {
  const encabezados = new Headers(opciones.headers);
  encabezados.set(ENCABEZADOS.preguntarVersion, 'si');
  return pedir(direccion, { ...opciones, headers: encabezados });
};

/**
 * Comprueba el panel publicado, sin ningún secreto y sin la comunidad: lanza si
 * no responde como el panel. Con `version`, sin elegirla: le pregunta al Worker
 * cuál responde, y exige que responda ella, como a cualquiera que no pide nada.
 * Mientras el reparto llega a todo Cloudflare puede responder la anterior; si al
 * final sigue respondiendo otra, falla. Lo usa la publicación en dos pasos
 * después del 100 %, para volver sola a la anterior si falla.
 */
export async function comprobarElPanel({ configuracion, version, pedir = fetch, dormir = dormirDeVerdad, informar = informarDeVerdad }: Omit<OpcionesDeComprobar, 'ahora'> & { readonly version?: string }): Promise<void> {
  const conLaVersion = version === undefined ? pedir : preguntandoLaVersion(pedir);
  const { visto } = await esperarYProbarElPanel({ origen: origenDe(direccionesPublicadas(configuracion).panel), pedir: conLaVersion, dormir, informar, ...(version === undefined ? {} : { version, preguntando: true }) });
  if (visto !== null) throw new Error(`Después de ${String(COMPROBACION.intentos)} intentos, el panel no responde como el panel: ${visto}.`);
}

/**
 * La prueba de una versión que está en línea con el 0 % de las visitas, pidiéndola
 * con el encabezado de Cloudflare (ENCABEZADOS.pedirVersion), sin ningún secreto:
 *   - el panel tiene que responder como el panel, y la raíz decir que respondió
 *     esa versión. Si responde bien pero otra versión, lanza OtraVersion. Si
 *     responde mal, lanza; si con la versión en línea tampoco andaba
 *     (panelAndaba), lo dice: puede que no sea culpa de la nueva, pero no pasa
 *     (decisión 2 del plan: si no responde bien, se retira);
 *   - con la comunidad, su página no puede andar peor que con la versión en línea
 *     (comunidadAndaba; sin decirlo, se mira ahora). Si con la en línea tampoco
 *     anda (la función no arranca, la dirección no está conectada), no se compara.
 *     Con comunidadAndaba null no se prueba: con un secreto nuevo que Supabase
 *     todavía no tiene, la función rechaza a la versión nueva.
 */
export async function comprobarLaVersion({ configuracion, version, panelAndaba = true, comunidadAndaba, pedir = fetch, dormir = dormirDeVerdad, informar = informarDeVerdad }: Omit<OpcionesDeComprobar, 'ahora'> & {
  readonly version: string; readonly panelAndaba?: boolean; readonly comunidadAndaba?: boolean | null;
}): Promise<void> {
  const { panel, comunidad } = direccionesPublicadas(configuracion);
  const conLaNueva = pidiendoLaVersion(pedir, pedidoDeVersion(nombreDelWorker(configuracion), version));
  const { visto, otraVersion } = await esperarYProbarElPanel({ origen: origenDe(panel), pedir: conLaNueva, dormir, informar, version });
  if (otraVersion) throw new OtraVersion(visto ?? '');
  if (visto !== null) {
    const tampoco = panelAndaba ? '' : ' Con la versión en línea el panel tampoco andaba al empezar: puede que no sea culpa de la nueva.';
    throw new Error(`Después de ${String(COMPROBACION.intentos)} intentos, el panel no responde como el panel con la versión nueva: ${visto}.${tampoco}`);
  }
  if (comunidad === null) return;
  const andaba = comunidadAndaba === undefined ? await laComunidadAnda({ configuracion, pedir, dormir, informar }) : comunidadAndaba;
  if (andaba === null) {
    informar('La comunidad no se prueba con el 0 %: con un secreto nuevo que Supabase todavía no tiene, la función rechaza a la versión nueva hasta el paso siguiente.');
    return;
  }
  if (!andaba) {
    informar('La comunidad tampoco respondía como debe con la versión en línea: no es culpa de la nueva, y no se la compara.');
    return;
  }
  if (!(await laComunidadAnda({ configuracion, version, eligiendola: true, intentos: COMPROBACION.intentos, pedir, dormir, informar }))) {
    throw new Error('La comunidad responde como debe con la versión en línea y no con la nueva.');
  }
  informar(`La comunidad responde como debe con la versión ${version}.`);
}

/**
 * Una línea que GitHub muestra en el resumen de la corrida sin hacerla fallar:
 * una nota (notice) o un aviso (warning), con su título. GitHub corta el mensaje
 * en un salto de línea y lee «%» como el comienzo de un código: se escriben con
 * su código (docs.github.com, «Workflow commands for GitHub Actions»).
 */
export function anotacionDeGitHub(tipo: 'notice' | 'warning', titulo: string, texto: string): string {
  const escapar = (t: string): string => t.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  return `::${tipo} title=${escapar(titulo).replace(/:/g, '%3A').replace(/,/g, '%2C')}::${escapar(texto)}`;
}
