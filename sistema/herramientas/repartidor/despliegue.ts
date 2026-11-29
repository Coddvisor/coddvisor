// El despliegue del repartidor (el Worker de Cloudflare de app.coddvisor.com y,
// cuando se abra, de comunidad.coddvisor.com): arma lo que Cloudflare recibe y lo
// publica con Wrangler. Lo corre solo el flujo «Desplegar el repartidor» de
// GitHub Actions, desde main y con la aprobación del fundador
// (donde-corre-el-sistema.md, decisión 8). La guía está en LEEME.md, en esta
// misma carpeta.
//
// Dos partes:
//   - armarElDespliegue: copia las páginas de la oficina, con solo lo que ellas
//     usan de diseno/ y marca/, arma los avisos fijos de la comunidad (si hay
//     comunidad), escribe _headers y la configuración de Wrangler (wrangler.json)
//     con los frenos y las variables del Worker. Ya no escribe _redirects: la
//     raíz corre el Worker, y Cloudflare no aplica _redirects a lo que él responde
//     (developers.cloudflare.com/workers/static-assets/redirects/).
//   - desplegar: publica con Wrangler. Con «nuevo», antes genera el secreto que
//     comparten el Worker y la función del servicio y lo guarda en los dos lados,
//     sin escribirlo nunca en el registro ni en el repositorio.

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ARCHIVOS_DE_LA_COMUNIDAD, AVISOS_DE_LA_COMUNIDAD, esNombreDeDireccion, FRENOS, OFICINA_FUERA_DE_SU_DIRECCION, SEGURIDAD_DE_LAS_PAGINAS, SOLO_CON_CIFRADO,
  VARIABLES as DEL_WORKER,
} from '../../aplicaciones/repartidor/publico.ts';
// Los avisos de la comunidad se arman con la página de «algo falló» del servicio,
// para que lleven su mismo marco; y el origen del panel y el del sitio son las
// mismas variables que lee el servicio.
import { paginaDeError } from '../../aplicaciones/servicio/comunidad/paginas.ts';
import { IDIOMA, TEXTOS, type Textos } from '../../aplicaciones/servicio/comunidad/textos.ts';
import { VARIABLES as DEL_SERVICIO, VARIABLES_DE_LA_COMUNIDAD } from '../../aplicaciones/servicio/configuracion.ts';
// La dirección de la función y la forma del proyecto y de la región salen del
// mismo lugar que usa «Desplegar el servicio» para comprobarla.
import { DEL_ENTORNO, direccionDeLaFuncion, FORMA_DE_LA_REGION, FORMA_DEL_PROYECTO } from '../desplegar/supabase.ts';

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
   * La dirección de la comunidad (no es secreto), con el mismo nombre que la
   * variable del Worker. Opcional: sin ella, el Worker atiende solo el panel.
   */
  direccionDeLaComunidad: DEL_WORKER.comunidad,
  /**
   * El origen del sitio (https://www.coddvisor.com, no es secreto): el mismo que
   * lee el servicio. Con la comunidad, el pie de sus avisos lleva ahí (el libro de
   * reclamaciones, la privacidad y las guías).
   */
  origenDelSitio: VARIABLES_DE_LA_COMUNIDAD.sitio,
} as const;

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
} as const;

/** Lo que entra en las páginas: qué carpeta del repositorio va a qué camino. */
export const CARPETAS: ReadonlyArray<{ readonly desde: string; readonly hacia: string; readonly recursiva: boolean }> = [
  { desde: 'aplicaciones/oficina', hacia: '', recursiva: true },
  { desde: 'diseno', hacia: 'diseno', recursiva: true },
  { desde: '../marca', hacia: 'marca', recursiva: false },
  { desde: '../marca/logo', hacia: 'marca/logo', recursiva: false },
];

/** Los tipos de archivo que se publican, los mismos que sirve el modo de prueba local. */
export const EXTENSIONES: ReadonlySet<string> = new Set(['.html', '.css', '.js', '.json', '.svg', '.png']);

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

/** El origen del sitio (CODDVISOR_SITIO_ORIGEN, el mismo que lee el servicio), o null si no viene. */
export function revisarSitio(origen: string | null): string | null {
  if (origen === null || origen.trim() === '') return null;
  if (origenSeguro(origen.trim()) === null) throw new Error(`${VARIABLES.origenDelSitio} no es solo un origen https (https://www.ejemplo.test), sin ruta ni barra final.`);
  return origen.trim();
}

/**
 * La dirección de la comunidad, si viene: tiene que ser el nombre de una
 * dirección, y no la del panel ni la del sitio. Si dijera la del panel (copiada
 * del paso de al lado de la guía), el panel entero dejaría de andar.
 */
export function revisarComunidad(direccion: string | null, otras: { readonly panel?: string; readonly sitio?: string | null } = {}): string | null {
  if (direccion === null || direccion.trim() === '') return null;
  const nombre = direccion.trim();
  if (!esNombreDeDireccion(nombre)) throw new Error(`${VARIABLES.direccionDeLaComunidad} no es el nombre de una dirección (comunidad.ejemplo.test).`);
  if (nombre === otras.panel) throw new Error(`${VARIABLES.direccionDeLaComunidad} es la misma dirección del panel (${VARIABLES.origenDelPanel}): la comunidad va en la suya.`);
  if (otras.sitio !== undefined && otras.sitio !== null && nombre === new URL(otras.sitio).hostname) {
    throw new Error(`${VARIABLES.direccionDeLaComunidad} es la misma dirección del sitio (${VARIABLES.origenDelSitio}): la comunidad va en la suya.`);
  }
  return nombre;
}

/**
 * Los avisos fijos de la comunidad (AVISOS_DE_LA_COMUNIDAD), armados con la
 * página de «algo falló» del servicio (paginaDeError): así llevan su mismo marco
 * (la cabecera, el pie del sitio con el libro de reclamaciones, la barra), sus
 * estilos y el pedido a Google de que no la guarde. El de «interno» es esa
 * misma página. El de «demasiados» cambia sus tres textos por los del repartidor
 * en el catálogo: así dice qué pasó y qué hacer (EX-04).
 */
export function avisosDeLaComunidad({ catalogo, origen, sitio }: { catalogo: Readonly<Record<string, string>>; origen: string; sitio: string }): ReadonlyArray<{ readonly camino: string; readonly html: string }> {
  const texto = (clave: string): string => {
    const valor = catalogo[clave];
    if (valor === undefined) throw new Error(`Falta el texto ${clave} en ${CATALOGO.archivo}.`);
    return valor;
  };
  const contexto = (textos: Textos) => ({ textos, idioma: IDIOMA, ahoraMs: 0, origen, sitio });
  const demasiados: Textos = {
    ...TEXTOS,
    'comunidad.error.titulo-de-la-pagina': texto(`${CATALOGO.prefijo}demasiados.titulo-de-la-pagina`),
    'comunidad.error.titulo': texto(`${CATALOGO.prefijo}demasiados.titulo`),
    'comunidad.error.texto': texto(`${CATALOGO.prefijo}demasiados.texto`),
  };
  return [
    { camino: AVISOS_DE_LA_COMUNIDAD.demasiados, html: paginaDeError(contexto(demasiados)).seguro },
    { camino: AVISOS_DE_LA_COMUNIDAD.interno, html: paginaDeError(contexto(TEXTOS)).seguro },
  ];
}

/** Las direcciones del despliegue, como llegan del entorno «base-real». */
export interface DireccionesDelDespliegue {
  /** El origen del panel (CODDVISOR_ORIGEN). */
  readonly panel: string;
  /** La dirección de la comunidad, solo cuando se abre (CODDVISOR_COMUNIDAD_DIRECCION). */
  readonly comunidad?: string | null;
  /** El origen del sitio (CODDVISOR_SITIO_ORIGEN). Con la comunidad, hace falta. */
  readonly sitio?: string | null;
}

/**
 * Revisa las direcciones juntas: el nombre del panel (sale de su origen), el de
 * la comunidad, que no puede ser ninguna de las otras dos, y el origen del
 * sitio, que con la comunidad hace falta para el pie de sus avisos.
 */
export function revisarDirecciones({ panel, comunidad = null, sitio = null }: DireccionesDelDespliegue): { readonly panel: string; readonly comunidad: string | null; readonly sitio: string | null } {
  const nombreDelPanel = revisarPanel(panel);
  const origenDelSitio = revisarSitio(sitio);
  const direccionDeLaComunidad = revisarComunidad(comunidad, { panel: nombreDelPanel, sitio: origenDelSitio });
  if (direccionDeLaComunidad !== null && origenDelSitio === null) {
    throw new Error(`Con ${VARIABLES.direccionDeLaComunidad}, falta ${VARIABLES.origenDelSitio}: el pie de los avisos de la comunidad lleva al sitio.`);
  }
  return { panel: nombreDelPanel, comunidad: direccionDeLaComunidad, sitio: origenDelSitio };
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
export function configuracionDeWrangler({ sistema, paginas, proyecto, region, carpetasFijas = [], ...direcciones }: { sistema: string; paginas: string; proyecto: string; region: string; carpetasFijas?: readonly string[] } & DireccionesDelDespliegue): Record<string, unknown> {
  const { panel, comunidad } = revisarDirecciones(direcciones);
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
      run_worker_first: ['/*', ...[...carpetasFijas].sort().map((c) => `!/${c}/*`)],
      html_handling: 'auto-trailing-slash',
      not_found_handling: 'none',
    },
    ratelimits: Object.values(FRENOS).map((f) => ({
      name: f.binding,
      namespace_id: f.espacio,
      simple: { limit: f.pedidos, period: f.periodoS },
    })),
    vars: {
      [DEL_WORKER.funcion]: direccionDeLaFuncion(revisarProyecto(proyecto)),
      [DEL_WORKER.region]: revisarRegion(region),
      [DEL_WORKER.panel]: panel,
      ...(comunidad === null ? {} : { [DEL_WORKER.comunidad]: comunidad }),
    },
  };
}

/**
 * Arma en `salida` las páginas (salida/paginas) y la configuración
 * (salida/wrangler.json). Con la comunidad, también sus avisos fijos, entre sus
 * archivos (AVISOS_DE_LA_COMUNIDAD): ninguno pisa un archivo del repositorio.
 */
export async function armarElDespliegue({ sistema = SISTEMA, salida, proyecto, region, ...entrada }: { sistema?: string; salida: string; proyecto: string; region: string } & DireccionesDelDespliegue): Promise<{ configuracion: string; paginas: string; archivos: string[] }> {
  const direcciones = revisarDirecciones(entrada);
  const paginas = path.join(salida, 'paginas');
  await rm(paginas, { recursive: true, force: true });
  const archivos: string[] = [];
  for (const c of CARPETAS) {
    const filtro = c.desde.startsWith('../marca') ? DE_LA_MARCA : (): boolean => true;
    archivos.push(...await copiarCarpeta(path.join(sistema, c.desde), path.join(paginas, c.hacia), c.recursiva, filtro));
  }
  if (direcciones.comunidad !== null && direcciones.sitio !== null) {
    const catalogo = JSON.parse(await readFile(path.join(sistema, CATALOGO.archivo), 'utf8')) as Record<string, string>;
    for (const aviso of avisosDeLaComunidad({ catalogo, origen: `https://${direcciones.comunidad}`, sitio: direcciones.sitio })) {
      const archivo = path.join(paginas, `${aviso.camino}.html`);
      if (existsSync(archivo)) throw new Error(`${path.relative(paginas, archivo)} ya está entre las páginas: el aviso de la comunidad no lo pisa.`);
      await mkdir(path.dirname(archivo), { recursive: true });
      await writeFile(archivo, aviso.html);
      archivos.push(archivo);
    }
  }
  // Las carpetas de primer nivel de lo armado: las que sirven los archivos fijos sin el Worker.
  const carpetasFijas = (await readdir(paginas, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
  await writeFile(path.join(paginas, '_headers'), textoDeLosEncabezados(direcciones.comunidad, carpetasFijas));
  const configuracion = path.join(salida, 'wrangler.json');
  await writeFile(configuracion, `${JSON.stringify(configuracionDeWrangler({ sistema, paginas, proyecto, region, carpetasFijas, ...entrada }), null, 2)}\n`);
  return { configuracion, paginas, archivos: archivos.map((a) => path.relative(paginas, a).split(path.sep).join('/')) };
}

// ---------- Publicar ----------

export type Modo = 'conservar' | 'nuevo';

export interface Programa {
  /** Corre un programa y devuelve su código de salida y lo que dijo por el error. Nunca recibe un secreto en los argumentos. */
  (programa: string, argumentos: readonly string[], entorno: Readonly<Record<string, string>>): { status: number | null; stderr: string };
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

export const correrDeVerdad: Programa = (programa, argumentos, entorno) => {
  const r = spawnSync(programa, argumentos, { env: entorno, encoding: 'utf8', stdio: ['ignore', 'inherit', 'pipe'], timeout: DESPLIEGUE.esperaPorUnProgramaMs });
  if (r.error) return { status: null, stderr: r.error.message };
  return { status: r.status, stderr: r.stderr };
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
  const { modo, configuracion, wrangler, entorno } = opciones;
  const correr = opciones.correr ?? correrDeVerdad;
  const informar = opciones.informar ?? ((m: string): void => { console.log(m); });
  const proyecto = revisarProyecto(opciones.proyecto);
  if (modo !== 'conservar' && modo !== 'nuevo') throw new Error('El secreto se «conserva» o se pide «nuevo».');
  exigir(entorno, VARIABLES.tokenDeCloudflare, 'el token de Cloudflare (LEEME.md, paso 2)');
  exigir(entorno, VARIABLES.cuentaDeCloudflare, 'la cuenta de Cloudflare (LEEME.md, paso 3)');
  if (modo === 'nuevo') exigir(entorno, VARIABLES.tokenDeSupabase, 'el token de Supabase que queda guardado en base-real (LEEME.md, paso 4; cómo se renueva: herramientas/desplegar/LEEME.md, «Los tokens que quedan guardados»)');

  // Wrangler no ve el token de Supabase, ni la CLI de Supabase el de Cloudflare.
  const paraWrangler = { ...entornoSin(entorno, [VARIABLES.tokenDeSupabase]), WRANGLER_SEND_METRICS: 'false' };
  const paraSupabase = entornoSin(entorno, [VARIABLES.tokenDeCloudflare]);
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
