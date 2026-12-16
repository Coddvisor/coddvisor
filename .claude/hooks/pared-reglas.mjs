// Las reglas de la primera pared: lo que una sesión de Claude Code no puede
// hacer sola en Coddvisor (decisión 1 de arquitectura/propuestas/desarrollo-aumentado.md).
// Las corre .claude/hooks/pared.mjs antes de cada orden de la terminal (Bash),
// del monitor (Monitor), de cada herramienta que escribe un archivo (Edit,
// Write, NotebookEdit) y de cada herramienta de un conector (mcp__...).
//
// Contrato (lo que promete y lo que asume):
//   - Niega, con el camino correcto, lo que es de un administrador del
//     repositorio y no de una sesión (unir, aprobar, cambiar la protección o la
//     configuración de GitHub) y lo que llega a una base o a un proyecto que no
//     está en esta computadora.
//   - De un conector deja pasar solo lo que lee (list_, get_, search_, find_,
//     read_). Lo demás se niega, también lo de un conector que se sume mañana.
//     Aplicar una migración o subir una función pide confirmación mientras la
//     base del sitio no tenga su camino por GitHub (decisión 2).
//   - REA, el servidor de análisis que registra .mcp.json, corre en esta
//     computadora y no llega a una base ni compra: queda abierto, salvo las
//     herramientas que el propio REA marca como destructivas en la versión
//     fijada (hooks/rea.json), que se preguntan, y las que reciben una ruta de
//     la pared, que también se preguntan.
//   - Se cuida sola: pregunta antes de cambiar los archivos que deciden qué
//     puede hacer cada sesión o qué corre solo (la pared de la copia
//     principal y su .mcp.json, de donde los lee cada sesión de la app; los
//     ajustes, ganchos y complementos de Claude Code de esta computadora; los
//     ganchos y la configuración de git), antes de cambiar con git lo que
//     tiene la copia principal y antes de abrir otra sesión de Claude Code o
//     una de la app fuera del proyecto. Niega abrir otra sesión sin la pared.
//   - Lee las rutas como la terminal: ~, $HOME, las variables de la misma
//     orden, comodines, llaves y enlaces. Lo que no puede resolver y se parece
//     a un archivo de la pared, lo pregunta.
//   - Lo que no puede saber (una orden, una rama o una dirección que sale de una
//     variable o de otra orden) lo niega cuando podría ser algo de lo de arriba.
//   - Nunca aprueba: lo que deja pasar sigue sujeto a las reglas de permiso y
//     al modo de la sesión.
//   - Es una red, no un muro: una orden se puede disfrazar. El muro es la
//     segunda pared, en GitHub, con una cuenta propia para las sesiones.
//   - Asume la entrada de PreToolUse de Claude Code. Lo que no sabe leer, lo niega.
//
// Para cambiar lo que niega: aquí y en sistema/herramientas/pared.test.mjs, en
// la misma solicitud, y la aprueba un administrador del repositorio
// (arquitectura/bases/06-antes-de-unir.md, «Quién aprueba»).

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

import { DESCONOCIDO, OrdenIlegible, leerOrden } from './leer-orden.mjs';

// La rama que solo cambia cuando un administrador une una solicitud.
const RAMAS_PROTEGIDAS = new Set(['main']);

// Lo publicado de Coddvisor: se lee desde la terminal, pero no se le escribe.
// Desde el 2-dic-2026 www.coddvisor.com apunta a coddvisor-web.pages.dev, el proyecto de Pages de
// Coddvisor/web (arquitectura/propuestas/sitio-en-su-repositorio.md). coddvisor.pages.dev es el
// proyecto viejo: sigue publicado hasta que se borre.
const DOMINIOS_PUBLICADOS = ['coddvisor.com', 'coddvisor-web.pages.dev', 'coddvisor.pages.dev'];

const M = {
  unir: 'unir una solicitud es de un administrador del repositorio, no de una sesión. Deje la solicitud lista, con la plantilla llena, y avise que está lista para revisar.',
  aprobar: 'aprobar una solicitud es de un administrador del repositorio, no de una sesión. Si revisó el cambio, deje su revisión como comentario (gh pr review --comment).',
  ghApi: 'por «gh api» una sesión solo escribe comentarios, respuestas y revisiones que no aprueban, y abre y describe su propia solicitud. Unir, aprobar corridas, cambiar la protección de main o la configuración del repositorio es de un administrador del repositorio. Por REST, que anda también en la nube: para abrir la solicitud, gh api repos/{owner}/{repo}/pulls -f head=<su-rama> -f base=main -f title="…" -F body=@cuerpo.md -F draft=true; para su título o su descripción, gh api -X PATCH repos/{owner}/{repo}/pulls/<n> -f title="…" -F body=@cuerpo.md; para comentar, gh api repos/{owner}/{repo}/issues/<n>/comments -F body=@comentario.md.',
  solicitudBorrador: 'una sesión abre su solicitud en borrador: agregue -F draft=true (con -F, para que llegue como sí o no y no como texto). Así nadie la une antes de que esté lista.',
  solicitudAlAbrir: 'al abrir una solicitud, una sesión solo da head, base, title, body y draft=true. Convertir un issue en solicitud o cambiar quién puede editarla lo hace una persona.',
  solicitudAlCambiar: 'una sesión solo cambia el título y la descripción de una solicitud (title y body). Cerrarla, reabrirla o cambiar su base es de un administrador del repositorio.',
  solicitudSinVer: 'la pared no ve qué campos lleva esta solicitud: salen de un archivo (--input), de una variable, de otra orden o de la dirección (?...). Escriba cada campo en la orden con -f o -F; el texto largo, en un archivo de su copia de trabajo: -F body=@cuerpo.md.',
  solicitudRama: 'una sesión abre solicitudes solo desde su propia rama, escrita en la orden: -f head=claude/<su-rama>. Desde otra rama o desde una copia ajena (usuario:rama) la abre una persona.',
  solicitudArchivo: (ruta) => `«${ruta}» no se puede publicar en una solicitud: el repositorio es público, y ese archivo está fuera de su copia de trabajo, dentro de .git, es un enlace hacia afuera, llega por la tubería o es de los que el repositorio ignora (.env, *.local.md), donde van las llaves. Escriba el texto en un archivo de su copia de trabajo y páselo con -F body=@cuerpo.md.`,
  ghDesconocido: 'la pared no sabe qué hace esta orden de gh: una parte sale de una variable, de otra orden o de xargs, trae una bandera que no conoce, una cabecera que cambia el método o una segunda dirección. Escriba la orden completa, con la dirección y los números a la vista (pulls/101, no pulls/$N).',
  graphqlSinVer: "la pared no ve qué hace esta consulta de GraphQL. Escríbala en -f query='...' para que se pueda revisar.",
  revisionPorTuberia: 'la pared no ve la revisión que entra por la tubería (--input -), y una revisión puede aprobar. Escriba los campos con -f (event=COMMENT) o use gh pr review --comment.',
  flujos: 'lanzar, encender o apagar un flujo de GitHub cambia lo que corre solo: despliegues, migraciones y revisiones. Lo hace un administrador del repositorio; los flujos de main arrancan solos al unir.',
  corridas: 'borrar una corrida borra el registro de lo que se hizo.',
  secretos: 'los secretos y las variables de GitHub los maneja un administrador del repositorio.',
  repositorio: 'la configuración del repositorio (nombre, visibilidad, llaves, borrarlo) es de un administrador del repositorio.',
  cuenta: 'la sesión de GitHub de esta computadora la maneja la persona que trabaja en ella. Para ver con qué cuenta se trabaja: gh auth status.',
  verLlave: 'mostrar la llave de GitHub de esta computadora la deja escrita en la conversación. Para ver con qué cuenta se trabaja: gh auth status, sin --show-token.',
  alias: 'un alias de gh puede esconder una orden que la pared niega. Escriba la orden completa.',
  subirAMain: 'nadie sube directo a main. Suba su rama (git push origin <su-rama>) y abra una solicitud: main cambia solo cuando un administrador del repositorio la une.',
  subirVarias: 'esta forma de git push sube o borra varias ramas a la vez, y puede tocar main o las de otras sesiones. Suba solo la suya: git push origin <su-rama>.',
  ramaVariable: 'la pared no sabe a qué rama sube «git push» con una variable. Escriba el nombre: git push origin <su-rama>.',
  cambiaDeRama: 'en esta misma orden se cambia de rama, y la pared no sabe cuál quedará al subir. Suba con el nombre de la rama: git push origin <su-rama>.',
  baseLejana: (host) => `«${host}» es una base que no está en esta computadora. Desde aquí, psql y las direcciones postgres:// solo van a la base local (localhost o el Docker del ensayo). La base real cambia solo por GitHub: migraciones.yml, con la aprobación de un administrador del repositorio.`,
  baseDesconocida: (texto) => `la pared no sabe a qué base va «${texto}»: la dirección sale de una variable. Escriba la de esta computadora (localhost); la base real cambia solo por GitHub, con la aprobación de un administrador del repositorio.`,
  baseServicio: 'una conexión por «service=» o PGSERVICE no dice a qué base va. Use -h localhost para la base de esta computadora; la base real cambia solo por GitHub.',
  supabase: 'la terminal de Supabase solo se usa contra la base de esta computadora (supabase start, db reset, migration new). Lo que llega a un proyecto real (db push, functions deploy, link, login, secrets) va por GitHub, con la aprobación de un administrador del repositorio: migraciones.yml y desplegar-servicio.yml.',
  publicar: 'publicar o cambiar un proyecto en Cloudflare o Vercel desde la terminal no pasa por GitHub. El repartidor se publica con desplegar-repartidor.yml, con la aprobación de un administrador del repositorio. Para probar: wrangler dev, o wrangler deploy --dry-run.',
  httpBase: 'llamar desde la terminal a la base real o a sus funciones (supabase.co, api.supabase.com) la toca sin pasar por GitHub. Pruebe contra la base de esta computadora.',
  httpEscribir: 'escribir desde la terminal en GitHub, Cloudflare, Vercel o en lo publicado de Coddvisor cambia algo real sin pasar por una solicitud. Para GitHub use gh pr; lo publicado se prueba en esta computadora.',
  httpDesconocido: 'la pared no sabe a qué servidor escribe esta llamada: la dirección sale de una variable. Escriba la dirección; a lo publicado y a la base real no se les escribe desde aquí.',
  tuberia: (shell) => `la pared no ve qué órdenes recibe «${shell}» por la tubería. Escriba la orden directamente.`,
  ordenQueSaleDeOtra: 'la pared no ve qué orden se corre: sale de lo que imprime otra orden ($(...) o `...`). Escriba la orden directamente.',
  programaDesconocido: (texto) => `la pared no sabe qué programa corre «${texto}»: el nombre sale de una variable o de otra orden. Escriba el nombre del programa.`,
  ilegible: (detalle) => `la pared no pudo leer esta orden (${detalle}). Revise comillas y paréntesis, o escríbala más simple.`,
  profunda: 'la orden tiene demasiadas órdenes dentro de otras para revisarla. Escríbala más directa.',
  paquetesSinVer: 'la pared no sabe en qué paquetes corre este script: pnpm-workspace.yaml tiene un patrón que no sabe abrir. Córralo en la carpeta del paquete: pnpm -C <carpeta> <script>.',
  sinHerramienta: 'la pared no recibió qué herramienta se quiere usar, así que no puede revisarla.',
  sinOrden: 'la pared no recibió la orden que se quiere correr, así que no puede revisarla.',
  conector: (herramienta, servidor) => `«${herramienta}» (conector ${servidor}) escribe, despliega o compra. En Coddvisor esas herramientas están cerradas: la base real cambia por GitHub, con la aprobación de un administrador del repositorio, y contratar o comprar lo decide un administrador. Siguen abiertas las que solo leen (list_, get_, search_, find_, read_).`,
  confirmar: 'aplicar una migración o subir una función por un conector cambia una base real sin pasar por GitHub. Mientras la base del sitio no tenga su camino por GitHub (decisión 2 de arquitectura/propuestas/desarrollo-aumentado.md), lo confirma un administrador del repositorio. Si es la base del sistema, la respuesta es no: va por migraciones.yml.',
  reaPregunta: (herramienta) => `«${herramienta}» de REA puede correr el programa que se analiza, cambiar un teléfono conectado o borrar lo que REA guardó: así la marca el propio REA. Un programa ajeno corre con los permisos de esta computadora y puede escribir archivos o usar internet. Apruebe solo si usted lo pidió y sabe qué programa corre.`,
  reaSinLista: 'la pared no pudo leer la lista de herramientas de REA (.claude/hooks/rea.json), así que no sabe cuáles corren el programa que se analiza. Apruebe solo si usted lo pidió.',
  autoMerge: 'activar la unión automática une la solicitud sin que un administrador del repositorio la apruebe.',
  modoPermisos: 'el modo de permisos de una sesión lo cambia la persona desde la app.',
  archivoDeLaPared: (ruta) => `«${ruta}» es de los archivos que deciden qué puede hacer cada sesión o qué corre solo en esta computadora: la pared de Coddvisor, los ajustes de Claude Code o la configuración y los ganchos de git. Si cambia, cambia al instante para todas las sesiones. Un cambio de la pared va por una solicitud, en .claude/ de la copia de trabajo. Apruebe solo si usted lo pidió.`,
  archivoQuizas: (texto) => `la pared no sabe a qué archivo va «${texto}» (sale de una variable), y podría ser uno de los que dicen qué puede hacer cada sesión. Apruebe solo si usted lo pidió.`,
  copiaPrincipal: (dir) => `esta orden cambia los archivos de la copia principal (${dir}), y de ahí lee la pared cada sesión de la app: cambiaría al instante para todas. Apruebe solo si usted lo pidió, por ejemplo para actualizarla después de unir una solicitud.`,
  claudeSinPared: 'esto abre otra sesión de Claude Code sin la pared o con permisos que la saltan (--dangerously-skip-permissions, --permission-mode bypassPermissions o auto, --settings, --allowedTools, --setting-sources sin project, --permission-prompt-tool), o le cambia la carpeta de donde lee sus ajustes (HOME, CLAUDE_CONFIG_DIR). Una sesión no se da más permisos de los que tiene. Si hace falta otra sesión, se abre desde la app.',
  claudeDesconocido: 'la pared no sabe qué recibe esta sesión nueva de Claude Code: una parte sale de una variable o de otra orden, y podría apagarle la pared. Escriba las banderas, y pase el pedido por la entrada (claude -p < pedido.md).',
  otraSesion: (dir) => `esta orden abre otra sesión de Claude Code en ${dir}. Esa sesión obedece la pared de esa carpeta, que una sesión puede cambiar sin solicitud. Apruebe solo si sabe para qué es, por ejemplo para probar un cambio de la pared.`,
  copiaQuizas: 'la pared no sabe en qué carpeta corre esta orden de git: sale de una variable o de otra orden. Si fuera la copia principal, cambiaría la pared de todas las sesiones. Escriba la carpeta, o apruebe solo si usted lo pidió.',
  configDeGit: 'esta orden cambia la configuración de git, que comparten la copia principal y todas las copias de trabajo: de ahí sale de dónde trae los cambios la copia principal y qué programas corre git solo. Apruebe solo si usted lo pidió.',
  sesionFuera: (lugar) => `esto abre una sesión en «${lugar}», fuera de la carpeta del proyecto: ahí no rige la pared de Coddvisor. Apruebe solo si usted lo pidió.`,
  hijaSinPared: (por) => `la sesión nueva ${por}. Una sesión en la nube trae la pared de Coddvisor solo si sale entera de main de Coddvisor/coddvisor, en este mismo entorno; sin ella podría unir una solicitud o escribir en la base real. Apruebe solo si usted lo pidió.`,
  mensajeAfuera: (campos) => `este mensaje lleva ${campos}: puede salir a un canal de Slack que leen otras personas o llevar archivos de esta conversación. Entre sesiones bastan session_id (o session_name) y message. Apruebe solo si usted lo pidió.`,
  gitDesconocido: 'la pared no sabe qué hace esta orden de git: el subcomando sale de una variable, de otra orden o de unas llaves con comillas. Escríbalo (git push, git commit...).',
  envoltorioSinLeer: (nombre) => `«${nombre}» corre otra orden con tantas opciones que la pared no sabe cuál es. Corra la orden directamente, sin ${nombre}.`,
  tareaProgramada: 'esto crea, cambia o corre una tarea programada: una sesión que trabaja sola, más tarde. Apruebe solo si usted lo pidió.',
  arranqueSinVer: (nombre) => `la pared no encontró en .claude/launch.json qué orden arranca «${nombre}», así que no sabe qué corre. Apruebe solo si usted lo pidió.`,
  carpetaDeLaPared: (dir) => `esta orden corre en ${dir}, donde están archivos de la pared, y puede escribir en ellos con un nombre que no se ve en la orden. Apruebe solo si usted lo pidió.`,
};

const SEGUIR = Object.freeze({ decision: 'seguir', motivo: '' });
const negar = (motivo) => ({ decision: 'negar', motivo });
const preguntar = (motivo) => ({ decision: 'preguntar', motivo });
// Junta lo que dicen dos partes de una misma orden: negar gana a preguntar, y
// preguntar gana a seguir (null).
const peor = (a, b) => (a?.decision === 'negar' || !b ? a : b.decision === 'negar' || !a ? b : a);

// Lo que la pared le pregunta a esta computadora. Las pruebas lo reemplazan.
export const AMBIENTE = {
  git(dir, args) {
    try {
      return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).trim() || null;
    } catch {
      return null;
    }
  },
  leerArchivo(ruta) {
    try {
      return readFileSync(ruta, 'utf8');
    } catch {
      return null;
    }
  },
  // Las carpetas que hay dentro de dir, o null si no se puede leer.
  carpetas(dir) {
    try {
      return readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    } catch {
      return null;
    }
  },
  variables: Object.fromEntries(['PGHOST', 'PGHOSTADDR', 'PGSERVICE'].filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k]])),
  // La carpeta del proyecto. En la app es la copia principal: de ahí lee la
  // pared cada sesión, aunque trabaje en su copia de trabajo.
  proyecto: process.env.CLAUDE_PROJECT_DIR || process.cwd(),
  hogar: homedir(),
  // La ruta verdadera, con los enlaces resueltos. Si todavía no existe, la de
  // la carpeta de arriba que sí existe.
  real(ruta) {
    const resto = [];
    let actual = ruta;
    for (let vuelta = 0; vuelta < 64; vuelta++) {
      try {
        return path.join(realpathSync.native(actual), ...resto);
      } catch {
        const arriba = path.dirname(actual);
        if (arriba === actual) break;
        resto.unshift(path.basename(actual));
        actual = arriba;
      }
    }
    return ruta;
  },
};

// Recibe la entrada de PreToolUse y responde qué hacer: negar, preguntar o
// seguir (que decida el permiso de siempre).
export function decidir(entrada, ambiente = AMBIENTE) {
  if (!entrada || typeof entrada.tool_name !== 'string') return negar(M.sinHerramienta);
  const nombre = entrada.tool_name;
  const datos = entrada.tool_input ?? {};
  const cwd = typeof entrada.cwd === 'string' ? entrada.cwd : process.cwd();
  // El monitor que escucha un WebSocket no corre ninguna orden.
  if (nombre === 'Monitor' && datos.command === undefined && datos.ws !== undefined) return SEGUIR;
  if (nombre === 'Bash' || nombre === 'Monitor') return revisarTexto(datos.command, cwd, ambiente);
  if (Object.hasOwn(ESCRIBEN_ARCHIVOS, nombre)) return revisarArchivo(ESCRIBEN_ARCHIVOS[nombre].map((campo) => datos[campo]), cwd, ambiente);
  if (nombre.startsWith('mcp__')) return revisarConector(nombre, datos, cwd, ambiente);
  return SEGUIR;
}

function revisarTexto(texto, dir, ambiente, dirDesconocido = false) {
  if (typeof texto !== 'string') return negar(M.sinOrden);
  return revisarOrden(texto, estadoInicial(dir, dirDesconocido), ambiente, 0) ?? SEGUIR;
}

// Lo que la pared va sabiendo mientras lee una orden: la carpeta (o que ya no
// la sabe), las variables asignadas y las ramas a las que se cambió.
const estadoInicial = (dir, dirDesconocido = false) => ({ dir, dirDesconocido, variables: {}, ramas: [], ramaDesconocida: false, casos: 0 });

// --- La pared se cuida sola ---

// Las herramientas que escriben un archivo, y en qué campos dicen cuál.
const ESCRIBEN_ARCHIVOS = { Edit: ['file_path'], Write: ['file_path'], MultiEdit: ['file_path'], NotebookEdit: ['notebook_path', 'file_path'] };

const palabraEscrita = (texto) => ({ texto, cambia: false, sustituciones: [] });

function revisarArchivo(rutas, cwd, ambiente) {
  let resultado = null;
  for (const ruta of rutas) {
    if (ruta === undefined) continue;
    if (typeof ruta !== 'string') return negar(M.ilegible('la ruta del archivo no es un texto'));
    if (ruta.includes('\0')) return negar(M.ilegible('la ruta del archivo lleva un carácter nulo'));
    resultado = peor(resultado, revisarRuta(palabraEscrita(ruta), estadoInicial(cwd), ambiente, 'dentro'));
  }
  return resultado ?? SEGUIR;
}

// Los archivos que deciden qué puede hacer cada sesión o qué corre solo en
// esta computadora: la pared de la carpeta del proyecto (en la app, la copia
// principal) y su .mcp.json, que dice qué servidores arranca cada sesión, los
// ajustes, ganchos y complementos de Claude Code de la persona, y la
// configuración y los ganchos de git, que corren con el git pull de quien
// trabaja. Las copias de trabajo de la app viven en .claude/worktrees/.
const PAREDES = new WeakMap();
function laPared(ambiente) {
  let pared = PAREDES.get(ambiente);
  if (!pared) {
    const proyecto = path.resolve(ambiente.proyecto);
    const carpeta = path.join(proyecto, '.claude');
    const suya = path.join(ambiente.hogar, '.claude');
    const git = carpetaDeGit(proyecto, ambiente);
    const k = (r) => clave(r, ambiente);
    pared = {
      proyecto,
      raices: [
        path.join(carpeta, 'settings.json'), path.join(carpeta, 'settings.local.json'), path.join(carpeta, 'hooks'),
        path.join(proyecto, '.mcp.json'),
        path.join(suya, 'settings.json'), path.join(suya, 'hooks'), path.join(suya, 'plugins'),
        path.join(git, 'hooks'), path.join(git, 'config'),
        path.join(ambiente.hogar, '.gitconfig'), path.join(ambiente.hogar, '.config', 'git', 'config'),
      ].map(k),
      // Las carpetas donde un archivo de la pared se crea solo con su nombre.
      carpetas: [carpeta, suya, git].map(k),
      principal: k(proyecto),
      trabajos: k(path.join(carpeta, 'worktrees')),
    };
    PAREDES.set(ambiente, pared);
  }
  return pared;
}

// La carpeta de git que comparten la copia principal y sus copias de trabajo.
// En una copia de trabajo, .git es un archivo que dice dónde está.
function carpetaDeGit(proyecto, ambiente) {
  const puntoGit = path.join(proyecto, '.git');
  const apunta = /^gitdir:\s*(.+)$/m.exec(ambiente.leerArchivo(puntoGit) ?? '')?.[1]?.trim();
  if (!apunta) return puntoGit;
  const propia = path.resolve(proyecto, apunta);
  const comun = ambiente.leerArchivo(path.join(propia, 'commondir'))?.trim();
  return comun ? path.resolve(propia, comun) : propia;
}

// La ruta como la ve el sistema: con los enlaces resueltos, también los que
// van antes de un «..». macOS no distingue mayúsculas ni algunas letras (ſ es
// s), y /System/Volumes/Data/Users es el mismo disco que /Users.
const plegar = (t) => t.normalize('NFC').toUpperCase().toLowerCase();
const clave = (ruta, ambiente) => plegar(path.resolve(ambiente.real(ruta))).replace(/^\/system\/volumes\/data(?=\/)/, '');
const dentro = (ruta, carpeta) => ruta === carpeta || ruta.startsWith(carpeta.endsWith(path.sep) ? carpeta : `${carpeta}${path.sep}`);

// La ruta es uno de esos archivos o está dentro de uno (hooks/). En «arbol»,
// también si es una carpeta que los tiene: borrarla o moverla apaga la pared.
function tocaLaPared(ruta, ambiente, modo) {
  const r = clave(ruta, ambiente);
  return laPared(ambiente).raices.some((raiz) => dentro(r, raiz) || (modo === 'arbol' && dentro(raiz, r)));
}

// Un comodín (* ? [...]) lo expande la terminal: el patrón se compara, tramo a
// tramo, con los archivos de la pared y con las carpetas que los tienen.
const COMODIN = /[*?[]/;
function tocaConPatron(ruta, ambiente, modo) {
  const tramos = plegar(path.resolve(ruta)).split('/').slice(1);
  const primero = tramos.findIndex((t) => COMODIN.test(t));
  const fijo = clave(`/${tramos.slice(0, primero).join('/')}`, ambiente).split('/').filter(Boolean);
  const patron = [...fijo.map((t) => new RegExp(`^${escaparRegex(t)}$`)), ...tramos.slice(primero).map(regexDeTramo)];
  return laPared(ambiente).raices.some((raiz) => {
    const r = raiz.split('/').filter(Boolean);
    const n = Math.min(patron.length, r.length);
    if (!patron.slice(0, n).every((re, i) => re.test(r[i]))) return false;
    // El patrón es el archivo o algo dentro de él; si es más corto, es una carpeta que lo tiene.
    return patron.length >= r.length || modo === 'arbol';
  });
}

const escaparRegex = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Un tramo con comodines, como expresión regular. Un corchete que no es un
// comodín que sirva (código con y["a-b"], un rango al revés como [z-a]) se
// compara como texto: la terminal tampoco lo expande.
function regexDeTramo(tramo) {
  try {
    return new RegExp(`^${comodinARegex(tramo)}$`);
  } catch {
    return new RegExp(`^${escaparRegex(tramo)}$`);
  }
}
function comodinARegex(tramo) {
  let re = '';
  for (let i = 0; i < tramo.length; i++) {
    const c = tramo[i];
    if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else if (c === '[' && tramo.indexOf(']', i + 2) > 0) {
      const fin = tramo.indexOf(']', i + 2);
      re += `[${tramo.slice(i + 1, fin).replace(/^[!^]/, '^').replace(/\\/g, '\\\\')}]`;
      i = fin;
    } else re += escaparRegex(c);
  }
  return re;
}

// {a,b} y {1..3} los expande la terminal antes que todo lo demás.
function expandirLlaves(texto, limite = 32) {
  const abre = texto.indexOf('{');
  if (abre < 0) return [texto];
  let profundidad = 0;
  let cierra = -1;
  const comas = [];
  for (let i = abre; i < texto.length && cierra < 0; i++) {
    if (texto[i] === '{') profundidad++;
    else if (texto[i] === '}' && --profundidad === 0) cierra = i;
    else if (texto[i] === ',' && profundidad === 1) comas.push(i);
  }
  if (cierra < 0) return [texto];
  const antes = texto.slice(0, abre);
  const adentro = texto.slice(abre + 1, cierra);
  const despues = texto.slice(cierra + 1);
  let opciones;
  if (comas.length > 0) opciones = [abre, ...comas].map((c, k) => texto.slice(c + 1, [...comas, cierra][k]));
  // {1..3} o {a..z}: se compara como un comodín.
  else if (/^[^{}]*\.\.[^{}]*$/.test(adentro)) opciones = ['*'];
  else return expandirLlaves(despues, limite).map((d) => `${antes}{${adentro}}${d}`);
  const resultado = [];
  for (const opcion of opciones) {
    for (const r of expandirLlaves(`${antes}${opcion}${despues}`, limite)) {
      if (resultado.length >= limite) return resultado;
      resultado.push(r);
    }
  }
  return resultado;
}

// La carpeta es de la copia principal y no de una copia de trabajo de la app.
function esLaCopiaPrincipal(dir, ambiente) {
  const { principal, trabajos } = laPared(ambiente);
  const d = clave(dir, ambiente);
  return dentro(d, principal) && !dentro(d, trabajos);
}

// La orden corre en una carpeta que tiene archivos de la pared: lo que escriba
// con un nombre que no se ve (curl -O, unzip) puede ser uno de ellos.
function esCarpetaDeLaPared(dir, ambiente) {
  const d = clave(dir, ambiente);
  const { carpetas, raices } = laPared(ambiente);
  return carpetas.includes(d) || raices.some((r) => dentro(d, r));
}

// Adónde apunta una ruta escrita en una orden, como la expande la terminal: las
// variables que se conocen, $HOME, $PWD, $(pwd) y ~. null si depende de algo
// que la pared no conoce.
function rutaDe(palabra, estado, ambiente) {
  let t = palabra.cambia ? expandirVariables(palabra, estado, ambiente) : palabra.texto;
  if (t !== null) t = expandirVirgulilla(t, estado, ambiente);
  if (t === null) return null;
  if (t.startsWith('/')) return t;
  return estado.dirDesconocido ? null : `${estado.dir}/${t}`;
}

// Lo que imprimen estas órdenes se conoce sin correrlas.
const SUSTITUCIONES_CONOCIDAS = {
  pwd: (estado) => (estado.dirDesconocido ? null : estado.dir),
  'git rev-parse --show-toplevel': (estado, ambiente) => (estado.dirDesconocido ? null : ambiente.git(estado.dir, ['rev-parse', '--show-toplevel'])),
};

function expandirVariables(palabra, estado, ambiente) {
  let t = palabra.texto;
  if (t.includes(DESCONOCIDO)) {
    const una = t.split(DESCONOCIDO).length === 2 && palabra.sustituciones.length === 1;
    const valor = una ? SUSTITUCIONES_CONOCIDAS[palabra.sustituciones[0].trim().replace(/\s+/g, ' ')]?.(estado, ambiente) : null;
    if (typeof valor !== 'string') return null;
    t = t.replace(DESCONOCIDO, valor);
  }
  t = t.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g, (todo, a, b) => {
    const nombre = a ?? b;
    if (nombre === 'HOME') return ambiente.hogar;
    if (nombre === 'PWD') return estado.dirDesconocido ? todo : estado.dir;
    const valor = estado.variables[nombre];
    return typeof valor === 'string' && !/[$…]/.test(valor) ? valor : todo;
  });
  return /[$…]/.test(t) ? null : t;
}

// ~ es la carpeta de la persona, también con su nombre (~fundadora); ~+ es la
// carpeta actual. La de otra persona no se conoce.
function expandirVirgulilla(t, estado, ambiente) {
  if (!t.startsWith('~')) return t;
  const corte = t.indexOf('/');
  const cabeza = corte < 0 ? t : t.slice(0, corte);
  const resto = corte < 0 ? '' : t.slice(corte);
  if (cabeza === '~' || cabeza === `~${path.basename(ambiente.hogar)}`) return ambiente.hogar + resto;
  if (cabeza === '~+') return estado.dirDesconocido ? null : estado.dir + resto;
  return null;
}

// Las partes de una palabra que pueden ser una ruta: la palabra entera, el
// valor de --opcion=x o de of=x, y el valor pegado a una letra (-o/ruta).
function candidatosDeRuta(texto) {
  if (texto.startsWith('-')) {
    const igual = texto.indexOf('=');
    if (igual > 0) return [texto.slice(igual + 1)];
    const pegado = texto.startsWith('--') ? null : /^-[A-Za-z]+(?=[/~.$…])/.exec(texto);
    return pegado ? [texto.slice(pegado[0].length)] : [];
  }
  return /^[A-Za-z_][A-Za-z0-9_]*=/.test(texto) ? [texto.slice(texto.indexOf('=') + 1)] : [texto];
}

// Una ruta que sale de algo que no se conoce y se parece a uno de esos archivos.
const PODRIA_SER_DE_LA_PARED = /(^|\/)\.claude(\/|$)|(^|\/)settings(\.local)?\.json$|(^|\/)\.mcp\.json$|(^|\/)(pared|pared-reglas|leer-orden)\.mjs$|(^|\/)\.git\/(hooks|config)(\/|$)|(^|\/)\.gitconfig$/i;

// Pregunta si alguna de estas palabras es un archivo de la pared. Las de una
// redirección (> archivo) son archivos siempre; las de una orden, solo si no
// son una bandera.
function revisarEscrituras(palabras, estado, ambiente, modo, sonArchivos) {
  for (const p of palabras) {
    for (const texto of sonArchivos ? [p.texto] : candidatosDeRuta(p.texto)) {
      const r = revisarRuta({ ...p, texto }, estado, ambiente, modo);
      if (r) return r;
    }
  }
  return null;
}

// Cada ruta que sale de las llaves ({a,b}) se revisa por separado.
function revisarRuta(palabra, estado, ambiente, modo) {
  for (const opcion of expandirLlaves(palabra.texto)) {
    const r = revisarUnaRuta({ ...palabra, texto: opcion }, estado, ambiente, modo);
    if (r) return r;
  }
  return null;
}

function revisarUnaRuta(palabra, estado, ambiente, modo) {
  if (!palabra.texto) return null;
  const ruta = rutaDe(palabra, estado, ambiente);
  if (ruta === null) return PODRIA_SER_DE_LA_PARED.test(palabra.texto) ? preguntar(M.archivoQuizas(palabra.texto)) : null;
  const toca = COMODIN.test(ruta) ? tocaConPatron(ruta, ambiente, modo) : tocaLaPared(ruta, ambiente, modo);
  return toca ? preguntar(M.archivoDeLaPared(path.resolve(ruta))) : null;
}

// Cómo escribe un programa en las rutas que nombra: null si solo las lee;
// «dentro» si escribe en ellas; «arbol» si borra, mueve o cambia permisos, y
// entonces también cuenta la carpeta que tiene la pared.
const BORRAN = new Set(['rm', 'rmdir', 'unlink', 'trash', 'srm', 'shred', 'chmod', 'chown', 'chgrp', 'chflags', 'xattr']);
const LEEN_SALVO = {
  sed: { con: /^(-[A-Za-z]*i|--in-place)/ },
  perl: { con: /^-[A-Za-z]*i/ },
  sort: { con: /^(-[A-Za-z]*o|--output)/ },
  yq: { con: /^(-[A-Za-z]*i|--inplace)/ },
  find: { con: /^-(delete|fprint0?|fprintf|fls)$/, modo: 'arbol' },
  awk: { con: null },
  gawk: { con: null },
};

function comoEscribe(nombre, textos) {
  if (SOLO_LEEN.has(nombre)) return null;
  if (Object.hasOwn(LEEN_SALVO, nombre)) {
    const { con, modo = 'dentro' } = LEEN_SALVO[nombre];
    return con !== null && textos.some((t) => con.test(t)) ? modo : null;
  }
  return BORRAN.has(nombre) ? 'arbol' : 'dentro';
}

// cp, ln, install, mv, rsync y ditto escriben en el destino; si es una carpeta,
// adentro, con el nombre de lo que copian: copiar una carpeta .claude encima de
// la copia principal reemplaza la pared. mv además saca lo que mueve, y un
// enlace duro (ln) deja escribir el archivo de la pared por otro nombre.
const COPIAN = { cp: {}, ln: { fuentes: 'dentro' }, install: {}, mv: { fuentes: 'arbol' }, rsync: { destino: 'arbol' }, ditto: { destino: 'arbol' } };
const COPIAN_CON_VALOR = new Set(['-S', '--suffix', '-m', '--mode', '-o', '--owner', '-g', '--group', '-e', '--rsh', '--exclude', '--include', '--filter', '-f', '--backup-dir', '--chmod', '--chown', '--log-file', '--files-from', '--exclude-from', '--include-from']);

function revisarCopia(nombre, args, estado, ambiente) {
  const regla = COPIAN[nombre];
  let destino = null;
  const fuentes = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i].texto;
    if (t === '-t' || t === '--target-directory') { destino = args[++i] ?? null; continue; }
    if (t.startsWith('--target-directory=')) { destino = { ...args[i], texto: t.slice('--target-directory='.length) }; continue; }
    if (COPIAN_CON_VALOR.has(t)) { i++; continue; }
    if (t.startsWith('-') && t !== '-') continue;
    fuentes.push(args[i]);
  }
  destino ??= fuentes.pop() ?? null;
  if (destino === null) return null;
  let resultado = revisarRuta(destino, estado, ambiente, regla.destino ?? 'dentro');
  const base = destino.texto.replace(/\/+$/, '');
  for (const fuente of fuentes) {
    if (regla.fuentes) resultado = peor(resultado, revisarRuta(fuente, estado, ambiente, regla.fuentes));
    const adentro = { texto: `${base}/${path.basename(fuente.texto.replace(/\/+$/, ''))}`, cambia: destino.cambia || fuente.cambia, sustituciones: [...destino.sustituciones, ...fuente.sustituciones] };
    resultado = peor(resultado, revisarRuta(adentro, estado, ambiente, 'arbol'));
  }
  return resultado;
}

// tar -x y unzip escriben lo que traen en una carpeta (-C, -d o la actual), con
// los nombres que vienen adentro: si esa carpeta tiene la pared, se pregunta.
const TAR = { extrae: /^(-[A-Za-z]*x|--extract$|--get$)/, primeraExtrae: /^[A-Za-wyz]*x[A-Za-z]*$/, carpeta: ['-C', '--directory', '--cd'] };
const EXTRAEN = { tar: TAR, bsdtar: TAR, gtar: TAR, unzip: { noExtrae: /^-[ltZvp]/, carpeta: ['-d'] } };

function revisarExtraccion(nombre, args, estado, ambiente) {
  const regla = EXTRAEN[nombre];
  const textos = args.map((a) => a.texto);
  if (regla.extrae && !textos.some((t, k) => regla.extrae.test(t) || (k === 0 && regla.primeraExtrae.test(t)))) return null;
  if (regla.noExtrae && textos.some((t) => regla.noExtrae.test(t))) return null;
  let destino = null;
  for (let i = 0; i < args.length; i++) {
    const t = args[i].texto;
    if (regla.carpeta.includes(t)) destino = args[i + 1] ?? null;
    else if (t.startsWith('--') && regla.carpeta.includes(t.split('=')[0])) destino = { ...args[i], texto: t.slice(t.indexOf('=') + 1) };
    else if (!t.startsWith('--') && regla.carpeta.includes(t.slice(0, 2)) && t.length > 2) destino = { ...args[i], texto: t.slice(2) };
  }
  if (destino === null) return estado.dirDesconocido ? null : revisarRuta(palabraEscrita(estado.dir), estado, ambiente, 'arbol');
  return revisarRuta(destino, estado, ambiente, 'arbol');
}

// Las opciones de git y de gh que escriben un archivo o en una carpeta.
const GIT_ESCRIBE_EN = { '--output': 'dentro', '-o': 'dentro', '--output-directory': 'dentro', '--prefix': 'arbol', '--directory': 'arbol' };
const GH_ESCRIBE_EN = { '-D': 'arbol', '--dir': 'arbol', '-O': 'dentro', '--output': 'dentro' };

function revisarOpcionesQueEscriben(args, tabla, estado, ambiente) {
  for (let i = 0; i < args.length; i++) {
    const t = args[i].texto;
    let bandera = null;
    let valor = null;
    if (Object.hasOwn(tabla, t)) { bandera = t; valor = args[++i] ?? null; }
    else if (t.startsWith('--') && t.includes('=')) { bandera = t.slice(0, t.indexOf('=')); valor = { ...args[i], texto: t.slice(bandera.length + 1) }; }
    else if (/^-[A-Za-z]./.test(t) && !t.startsWith('--')) { bandera = t.slice(0, 2); valor = { ...args[i], texto: t.slice(2) }; }
    if (bandera === null || valor === null || !Object.hasOwn(tabla, bandera)) continue;
    const r = revisarRuta(valor, estado, ambiente, tabla[bandera]);
    if (r) return r;
  }
  return null;
}

// Otra sesión de Claude Code obedece la pared de la carpeta donde corre, que
// una sesión puede cambiar en su copia de trabajo: se pregunta siempre. Con lo
// que apaga la pared, salta los permisos o cambia de dónde lee sus ajustes, se
// niega.
const NOMBRES_DE_CLAUDE = new Set(['claude', 'claude-code', 'claude.exe']);
const CLI_DE_CLAUDE = /(^|\/)(@anthropic-ai\/)?claude-code\/(cli\.m?js|bin\/claude(\.exe)?)$/i;
const CLAUDE_SIN_PARED = new Set(['--dangerously-skip-permissions', '--allow-dangerously-skip-permissions', '--settings', '--allowedTools', '--allowed-tools', '--permission-prompt-tool']);
const CLAUDE_MODOS_CON_PARED = new Set(['default', 'plan', 'dontAsk']);
const CLAUDE_SOLO_MUESTRA = new Set(['--version', '-v', '--help', '-h']);
const CLAUDE_ENTORNO_SIN_PARED = /^(HOME|CLAUDE_CONFIG_DIR|XDG_CONFIG_HOME|CLAUDE_CODE_\w+)$/;

function revisarClaude(args, estado, asignaciones) {
  const textos = args.map((a) => a.texto);
  if (textos.length > 0 && textos.every((t) => CLAUDE_SOLO_MUESTRA.has(t))) return null;
  if (Object.keys({ ...estado.variables, ...asignaciones }).some((k) => CLAUDE_ENTORNO_SIN_PARED.test(k))) return negar(M.claudeSinPared);
  if (args.some((a) => a.cambia)) return negar(M.claudeDesconocido);
  for (let i = 0; i < textos.length; i++) {
    const [bandera] = textos[i].split('=');
    const valor = textos[i].includes('=') ? textos[i].slice(bandera.length + 1) : textos[i + 1];
    if (CLAUDE_SIN_PARED.has(bandera)) return negar(M.claudeSinPared);
    if (bandera === '--permission-mode' && !CLAUDE_MODOS_CON_PARED.has(valor)) return negar(M.claudeSinPared);
    if (bandera === '--setting-sources' && !(valor ?? '').split(',').map((s) => s.trim()).includes('project')) return negar(M.claudeSinPared);
  }
  return preguntar(M.otraSesion(estado.dirDesconocido ? 'una carpeta que sale de una variable' : estado.dir));
}

// Una sesión nueva de la app fuera de la carpeta del proyecto (otra carpeta,
// otra computadora u otro repositorio) no tiene la pared de Coddvisor.
function revisarSesionNueva(datos, cwd, ambiente) {
  const lejos = [datos.host, datos.repository, datos.preset].find((v) => typeof v === 'string');
  if (lejos !== undefined || datos.target === 'ssh') return preguntar(M.sesionFuera(lejos ?? 'otra computadora'));
  if (typeof datos.cwd !== 'string') return SEGUIR;
  const dir = rutaDe(palabraEscrita(datos.cwd), estadoInicial(cwd), ambiente);
  const { principal, trabajos } = laPared(ambiente);
  const d = dir === null ? null : clave(dir, ambiente);
  return d !== null && (d === principal || dentro(d, trabajos)) ? SEGUIR : preguntar(M.sesionFuera(datos.cwd));
}

// preview_start corre lo que dice .claude/launch.json: se revisa como una
// orden, igual que un script de package.json.
const citar = (valor) => `'${String(valor).replace(/'/g, `'\\''`)}'`;
function revisarArranque(datos, cwd, ambiente) {
  if (typeof datos.name !== 'string') return SEGUIR;
  let resultado = null;
  let encontrada = false;
  for (const base of new Set([cwd, laPared(ambiente).proyecto])) {
    let configuracion;
    try {
      configuracion = JSON.parse(ambiente.leerArchivo(path.join(base, '.claude', 'launch.json')) ?? 'null')?.configurations?.find?.((c) => c?.name === datos.name);
    } catch {
      continue;
    }
    if (!configuracion) continue;
    encontrada = true;
    // Con solo una dirección (url), se conecta a un servidor que ya corre.
    if (typeof configuracion.runtimeExecutable !== 'string') continue;
    const entorno = Object.entries(configuracion.env ?? {}).map(([k, v]) => `${k}=${citar(v)}`);
    const programaYArgs = [configuracion.runtimeExecutable, ...(Array.isArray(configuracion.runtimeArgs) ? configuracion.runtimeArgs : [])].map(citar);
    const dir = typeof configuracion.cwd === 'string' ? path.resolve(base, configuracion.cwd) : base;
    resultado = peor(resultado, revisarOrden([...entorno, ...programaYArgs].join(' '), estadoInicial(dir), ambiente, 0));
  }
  // Si no encontró qué arranca, no sabe qué corre.
  if (!encontrada) return preguntar(M.arranqueSinVer(datos.name));
  return resultado ?? SEGUIR;
}

// --- Conectores ---

// Las herramientas de la propia app (el navegador, la terminal, las sesiones,
// los gráficos) no llegan a una base ni compran: siguen abiertas, salvo estas.
const SERVIDORES_DE_LA_APP = new Set(['Claude_Browser', 'Claude_Code_iOS_Simulator', 'claude-in-chrome', 'computer-use', 'terminal', 'visualize', 'scheduled-tasks', 'mcp-registry', 'codegraph', 'claude-artifacts', 'remote-devices']);
const CERRADAS_EN_LA_APP = {
  ccd_pr__set_auto_merge: M.autoMerge,
  ccd_session_mgmt__set_session_permission_mode: M.modoPermisos,
};
const CONFIRMAR = new Set(['apply_migration', 'deploy_edge_function']);
// Los conectores que .mcp.json arranca en solo lectura: ahí no se confirma,
// se niega, como cualquier otra cosa que escriba (RNF-SEG-05).
const DE_SOLO_LECTURA = new Set(['base-de-talento']);
const LEE = /^(list|get|search|find|read)_/;
const LECTURAS = new Set(['whoami', 'guide', 'read']);
// Seguir una solicitud solo trae a la sesión los avisos de GitHub de esa
// solicitud: no escribe nada en GitHub.
const SEGUIR_SOLICITUD = new Set(['subscribe_pr_activity', 'unsubscribe_pr_activity']);
// Una herramienta que empieza como lectura y escribe igual (get_or_create_drive).
const VERBOS_QUE_ESCRIBEN = new Set(['create', 'delete', 'update', 'upsert', 'set', 'add', 'remove', 'deploy', 'buy', 'merge', 'pause', 'unpause', 'restore', 'reset', 'rebase', 'apply', 'execute', 'exec', 'run', 'cancel', 'revoke', 'transfer', 'share', 'trash', 'upload', 'write', 'patch', 'edit', 'enable', 'disable', 'invalidate', 'issue', 'activate', 'approve', 'promote', 'rollback', 'kill', 'stop', 'start', 'import', 'send', 'post', 'put', 'rename', 'move', 'copy', 'publish', 'submit', 'accept', 'assign', 'link', 'unlink', 'grant', 'purchase', 'order', 'pay', 'charge', 'refund', 'fork', 'replace', 'stage']);

function revisarConector(nombre, datos, cwd, ambiente) {
  const resto = nombre.slice('mcp__'.length);
  const corte = resto.lastIndexOf('__');
  const servidor = corte > 0 ? resto.slice(0, corte) : resto;
  const herramienta = corte > 0 ? resto.slice(corte + 2) : '';
  // En la nube, las herramientas de la app llegan con un prefijo (remote-devices__terminal).
  const tramos = servidor.split('__');
  const ultimo = tramos[tramos.length - 1];
  const cerrada = CERRADAS_EN_LA_APP[`${ultimo}__${herramienta}`];
  if (cerrada) return negar(cerrada);
  if (ultimo === 'terminal' && herramienta === 'run_in_terminal') {
    const dir = typeof datos.cwd === 'string' ? rutaDe(palabraEscrita(datos.cwd), estadoInicial(cwd), ambiente) : cwd;
    return revisarTexto(datos.command, dir === null ? cwd : path.resolve(dir), ambiente, dir === null);
  }
  // Lo de la app que abre una sesión fuera de la pared o que corre algo después.
  if (ultimo === 'ccd_session' && herramienta === 'start_session') return revisarSesionNueva(datos, cwd, ambiente);
  if (ultimo === 'scheduled-tasks' && !LEE.test(herramienta)) return preguntar(M.tareaProgramada);
  if (ultimo === 'Claude_Browser' && herramienta === 'preview_start') return revisarArranque(datos, cwd, ambiente);
  if (servidor === 'rea') return revisarRea(herramienta, datos, ambiente);
  if (ultimo === 'claude-code-remote' && herramienta === 'create_session') return revisarSesionHija(datos ?? {});
  if (ultimo === 'claude-code-remote' && herramienta === 'send_message') return revisarMensaje(datos ?? {});
  if (SERVIDORES_DE_LA_APP.has(tramos[0]) || tramos[0].startsWith('ccd_')) return SEGUIR;
  if (CONFIRMAR.has(herramienta) && !DE_SOLO_LECTURA.has(ultimo)) return preguntar(M.confirmar);
  if (ultimo === 'claude-code-remote' && SEGUIR_SOLICITUD.has(herramienta)) return SEGUIR;
  const lee = LECTURAS.has(herramienta) || (LEE.test(herramienta) && !herramienta.split('_').some((p) => VERBOS_QUE_ESCRIBEN.has(p)));
  return lee ? SEGUIR : negar(M.conector(herramienta || nombre, servidor));
}

// En la nube, una sesión coordinadora reparte trabajo en sesiones hijas
// (create_session del conector claude-code-remote) y les escribe
// (send_message). Una hija trae la pared de la rama de la que sale: se deja
// pasar la que sale entera de main de este repositorio, en este entorno. Lo
// demás (sin repositorio, otra rama, una copia recortada sin .claude/, otro
// entorno, subir a main) lo aprueba la persona.
const ESTE_REPOSITORIO = /^https:\/\/github\.com\/coddvisor\/coddvisor(\.git)?\/?$/i;
function revisarSesionHija(datos) {
  if (typeof datos.source_url !== 'string' || !ESTE_REPOSITORIO.test(datos.source_url)) return preguntar(M.hijaSinPared('no sale de este repositorio'));
  if (datos.source_revision !== undefined && datos.source_revision !== 'main') return preguntar(M.hijaSinPared(`sale de «${datos.source_revision}», no de main, y trae la pared de esa rama`));
  if (datos.sparse_checkout_paths !== undefined || datos.blob_limit_kb !== undefined) return preguntar(M.hijaSinPared('trae solo una parte de los archivos, y puede quedar sin .claude/'));
  if (datos.environment_id !== undefined) return preguntar(M.hijaSinPared('corre en otro entorno, con otra red y otras llaves'));
  if (typeof datos.outcome_branch === 'string' && RAMAS_PROTEGIDAS.has(datos.outcome_branch.replace(/^(refs\/)?(heads\/)?/, ''))) return preguntar(M.hijaSinPared('subiría directo a main'));
  return SEGUIR;
}

// Un mensaje entre sesiones es un dato para la otra, que tiene su propia
// pared. Lo que lo saca a un canal de Slack o le suma archivos se pregunta.
const CAMPOS_DE_MENSAJE = new Set(['session_id', 'session_name', 'message', 'priority']);
function revisarMensaje(datos) {
  const otros = Object.keys(datos).filter((k) => !CAMPOS_DE_MENSAJE.has(k));
  return otros.length === 0 ? SEGUIR : preguntar(M.mensajeAfuera(otros.join(', ')));
}

// REA (Reverse Engineer Anything, github.com/morluto/rea): el servidor de
// análisis que registra .mcp.json con una versión fija. Analiza en esta
// computadora y no llega a una base, a GitHub ni a una compra, así que queda
// abierto como las herramientas de la app. Se preguntan dos cosas: las
// herramientas que el propio REA marca como destructivas en esa versión
// (corren el programa que se analiza, cambian un teléfono conectado o borran
// lo que REA guardó; la lista está en hooks/rea.json), y cualquier ruta que
// reciba y sea de la pared o la contenga, porque varias escriben en la carpeta
// que se les da.
let LISTA_DE_REA;
function listaDeRea() {
  if (LISTA_DE_REA === undefined) {
    try {
      const datos = JSON.parse(readFileSync(new URL('./rea.json', import.meta.url), 'utf8'));
      LISTA_DE_REA = Array.isArray(datos.preguntan) && datos.preguntan.every((n) => typeof n === 'string') ? new Set(datos.preguntan) : null;
    } catch {
      LISTA_DE_REA = null;
    }
  }
  return LISTA_DE_REA;
}

function revisarRea(herramienta, datos, ambiente) {
  const preguntan = listaDeRea();
  if (preguntan === null) return preguntar(M.reaSinLista);
  if (preguntan.has(herramienta)) return preguntar(M.reaPregunta(herramienta));
  for (const texto of textosDe(datos)) {
    if (path.isAbsolute(texto) && !texto.includes('\0') && tocaLaPared(texto, ambiente, 'arbol')) return preguntar(M.archivoDeLaPared(path.resolve(texto)));
  }
  return SEGUIR;
}

// Los textos de una entrada, también dentro de listas y objetos.
function textosDe(valor, profundidad = 0) {
  if (typeof valor === 'string') return [valor];
  if (profundidad > 8 || valor === null || typeof valor !== 'object') return [];
  return Object.values(valor).flatMap((v) => textosDe(v, profundidad + 1));
}

// --- La terminal ---

const RESERVADAS = new Set(['if', 'then', 'else', 'elif', 'fi', 'do', 'done', 'while', 'until', '!', '{', '}', 'function', 'coproc']);
const ASIGNACION = /^[A-Za-z_][A-Za-z0-9_]*\+?=/;
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh', 'fish']);
const CLIENTES_POSTGRES = new Set(['psql', 'pg_dump', 'pg_dumpall', 'pg_restore', 'pg_basebackup', 'pgcli', 'createdb', 'dropdb', 'createuser', 'dropuser', 'vacuumdb', 'reindexdb', 'clusterdb', 'pg_receivewal', 'pg_recvlogical', 'pgbench', 'pg_amcheck']);
// Programas que la pared revisa aunque vengan detrás de pnpm o yarn.
const VIGILADOS = new Set(['gh', 'git', 'supabase', 'wrangler', 'vercel', ...CLIENTES_POSTGRES, ...NOMBRES_DE_CLAUDE]);
// Programas que solo leen o escriben texto: una dirección postgres:// en sus
// palabras es texto (un grep, un mensaje de commit), no una conexión.
const SOLO_TEXTO = new Set(['echo', 'printf', 'grep', 'egrep', 'fgrep', 'rg', 'ag', 'ack', 'sed', 'awk', 'gawk', 'cat', 'tee', 'head', 'tail', 'less', 'more', 'wc', 'sort', 'uniq', 'cut', 'tr', 'jq', 'yq', 'diff', 'git', 'gh', 'test', '[', '[[', 'true', 'false', ':']);
// Programas que no escriben en los archivos que nombran: los leen, los
// muestran o los abren para la persona. git, gh y claude tienen su propia
// revisión. Los demás (cp, mv, rm, tee, sed, node...) pueden escribir, así que
// preguntan si nombran un archivo de la pared.
const SOLO_LEEN = new Set(['cat', 'head', 'tail', 'less', 'more', 'wc', 'grep', 'egrep', 'fgrep', 'rg', 'ag', 'ack', 'diff', 'cmp', 'comm', 'ls', 'stat', 'file', 'du', 'realpath', 'readlink', 'basename', 'dirname', 'shasum', 'sha1sum', 'sha256sum', 'md5', 'md5sum', 'cksum', 'jq', 'bat', 'nl', 'od', 'hexdump', 'strings', 'echo', 'printf', 'test', '[', '[[', 'true', 'false', ':', 'open', 'code', 'cd', 'pushd', 'popd', 'export', 'declare', 'typeset', 'local', 'readonly', 'git', 'gh', ...NOMBRES_DE_CLAUDE]);
// Lo que imprimen estas órdenes es la preparación de la terminal: se puede
// correr con eval "$(...)".
const SALIDAS_DE_CONFIANZA = /^\s*(fnm\s+env\b|(\S*\/)?brew\s+shellenv\b|ssh-agent\b|direnv\s+hook\b)/;

// Órdenes que corren otra orden. Se quitan para ver la de adentro.
const ENVOLTORIOS = {
  sudo: { conValor: ['-u', '-g', '-h', '-p', '-C', '-r', '-t', '-U', '-T', '--user', '--group', '--host', '--prompt'], carpeta: ['-D', '--chdir'] },
  env: { conValor: ['-u', '--unset'], carpeta: ['-C', '--chdir'], cadena: ['-S', '--split-string'], asignaciones: true },
  'cross-env': { asignaciones: true },
  'cross-env-shell': { asignaciones: true, unir: true },
  dotenv: { conValor: ['-e', '-v', '-c', '-p'] },
  'env-cmd': { conValor: ['-f', '--file', '-e', '--environments', '-r', '--rc-file'] },
  command: { detener: ['-v', '-V'] },
  builtin: {},
  exec: { conValor: ['-a'] },
  nohup: {},
  time: { conValor: ['-o', '-f', '--output', '--format'] },
  // Los que corren la orden con otra prioridad, otro grupo de procesos o un
  // candado. taskset y chrt reciben antes una máscara o una
  // prioridad; flock, un archivo, y con -c una cadena.
  setsid: {},
  unbuffer: {},
  taskset: { saltar: 1 },
  chrt: { conValor: ['-T', '-P', '-D', '--sched-runtime', '--sched-period', '--sched-deadline'], saltar: 1 },
  ionice: { conValor: ['-c', '-n', '-p', '-P', '-u', '--class', '--classdata', '--pid', '--pgid', '--uid'] },
  flock: { conValor: ['-w', '--timeout', '-E', '--conflict-exit-code'], cadena: ['-c', '--command'], saltar: 1, cadenaDespues: ['-c', '--command'] },
  noglob: {},
  stdbuf: { conValor: ['-i', '-o', '-e', '--input', '--output', '--error'] },
  nice: { conValor: ['-n', '--adjustment'] },
  timeout: { conValor: ['-s', '--signal', '-k', '--kill-after'], saltar: 1 },
  caffeinate: { conValor: ['-w', '-t'] },
  // Lo que xargs pone en lugar de -I {} sale de la entrada: no se conoce.
  // -e, --eof, -l, --max-lines, -i y --replace llevan su valor pegado o
  // ninguno; -i y --replace solos reemplazan {}.
  xargs: { conValor: ['-n', '-P', '-L', '-s', '-E', '-d', '-a', '--max-args', '--max-procs', '--max-chars', '--delimiter', '--arg-file', '--process-slot-var'], reemplazo: ['-I', '-J'], reemplazoOpcional: ['-i', '--replace'] },
  watch: { conValor: ['-n', '--interval'], unir: true },
  npx: { conValor: ['-p', '--package'], cadena: ['-c', '--call'] },
  bunx: { conValor: ['-p', '--package'] },
  pnpx: {},
  // Los de zsh, y los que corren otra orden con otra terminal o arquitectura.
  nocorrect: {},
  '-': {},
  repeat: { saltar: 1 },
  script: { conValor: ['-F', '-t', '-T', '-E'], saltar: 1 },
  screen: { conValor: ['-S', '-c', '-e', '-h', '-L', '-Logfile', '-p', '-s', '-T', '-t', '-X'] },
  arch: { conValor: ['-arch', '-d', '-e'] },
};
// Órdenes de dos palabras que corren otra: npm exec, op run...
const EJECUTORES = { npm: ['exec', 'x'], pnpm: ['exec', 'dlx'], yarn: ['exec', 'dlx'], bun: ['x'], op: ['run'] };
const DOCKER_CON_VALOR = new Set(['-e', '--env', '-v', '--volume', '-p', '--publish', '--name', '-w', '--workdir', '--network', '--net', '-u', '--user', '--env-file', '-l', '--label', '--mount', '--platform', '-h', '--hostname', '--add-host', '--cpus', '-m', '--memory', '--restart', '--pull', '--cap-add', '--cap-drop', '--device', '--dns', '--ipc', '--pid', '--shm-size', '--stop-signal', '--tmpfs', '--ulimit', '--gpus', '--runtime', '--security-opt', '--cidfile', '--link', '--expose', '--label-file', '--detach-keys', '--log-driver', '--log-opt', '--health-cmd']);
const DOCKER_GLOBAL_CON_VALOR = new Set(['--context', '-c', '-H', '--host', '--config', '--log-level', '-f', '--file', '-p', '--project-name', '--profile', '--env-file', '--project-directory']);

// Para una orden de adentro (bash -c, un script): hereda lo que se sabe. Con
// una carpeta, corre en ella.
const estadoHijo = (estado, dir) => ({ ...estadoInicial(dir ?? estado.dir, dir === undefined && estado.dirDesconocido), variables: { ...estado.variables }, ramas: [...estado.ramas], ramaDesconocida: estado.ramaDesconocida });

function revisarOrden(texto, estado, ambiente, profundidad) {
  if (profundidad > 6) return negar(M.profunda);
  let ordenes;
  try {
    ordenes = leerOrden(texto);
  } catch (error) {
    if (error instanceof OrdenIlegible) return negar(M.ilegible(error.message));
    throw error;
  }
  let resultado = null;
  for (const orden of ordenes) {
    resultado = peor(resultado, revisarSimple(orden, estado, ambiente, profundidad));
    if (resultado?.decision === 'negar') return resultado;
  }
  return resultado;
}

// El texto de una orden que se vuelve a leer (bash -c, eval, <<<). Si lleva lo
// que imprime otra orden, ese pedazo no se conoce: queda como «…», y la pared
// lo niega si cae donde va el programa. Lo que imprimen las órdenes de
// SALIDAS_DE_CONFIANZA se toma como una orden inofensiva.
function paraReleer(texto, sustituciones) {
  return sustituciones.length > 0 && sustituciones.every((s) => SALIDAS_DE_CONFIANZA.test(s)) ? texto.replaceAll(DESCONOCIDO, 'true') : texto;
}

function revisarSimple(orden, estado, ambiente, profundidad) {
  // Los archivos de > y >> se buscan desde la carpeta de antes de correr la orden.
  const porSalidas = revisarEscrituras(orden.salidas, estado, ambiente, 'dentro', true);
  return peor(revisarPalabras(orden, estado, ambiente, profundidad), porSalidas);
}

// La terminal expande las llaves sin comillas antes que nada: {-XPUT,ruta}
// son dos palabras, y {gh,pr,merge} es una orden. Un rango ({1..9}) o una
// expansión muy larga quedan como una palabra que no se conoce.
function expandirPalabras(palabras) {
  return palabras.flatMap((p) => {
    if (!p.llaves) return [p];
    const desconocida = [{ ...p, llaves: false, cambia: true, texto: `${p.texto}${DESCONOCIDO}` }];
    if (p.llavesInciertas || /\{[^{}]*\.\.[^{}]*\}/.test(p.texto)) return desconocida;
    const opciones = expandirLlaves(p.texto);
    return opciones.length >= 32 ? desconocida : opciones.map((texto) => ({ ...p, texto, llaves: false }));
  });
}

function revisarPalabras(orden, estado, ambiente, profundidad) {
  let palabras = expandirPalabras(orden.palabras);
  const cabeza = palabras[0];
  if (cabeza && !cabeza.cambia) {
    // La cabeza de un case, un for o un select no corre ninguna orden: lo de
    // adentro llega aparte.
    if (cabeza.texto === 'case') { estado.casos++; return null; }
    if (cabeza.texto === 'esac') { estado.casos = Math.max(0, estado.casos - 1); return null; }
    if (cabeza.texto === 'for' || cabeza.texto === 'select') return null;
  }
  // Dentro de un case, «patrón)» es solo el patrón.
  if (estado.casos > 0 && palabras.length === 1 && (orden.cerradaPor === ')' || orden.cerradaPor === '|')) return null;
  while (palabras.length > 0 && !palabras[0].cambia && RESERVADAS.has(palabras[0].texto)) palabras.shift();
  const asignaciones = {};
  while (palabras.length > 0 && ASIGNACION.test(palabras[0].texto)) {
    const [k, v] = partirAsignacion(palabras.shift().texto);
    asignaciones[k] = v;
  }
  const desenvuelta = quitarEnvoltorios(palabras, asignaciones);
  // Una dirección de base en una variable que recibe la orden (DATABASE_URL=...).
  for (const valor of Object.values(asignaciones)) {
    const r = revisarDirecciones(valor);
    if (r) return r;
  }
  // env -C carpeta orden: la orden de adentro corre en otra carpeta.
  if (desenvuelta.carpeta) {
    const otra = rutaDe(desenvuelta.carpeta, estado, ambiente);
    estado = { ...estadoHijo(estado, otra === null ? estado.dir : path.resolve(otra)), dirDesconocido: otra === null };
  }
  if (desenvuelta.negar) return negar(desenvuelta.negar);
  if (desenvuelta.cadena !== undefined) return revisarOrden(desenvuelta.cadena, estadoHijo(estado), ambiente, profundidad + 1);
  palabras = desenvuelta.palabras;
  if (palabras.length === 0) {
    if (!orden.anidada) Object.assign(estado.variables, asignaciones);
    return null;
  }

  // El programa es el último tramo de la ruta: "$HOME/.cargo/bin/rg" corre rg.
  const primera = palabras[0];
  const tramo = primera.texto.split('/').pop() ?? '';
  if ((primera.cambia || primera.texto.includes(DESCONOCIDO)) && (tramo === '' || /[$…]/.test(tramo))) {
    return negar(primera.texto.includes(DESCONOCIDO) ? M.ordenQueSaleDeOtra : M.programaDesconocido(primera.texto));
  }
  const nombre = programa(tramo);
  const args = palabras.slice(1);
  const textos = args.map((a) => a.texto);
  if (!SOLO_TEXTO.has(nombre)) {
    for (const t of textos) {
      const r = revisarDirecciones(t);
      if (r) return r;
    }
  }
  const variables = { ...ambiente.variables, ...estado.variables, ...asignaciones };
  const r = revisarPrograma(nombre, args, { orden, estado, ambiente, profundidad, variables, asignaciones });
  if (r?.decision === 'negar') return r;
  // Lo que escribe en las rutas que nombra (cp, mv, rm, tee, sed -i...)
  // pregunta antes de tocar la pared.
  const modo = comoEscribe(nombre, textos);
  if (modo === null) return r;
  if (!estado.dirDesconocido && esCarpetaDeLaPared(estado.dir, ambiente)) return peor(r, preguntar(M.carpetaDeLaPared(path.resolve(estado.dir))));
  if (Object.hasOwn(COPIAN, nombre)) return peor(r, revisarCopia(nombre, args, estado, ambiente));
  const porExtraer = Object.hasOwn(EXTRAEN, nombre) ? revisarExtraccion(nombre, args, estado, ambiente) : null;
  return peor(r, peor(porExtraer, revisarEscrituras(args, estado, ambiente, modo, false)));
}

// cd, pushd y popd. Un cd dentro de $(...) no cambia la carpeta de afuera, pero
// sí la de lo que sigue adentro: si va a la copia principal o a una carpeta de
// la pared, la pared deja de saber dónde corre lo que sigue.
function cambiarDeCarpeta(nombre, args, orden, estado, ambiente, asignaciones) {
  const destino = args.find((a) => !/^-[LPe@]+$/.test(a.texto) && a.texto !== '--');
  // Con CDPATH, cd busca una carpeta relativa primero en esas carpetas.
  const conCdpath = (asignaciones.CDPATH ?? estado.variables.CDPATH) !== undefined;
  let nueva = null;
  if (nombre !== 'popd') {
    if (destino === undefined) nueva = ambiente.hogar;
    else if (conCdpath && !/^(\/|~|\.\.?(\/|$))/.test(destino.texto)) nueva = null;
    else if (destino.texto !== '-' && !/^[+-]\d+$/.test(destino.texto)) nueva = rutaDe(destino, estado, ambiente);
  }
  if (orden.anidada) {
    if (nueva === null || esLaCopiaPrincipal(nueva, ambiente) || esCarpetaDeLaPared(nueva, ambiente)) estado.dirDesconocido = true;
  } else if (nueva === null) {
    estado.dirDesconocido = true;
  } else {
    estado.dir = path.resolve(nueva);
    estado.dirDesconocido = false;
  }
  return null;
}

function revisarPrograma(nombre, args, { orden, estado, ambiente, profundidad, variables, asignaciones }) {
  const textos = args.map((a) => a.texto);
  if (nombre === 'cd' || nombre === 'pushd' || nombre === 'popd') return cambiarDeCarpeta(nombre, args, orden, estado, ambiente, asignaciones);
  if (['export', 'declare', 'typeset', 'local', 'readonly'].includes(nombre)) {
    for (const t of textos) {
      if (!ASIGNACION.test(t)) continue;
      const [k, v] = partirAsignacion(t);
      const r = revisarDirecciones(v);
      if (r) return r;
      estado.variables[k] = v;
    }
    return null;
  }
  if (nombre === 'eval') return revisarOrden(paraReleer(textos.join(' '), args.flatMap((a) => a.sustituciones)), estado, ambiente, profundidad + 1);
  if (SHELLS.has(nombre)) return revisarShell(nombre, args, orden, estado, ambiente, profundidad);
  if (nombre === 'find') return revisarFind(args, estado, ambiente, profundidad);
  if (nombre === 'gh') return revisarGh(args, orden, estado, ambiente);
  if (nombre === 'git') return revisarGit(args, orden, estado, ambiente, variables, profundidad);
  if (NOMBRES_DE_CLAUDE.has(nombre)) return revisarClaude(args, estado, asignaciones);
  // node o bun corriendo el programa de Claude Code (…/claude-code/cli.js).
  if (nombre === 'node' || nombre === 'bun') {
    const k = args.findIndex((a) => !a.texto.startsWith('-'));
    if (k >= 0 && CLI_DE_CLAUDE.test(args[k].texto)) return revisarClaude(args.slice(k + 1), estado, asignaciones);
  }
  if (['npm', 'pnpm', 'yarn', 'bun'].includes(nombre)) return revisarScript(nombre, textos, estado, ambiente, profundidad);
  if (nombre === 'supabase') return revisarSupabase(textos);
  if (nombre === 'wrangler') return revisarWrangler(textos);
  if (nombre === 'vercel') return revisarVercel(textos);
  if (['curl', 'wget', 'http', 'https', 'xh', 'xhs'].includes(nombre)) return revisarHttp(nombre, args);
  if (CLIENTES_POSTGRES.has(nombre)) return revisarClientePostgres(args, variables);
  return null;
}

function quitarEnvoltorios(palabras, asignaciones) {
  let resto = palabras;
  // La carpeta donde corre la orden de adentro (env -C, sudo -D).
  let carpeta;
  for (let vuelta = 0; vuelta < 12 && resto.length > 0; vuelta++) {
    if (resto[0].cambia) break;
    const nombre = programa(resto[0].texto);
    const segunda = resto[1]?.texto;
    if (EJECUTORES[nombre]?.includes(segunda)) {
      const r = saltarOpciones(resto.slice(2), { ...ENVOLTORIOS.npx, conValor: [...ENVOLTORIOS.npx.conValor, '--env-file'] }, asignaciones);
      if (r.cadena !== undefined) return { cadena: r.cadena, carpeta };
      resto = r.resto;
      continue;
    }
    if ((nombre === 'pnpm' || nombre === 'yarn') && segunda !== undefined && VIGILADOS.has(programa(segunda))) {
      resto = resto.slice(1);
      continue;
    }
    if (nombre === 'docker' || nombre === 'podman' || nombre === 'docker-compose') {
      const adentro = ordenDeDocker(resto, nombre === 'docker-compose');
      if (adentro === null) break;
      resto = adentro;
      continue;
    }
    if (SIN_LEER.has(nombre)) return { negar: M.envoltorioSinLeer(nombre) };
    const regla = Object.hasOwn(ENVOLTORIOS, nombre) ? ENVOLTORIOS[nombre] : null;
    if (!regla) break;
    const r = saltarOpciones(resto.slice(1), regla, asignaciones);
    if (r.detener) return { palabras: [] };
    if (r.carpeta) carpeta = r.carpeta;
    if (r.cadena !== undefined) return { cadena: r.cadena, carpeta };
    if (regla.unir) return { cadena: paraReleer(r.resto.map((p) => p.texto).join(' '), r.resto.flatMap((p) => p.sustituciones)), carpeta };
    resto = r.reemplazo ? r.resto.map((p) => (p.texto.includes(r.reemplazo) ? { ...p, texto: p.texto.replaceAll(r.reemplazo, DESCONOCIDO), cambia: true, sustituciones: [...p.sustituciones, 'xargs'] } : p)) : r.resto;
    // Sin -I, xargs agrega al final lo que lee de la entrada: una palabra que
    // no se conoce.
    if (nombre === 'xargs' && !r.reemplazo) resto = [...resto, { texto: DESCONOCIDO, cambia: true, sustituciones: ['xargs'] }];
  }
  return { palabras: resto, carpeta };
}

function saltarOpciones(palabras, regla, asignaciones) {
  const conValor = new Set(regla.conValor ?? []);
  const cadena = new Set(regla.cadena ?? []);
  const detener = new Set(regla.detener ?? []);
  const deCarpeta = new Set(regla.carpeta ?? []);
  const deReemplazo = new Set(regla.reemplazo ?? []);
  const deReemplazoOpcional = new Set(regla.reemplazoOpcional ?? []);
  let carpeta;
  let reemplazo;
  let i = 0;
  while (i < palabras.length) {
    const t = palabras[i].texto;
    if (t === '--') { i++; break; }
    if (regla.asignaciones && ASIGNACION.test(t)) {
      const [k, v] = partirAsignacion(t);
      asignaciones[k] = v;
      i++;
      continue;
    }
    if (!t.startsWith('-') || t === '-') break;
    if (detener.has(t)) return { detener: true };
    const bandera = t.split('=')[0];
    if (deCarpeta.has(t)) { carpeta = palabras[i + 1]; i += 2; continue; }
    if (t.includes('=') && deCarpeta.has(bandera)) { carpeta = { ...palabras[i], texto: t.slice(bandera.length + 1) }; i++; continue; }
    if (deReemplazo.has(t)) { reemplazo = palabras[i + 1]?.texto; i += 2; continue; }
    if (deReemplazoOpcional.has(t)) { reemplazo = '{}'; i++; continue; }
    if (t.includes('=') && deReemplazoOpcional.has(bandera)) { reemplazo = t.slice(bandera.length + 1); i++; continue; }
    if (!t.startsWith('--') && t.length > 2 && deReemplazoOpcional.has(t.slice(0, 2))) { reemplazo = t.slice(2); i++; continue; }
    if (t.includes('=') && deReemplazo.has(bandera)) { reemplazo = t.slice(bandera.length + 1); i++; continue; }
    if (!t.startsWith('--') && t.length > 2 && deReemplazo.has(t.slice(0, 2))) { reemplazo = t.slice(2); i++; continue; }
    if (cadena.has(t)) {
      const p = palabras[i + 1];
      return { cadena: p ? paraReleer(p.texto, p.sustituciones) : '', carpeta };
    }
    if (t.includes('=') && cadena.has(bandera)) return { cadena: paraReleer(t.slice(bandera.length + 1), palabras[i].sustituciones), carpeta };
    // Banderas cortas juntas, como getopt: en -ra archivo, -a toma el
    // archivo; en -rn1, -n toma el 1.
    if (/^-[^-]{2,}$/.test(t)) {
      const conSuValor = [...t.slice(1)].findIndex((letra) => conValor.has(`-${letra}`));
      i += conSuValor === t.length - 2 ? 2 : 1;
      continue;
    }
    i += conValor.has(t) ? 2 : 1;
  }
  const resto = palabras.slice(i + (regla.saltar ?? 0));
  // flock archivo -c 'orden': la cadena va después del archivo.
  if ((regla.cadenaDespues ?? []).includes(resto[0]?.texto)) return { cadena: resto[1] ? paraReleer(resto[1].texto, resto[1].sustituciones) : '', carpeta };
  return { resto, carpeta, reemplazo };
}

// Corren otra orden con tantas opciones que la pared no puede leerlas todas:
// strace, y GNU parallel con los suyos (sem, niceload, env_parallel), que
// además corren su orden como una cadena con argumentos que no se conocen.
// Se niegan.
const SIN_LEER = new Set(['strace', 'parallel', 'sem', 'niceload', 'env_parallel']);

// docker run IMAGEN orden..., docker exec CONTENEDOR orden..., docker compose
// run|exec SERVICIO orden...: la orden de adentro corre igual, en un contenedor.
function ordenDeDocker(palabras, esCompose) {
  let i = 1;
  const saltarGlobales = () => {
    while (i < palabras.length && palabras[i].texto.startsWith('-')) i += DOCKER_GLOBAL_CON_VALOR.has(palabras[i].texto) ? 2 : 1;
  };
  saltarGlobales();
  let sub = palabras[i]?.texto;
  if (sub === 'container') { i++; sub = palabras[i]?.texto; }
  if (!esCompose && sub === 'compose') { i++; saltarGlobales(); sub = palabras[i]?.texto; }
  if (sub !== 'run' && sub !== 'exec') return null;
  i++;
  let entrada = null;
  while (i < palabras.length && palabras[i].texto.startsWith('-')) {
    const t = palabras[i].texto;
    if (t === '--entrypoint') { entrada = palabras[i + 1] ?? null; i += 2; continue; }
    if (t.startsWith('--entrypoint=')) { entrada = { ...palabras[i], texto: t.slice('--entrypoint='.length) }; i++; continue; }
    i += DOCKER_CON_VALOR.has(t) ? 2 : 1;
  }
  // La imagen, el contenedor o el servicio.
  i++;
  return [...(entrada ? [entrada] : []), ...palabras.slice(i)];
}

function revisarShell(nombre, args, orden, estado, ambiente, profundidad) {
  let conTexto = false;
  let deEntrada = false;
  let i = 0;
  for (; i < args.length; i++) {
    const t = args[i].texto;
    if (t === '--') { i++; break; }
    if (['-o', '+o', '-O', '+O', '--rcfile', '--init-file'].includes(t)) { i++; continue; }
    if (/^-[A-Za-z]+$/.test(t)) {
      if (t.includes('c')) conTexto = true;
      if (t.includes('s')) deEntrada = true;
      continue;
    }
    if (/^[-+]/.test(t)) continue;
    break;
  }
  const hijo = estadoHijo(estado);
  if (conTexto) return args[i] ? revisarOrden(paraReleer(args[i].texto, args[i].sustituciones), hijo, ambiente, profundidad + 1) : null;
  // Corre un archivo: la pared no lo abre (es una red, no un muro). Con -s, lo
  // que sigue son datos y la orden llega por la entrada.
  if (i < args.length && !deEntrada) return null;
  if (orden.entrada !== null) return revisarOrden(paraReleer(orden.entrada, orden.entradaSustituciones), hijo, ambiente, profundidad + 1);
  if (orden.deTuberia) return negar(M.tuberia(nombre));
  return null;
}

// find -exec orden {} \; corre la orden por cada archivo.
function revisarFind(args, estado, ambiente, profundidad) {
  let resultado = null;
  for (let i = 0; i < args.length; i++) {
    if (!['-exec', '-execdir', '-ok', '-okdir'].includes(args[i].texto)) continue;
    const fin = args.findIndex((a, j) => j > i && (a.texto === ';' || a.texto === '+'));
    const palabras = args.slice(i + 1, fin < 0 ? args.length : fin);
    resultado = peor(resultado, revisarSimple({ palabras, entrada: null, entradaSustituciones: [], salidas: [], deTuberia: false, anidada: true, cerradaPor: null }, estado, ambiente, profundidad + 1));
    if (resultado?.decision === 'negar') return resultado;
  }
  return resultado;
}

// --- GitHub ---

function revisarGh(args, orden, estado, ambiente) {
  const textos = args.map((a) => a.texto);
  const [grupo, sub, tercero] = posicionales(args, new Set(['-R', '--repo', '--hostname']));
  if (grupo?.cambia || sub?.cambia) return negar(M.ghDesconocido);
  const g = grupo?.texto;
  const s = sub?.texto;
  if (g === 'pr' && s === 'merge') return negar(M.unir);
  if (g === 'pr' && s === 'review' && textos.some((t) => t.startsWith('--approve') || /^-[A-Za-z]*a[A-Za-z]*$/.test(t))) return negar(M.aprobar);
  if (g === 'pr' && s === 'checkout') {
    if (!orden.anidada) estado.ramaDesconocida = true;
    return null;
  }
  if (g === 'api') return revisarGhApi(args.slice(args.indexOf(grupo) + 1), estado, ambiente);
  if (g === 'workflow' && ['run', 'enable', 'disable'].includes(s)) return negar(M.flujos);
  if (g === 'run' && s === 'delete') return negar(M.corridas);
  if ((g === 'secret' || g === 'variable') && ['set', 'delete', 'remove'].includes(s)) return negar(M.secretos);
  if (g === 'repo' && ['edit', 'delete', 'rename', 'archive', 'unarchive'].includes(s)) return negar(M.repositorio);
  if (g === 'repo' && s === 'deploy-key' && ['add', 'delete'].includes(tercero?.texto)) return negar(M.repositorio);
  if (g === 'auth' && s === 'status' && textos.some((t) => t === '--show-token' || /^-[A-Za-z]*t[A-Za-z]*$/.test(t))) return negar(M.verLlave);
  if (g === 'auth' && s !== undefined && s !== 'status') return negar(M.cuenta);
  if (g === 'alias' && (s === 'set' || s === 'import')) return negar(M.alias);
  // Lo que gh baja a una carpeta o a un archivo (release download -D, run download -D).
  return revisarOpcionesQueEscriben(args, GH_ESCRIBE_EN, estado, ambiente);
}

// Las escrituras de gh api que una sesión sí puede hacer: comentar, responder,
// revisar sin aprobar, reaccionar y pedir revisión. Todo lo demás se niega.
const R = '[^/]+/[^/]+';
const ESCRITURAS_PERMITIDAS = [
  { metodos: ['POST'], patron: new RegExp(`^repos/${R}/issues/\\d+/comments$`) },
  { metodos: ['PATCH'], patron: new RegExp(`^repos/${R}/issues/comments/\\d+$`) },
  { metodos: ['POST'], patron: new RegExp(`^repos/${R}/pulls/\\d+/comments$`) },
  { metodos: ['POST'], patron: new RegExp(`^repos/${R}/pulls/\\d+/comments/\\d+/replies$`) },
  { metodos: ['PATCH'], patron: new RegExp(`^repos/${R}/pulls/comments/\\d+$`) },
  { metodos: ['POST'], patron: new RegExp(`^repos/${R}/pulls/\\d+/reviews$`), revision: true },
  { metodos: ['POST'], patron: new RegExp(`^repos/${R}/pulls/\\d+/requested_reviewers$`) },
  { metodos: ['POST', 'DELETE'], patron: new RegExp(`^repos/${R}/(issues|pulls)/(\\d+|comments/\\d+)/reactions(/\\d+)?$`) },
  { metodos: ['POST'], patron: new RegExp(`^repos/${R}/issues/\\d+/labels$`) },
];
const MUTACIONES_PERMITIDAS = new Set(['addComment', 'updateIssueComment', 'addPullRequestReview', 'submitPullRequestReview', 'addPullRequestReviewComment', 'addPullRequestReviewThread', 'addPullRequestReviewThreadReply', 'updatePullRequestReviewComment', 'resolveReviewThread', 'unresolveReviewThread', 'addReaction', 'removeReaction', 'requestReviews', 'markPullRequestReadyForReview', 'convertPullRequestToDraft', 'minimizeComment']);
const GH_API_CON_VALOR = new Set(['-H', '--header', '-q', '--jq', '-t', '--template', '--cache', '--hostname', '-p', '--preview']);
// Las banderas cortas de gh api. Van juntas como en cualquier programa de Go
// (-iXPUT es -i y -X PUT): las que llevan valor toman el resto de la palabra o
// la siguiente.
const GH_API_CORTAS_SIN_VALOR = new Set(['i']);
const GH_API_CORTAS_CON_VALOR = new Set(['X', 'f', 'F', 'H', 'q', 't', 'p']);

// Separa las banderas cortas juntas. null: una que gh api no tiene, o que
// sale de una variable.
function separarCortas(args) {
  const separadas = [];
  let soloPalabras = false;
  for (const p of args) {
    const t = p.texto;
    if (soloPalabras || !/^-[^-]/.test(t)) {
      if (t === '--') soloPalabras = true;
      separadas.push(p);
      continue;
    }
    for (let j = 1; j < t.length; j++) {
      const c = t[j];
      if (GH_API_CORTAS_SIN_VALOR.has(c)) { separadas.push({ ...p, texto: `-${c}`, cambia: false }); continue; }
      if (!GH_API_CORTAS_CON_VALOR.has(c)) return null;
      separadas.push({ ...p, texto: `-${c}`, cambia: false });
      if (j + 1 < t.length) separadas.push({ ...p, texto: t.slice(j + 1) });
      break;
    }
  }
  return separadas;
}

function revisarGhApi(argsJuntos, estado, ambiente) {
  const args = separarCortas(argsJuntos);
  if (args === null) return negar(M.ghDesconocido);
  let metodo = null;
  let archivo = null;
  let ruta = null;
  let soloPalabras = false;
  const campos = [];
  for (let i = 0; i < args.length; i++) {
    const p = args[i];
    const t = p.texto;
    if (t === '-X' || t === '--method') {
      const v = args[++i];
      if (v?.cambia) return negar(M.ghDesconocido);
      metodo = (v?.texto ?? '').toUpperCase();
      continue;
    }
    if (t.startsWith('--method=') || /^-X./.test(t)) {
      if (p.cambia) return negar(M.ghDesconocido);
      metodo = t.slice(t.startsWith('-X') ? 2 : '--method='.length).toUpperCase();
      continue;
    }
    if (['-f', '--raw-field', '-F', '--field'].includes(t)) {
      const v = args[++i];
      campos.push({ tipado: t === '-F' || t === '--field', par: v?.texto ?? '', cambia: Boolean(v?.cambia) });
      continue;
    }
    if (t.startsWith('--raw-field=') || t.startsWith('--field=')) { campos.push({ tipado: t.startsWith('--field='), par: t.slice(t.indexOf('=') + 1), cambia: p.cambia }); continue; }
    if (/^-[fF]./.test(t)) { campos.push({ tipado: t[1] === 'F', par: t.slice(2), cambia: p.cambia }); continue; }
    if (t === '--input') { archivo = args[++i]?.texto ?? ''; continue; }
    if (t.startsWith('--input=')) { archivo = t.slice('--input='.length); continue; }
    // Una cabecera que cambia el método no se manda.
    if (t === '-H' || t === '--header') {
      if (/method/i.test(args[++i]?.texto ?? '')) return negar(M.ghDesconocido);
      continue;
    }
    if (/^--header=/.test(t) && /method/i.test(t)) return negar(M.ghDesconocido);
    if (GH_API_CON_VALOR.has(t)) { i++; continue; }
    if (t === '--' && !soloPalabras) { soloPalabras = true; continue; }
    if (t.startsWith('-') && !soloPalabras) continue;
    // Una palabra que sale de una variable o de otra orden, o una segunda
    // dirección ({-X,PUT} la parte en dos), puede traer banderas que la pared
    // no ve: -X PUT, -f state=closed.
    if (p.cambia || ruta !== null) return negar(M.ghDesconocido);
    ruta = t;
  }
  if (ruta === null) return null;
  const campo = (nombre) => campos.find((c) => c.par.startsWith(`${nombre}=`));
  const limpia = ruta.replace(/^\//, '').replace(/[?#].*$/, '');

  if (limpia === 'graphql') {
    const consulta = campo('query');
    if (!consulta || consulta.cambia || archivo !== null || (consulta.tipado && consulta.par.startsWith('query=@'))) return negar(M.graphqlSinVer);
    if (campos.some((c) => /=APPROVE$/i.test(c.par) || (c.cambia && /^\w*event=/i.test(c.par)))) return negar(M.aprobar);
    return revisarGraphql(consulta.par.slice('query='.length));
  }

  const efectivo = metodo ?? (campos.length > 0 || archivo !== null ? 'POST' : 'GET');
  if (efectivo === 'GET' || efectivo === 'HEAD') return null;
  const solicitud = revisarSolicitud(efectivo, ruta, limpia, campos, archivo, estado, ambiente);
  if (solicitud !== undefined) return solicitud;
  const permitida = ESCRITURAS_PERMITIDAS.find(({ metodos, patron }) => metodos.includes(efectivo) && patron.test(limpia));
  if (!permitida) return negar(M.ghApi);
  if (permitida.revision) {
    const evento = campo('event');
    if (evento?.cambia || /^APPROVE$/i.test(evento?.par.slice('event='.length) ?? '')) return negar(M.aprobar);
    if (archivo === '-') return negar(M.revisionPorTuberia);
    if (archivo !== null) {
      const contenido = ambiente.leerArchivo(path.resolve(estado.dir, archivo));
      if (contenido === null || /"event"\s*:\s*"APPROVE"/i.test(contenido)) return negar(M.aprobar);
    }
  }
  return null;
}

// La solicitud por REST. En la nube gh pr no anda (usa GraphQL, y el entorno
// solo deja REST): una sesión abre su solicitud solo en borrador, desde su rama
// claude/… (decisión 3 de arquitectura/propuestas/desarrollo-aumentado.md y
// arquitectura/propuestas/sesiones-abren-solicitudes.md), y después le cambia
// solo el título y la descripción. Cada campo va escrito en la orden, sin
// variables ni otras órdenes. El texto largo puede salir de un archivo
// (-F body=@cuerpo.md) de la copia de trabajo que el repositorio no ignore:
// el repositorio es público, y las llaves viven en .env y *.local.md.
// undefined: no es abrir ni cambiar una solicitud.
const ABRIR_SOLICITUD = new RegExp(`^repos/${R}/pulls$`);
const CAMBIAR_SOLICITUD = new RegExp(`^repos/${R}/pulls/\\d+$`);
const CAMPOS_AL_ABRIR = new Set(['title', 'body', 'head', 'base', 'draft']);
const CAMPOS_AL_CAMBIAR = new Set(['title', 'body']);
const CAMPOS_DE_TEXTO = new Set(['title', 'body']);
const RAMA_DE_SESION = /^claude\/[^\s:]+$/;

function revisarSolicitud(metodo, ruta, limpia, campos, archivo, estado, ambiente) {
  const abrir = metodo === 'POST' && ABRIR_SOLICITUD.test(limpia);
  if (!abrir && !(metodo === 'PATCH' && CAMBIAR_SOLICITUD.test(limpia))) return undefined;
  if (archivo !== null || /[?#]/.test(ruta)) return negar(M.solicitudSinVer);
  const ramas = [];
  const borradores = [];
  for (const c of campos) {
    const igual = c.par.indexOf('=');
    const nombre = igual < 0 ? '' : c.par.slice(0, igual);
    const valor = c.par.slice(igual + 1);
    if (!/^[a-z_]+$/.test(nombre) || c.cambia) return negar(M.solicitudSinVer);
    if (!(abrir ? CAMPOS_AL_ABRIR : CAMPOS_AL_CAMBIAR).has(nombre)) return negar(abrir ? M.solicitudAlAbrir : M.solicitudAlCambiar);
    // Con -F, «@ruta» manda lo que tiene el archivo.
    if (c.tipado && valor.startsWith('@')) {
      if (!CAMPOS_DE_TEXTO.has(nombre)) return negar(M.solicitudSinVer);
      if (!sePuedePublicar(valor.slice(1), estado, ambiente)) return negar(M.solicitudArchivo(valor.slice(1)));
    }
    if (nombre === 'head') ramas.push(valor);
    if (nombre === 'draft') borradores.push(c);
  }
  if (!abrir) return null;
  if (ramas.length === 0 || !ramas.every((r) => RAMA_DE_SESION.test(r))) return negar(M.solicitudRama);
  // Todos los draft, por si viene más de uno: gh manda el último.
  const enBorrador = borradores.length > 0 && borradores.every((c) => c.tipado && c.par === 'draft=true');
  return enBorrador ? null : negar(M.solicitudBorrador);
}

// Un archivo que se puede publicar: dentro de la copia de trabajo donde corre
// la orden (con los enlaces resueltos), fuera de .git y no ignorado por el
// repositorio. Si git no responde, no se puede saber: no.
function sePuedePublicar(ruta, estado, ambiente) {
  if (ruta === '' || ruta === '-' || estado.dirDesconocido) return false;
  const copia = ambiente.git(estado.dir, ['rev-parse', '--show-toplevel']);
  if (copia === null) return false;
  const relativa = path.relative(ambiente.real(path.resolve(copia)), ambiente.real(path.resolve(estado.dir, ruta)));
  if (relativa === '' || relativa.startsWith('..') || path.isAbsolute(relativa) || relativa.split(path.sep)[0] === '.git') return false;
  // ls-files nombra el archivo solo si está en el repositorio o se puede
  // agregar; uno ignorado, uno que no existe o un error no devuelven nada.
  const posix = relativa.split(path.sep).join('/');
  const salida = ambiente.git(copia, ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', `:(literal)${posix}`]);
  return salida !== null && salida.split('\0').includes(posix);
}

function revisarGraphql(consulta) {
  const limpia = consulta.replace(/"""[\s\S]*?"""|"(?:[^"\\]|\\.)*"/g, '""').replace(/#[^\n]*/g, '');
  if (!/\bmutation\b/.test(limpia)) return null;
  if (/\bAPPROVE\b/.test(limpia)) return negar(M.aprobar);
  const campos = camposDeMutacion(limpia);
  if (campos === null) return negar(M.graphqlSinVer);
  return campos.every((c) => MUTACIONES_PERMITIDAS.has(c)) ? null : negar(M.ghApi);
}

// Los nombres que una mutación de GraphQL llama en su primer nivel.
function camposDeMutacion(texto) {
  const campos = [];
  const re = /\bmutation\b/g;
  let m;
  while ((m = re.exec(texto))) {
    let i = m.index + m[0].length;
    let parentesis = 0;
    while (i < texto.length && !(texto[i] === '{' && parentesis === 0)) {
      if (texto[i] === '(') parentesis++;
      if (texto[i] === ')') parentesis--;
      i++;
    }
    if (i >= texto.length) return null;
    i++;
    let profundidad = 1;
    while (i < texto.length && profundidad > 0) {
      const c = texto[i];
      if (c === '{') { profundidad++; i++; continue; }
      if (c === '}') { profundidad--; i++; continue; }
      if (c === '(') {
        let p = 1;
        i++;
        while (i < texto.length && p > 0) {
          if (texto[i] === '(') p++;
          if (texto[i] === ')') p--;
          i++;
        }
        continue;
      }
      if (profundidad === 1 && /[A-Za-z_]/.test(c)) {
        const id = /^[A-Za-z_][A-Za-z0-9_]*/.exec(texto.slice(i))[0];
        i += id.length;
        const alias = /^\s*:/.exec(texto.slice(i));
        if (alias) { i += alias[0].length; continue; }
        campos.push(id);
        continue;
      }
      i++;
    }
    if (profundidad !== 0) return null;
    re.lastIndex = i;
  }
  return campos;
}

// Lo que git hace sin cambiar los archivos de la carpeta: mirar, traer, anotar
// y subir. Lo demás (pull, checkout, reset, stash...) en la copia principal
// cambiaría la pared de todas las sesiones: se pregunta.
const GIT_NO_TOCA_ARCHIVOS = new Set(['status', 'log', 'show', 'diff', 'fetch', 'rev-parse', 'reflog', 'merge-base', 'ls-files', 'ls-tree', 'ls-remote', 'cat-file', 'describe', 'shortlog', 'blame', 'annotate', 'grep', 'remote', 'config', 'worktree', 'branch', 'tag', 'notes', 'show-ref', 'for-each-ref', 'symbolic-ref', 'rev-list', 'name-rev', 'count-objects', 'fsck', 'gc', 'prune', 'maintenance', 'help', 'version', 'var', 'check-ignore', 'check-attr', 'check-ref-format', 'verify-commit', 'verify-tag', 'whatchanged', 'range-diff', 'cherry', 'show-branch', 'add', 'commit', 'push', 'archive', 'bundle', 'format-patch', 'request-pull', 'difftool', 'stash list', 'stash show', 'submodule status', 'submodule summary']);

// La configuración de git la comparten la copia principal y todas las copias
// de trabajo: de ahí sale de dónde trae los cambios (el remoto) y qué
// programas corre git solo (alias, ganchos, editor). Cambiarla se pregunta.
const CONFIG_LEE = new Set(['get', 'list', '--get', '--get-all', '--get-regexp', '--get-urlmatch', '--get-color', '--get-colorbool', '-l', '--list']);
const CONFIG_ESCRIBE = new Set(['set', 'unset', 'rename-section', 'remove-section', 'edit', '--unset', '--unset-all', '--add', '--replace-all', '--rename-section', '--remove-section', '-e', '--edit']);
const CONFIG_CON_VALOR = new Set(['--file', '-f', '--blob', '--type', '--default', '--comment', '--value']);
const REMOTO_QUE_ESCRIBE = new Set(['add', 'set-url', 'remove', 'rm', 'rename', 'set-head', 'set-branches']);
// Las claves de git -c que corren un programa: se revisa el programa.
const GIT_CLAVES_QUE_CORREN = /^(core\.(fsmonitor|pager|editor|sshcommand|askpass|gitproxy)|pager\..+|sequence\.editor|diff\.external|diff\..+\.(textconv|command)|merge\..+\.driver|filter\..+\.(clean|smudge|process)|gpg(\..+)?\.program|credential(\..+)?\.helper|uploadpack\.packobjectshook)$/i;
// Las que traen ganchos u otra configuración desde un archivo: se preguntan.
const GIT_CLAVES_QUE_PREGUNTAN = /^(core\.hookspath|include\.path|includeif\..+\.path)$/i;

function escribeConfig(args) {
  const textos = args.map((a) => a.texto.split('=')[0]);
  if (textos.some((t) => CONFIG_ESCRIBE.has(t))) return true;
  if (textos.some((t) => CONFIG_LEE.has(t))) return false;
  return posicionales(args, CONFIG_CON_VALOR).length >= 2;
}

const palabraDeValor = (texto) => ({ texto, cambia: /[$…]/.test(texto), sustituciones: [] });

function revisarGit(args, orden, estado, ambiente, variables, profundidad) {
  if (profundidad > 6) return negar(M.profunda);
  // Dónde corre git (-C) y la carpeta cuyos archivos cambia (--work-tree o
  // GIT_WORK_TREE). null: sale de algo que la pared no conoce.
  let dir = estado.dirDesconocido ? null : estado.dir;
  let arbol = variables.GIT_WORK_TREE === undefined ? undefined : palabraDeValor(variables.GIT_WORK_TREE);
  const config = [];
  let i = 0;
  for (; i < args.length; i++) {
    const t = args[i].texto;
    if (t === '-C') { dir = rutaEn(args[++i], dir, estado, ambiente); continue; }
    if (t === '-c') { if (args[i + 1]) config.push(args[++i]); continue; }
    if (t === '--work-tree') { arbol = args[++i] ?? arbol; continue; }
    if (t.startsWith('--work-tree=')) { arbol = { ...args[i], texto: t.slice('--work-tree='.length) }; continue; }
    if (['--git-dir', '--namespace', '--super-prefix', '--config-env'].includes(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    break;
  }
  // git lee el árbol después de todos los -C.
  const lugar = arbol === undefined ? dir : rutaEn(arbol, dir, estado, ambiente);
  const enGit = { ...estado, dir: dir ?? estado.dir, dirDesconocido: dir === null };
  // Un subcomando que sale de una variable o de otra orden puede ser push.
  if (args[i]?.cambia) return negar(M.gitDesconocido);
  const sub = args[i]?.texto;
  const resto = args.slice(i + 1);

  let resultado = null;
  for (const entrada of config) {
    resultado = peor(resultado, revisarClaveDeUnaVez(entrada, enGit, ambiente, profundidad));
    if (resultado?.decision === 'negar') return resultado;
  }
  // Un alias de -c que se usa en esta misma orden: se revisa lo que corre.
  const alias = config.map((p) => /^alias\.([^=]+)=(.*)$/is.exec(p.texto)).find((m) => m && m[1].toLowerCase() === sub?.toLowerCase());
  if (alias) {
    if (alias[2].startsWith('!')) return peor(resultado, revisarOrden(alias[2].slice(1), estadoHijo(enGit), ambiente, profundidad + 1));
    let palabras;
    try {
      palabras = leerOrden(alias[2])[0]?.palabras ?? [];
    } catch (error) {
      if (error instanceof OrdenIlegible) return negar(M.ilegible(error.message));
      throw error;
    }
    return peor(resultado, revisarGit([...palabras, ...resto], orden, enGit, ambiente, variables, profundidad + 1));
  }

  if ((sub === 'checkout' || sub === 'switch') && !orden.anidada) anotarCambioDeRama(resto, estado);
  if (sub === 'branch' && !orden.anidada && resto.some((a) => ['-m', '-M', '--move'].includes(a.texto))) estado.ramaDesconocida = true;
  const segunda = resto.find((a) => !a.texto.startsWith('-'))?.texto;
  if ((sub === 'config' && escribeConfig(resto)) || (sub === 'remote' && REMOTO_QUE_ESCRIBE.has(segunda))) return peor(resultado, preguntar(M.configDeGit));
  const tocaArchivos = sub !== undefined && !GIT_NO_TOCA_ARCHIVOS.has(sub) && !GIT_NO_TOCA_ARCHIVOS.has(`${sub} ${segunda}`);
  if (tocaArchivos && lugar === null) return peor(resultado, preguntar(M.copiaQuizas));
  if (tocaArchivos && esLaCopiaPrincipal(lugar, ambiente)) return peor(resultado, preguntar(M.copiaPrincipal(laPared(ambiente).proyecto)));
  resultado = peor(resultado, revisarOpcionesQueEscriben(resto, GIT_ESCRIBE_EN, enGit, ambiente));
  if (sub !== 'push' || resultado?.decision === 'negar') return resultado;
  return peor(resultado, revisarSubida(resto, dir, config, estado, ambiente));
}

// Una carpeta escrita en una orden, relativa a otra que puede no conocerse.
function rutaEn(palabra, dir, estado, ambiente) {
  if (palabra === undefined) return dir;
  const ruta = rutaDe(palabra, { ...estado, dir: dir ?? estado.dir, dirDesconocido: dir === null }, ambiente);
  return ruta === null ? null : path.resolve(ruta);
}

function revisarClaveDeUnaVez(entrada, estado, ambiente, profundidad) {
  if (entrada.cambia) return preguntar(M.configDeGit);
  const igual = entrada.texto.indexOf('=');
  const nombre = igual < 0 ? entrada.texto : entrada.texto.slice(0, igual);
  const valor = igual < 0 ? '' : entrada.texto.slice(igual + 1);
  if (GIT_CLAVES_QUE_CORREN.test(nombre)) return revisarOrden(valor.replace(/^!/, ''), estadoHijo(estado), ambiente, profundidad + 1);
  if (GIT_CLAVES_QUE_PREGUNTAN.test(nombre)) return preguntar(M.configDeGit);
  return null;
}

// git push: qué rama sube y adónde. dir es null si no se sabe dónde corre.
function revisarSubida(resto, dir, config, estado, ambiente) {
  const preguntarGit = (consulta) => (dir === null ? null : ambiente.git(dir, [...config.flatMap((p) => ['-c', p.texto]), ...consulta]));
  // La rama que se sube cuando no se nombra: la de la sesión, o la que dejó un
  // checkout anterior en la misma orden.
  const subeLaActual = () => {
    if (estado.ramaDesconocida) return negar(M.cambiaDeRama);
    if (dir === null) return negar(M.ramaVariable);
    const ramas = [preguntarGit(['symbolic-ref', '--quiet', '--short', 'HEAD']), ...estado.ramas];
    return ramas.some((r) => r && RAMAS_PROTEGIDAS.has(r)) ? negar(M.subirAMain) : null;
  };

  const banderas = new Set();
  const posicionalesPush = [];
  for (let j = 0; j < resto.length; j++) {
    const t = resto[j].texto;
    if (t === '--') { posicionalesPush.push(...resto.slice(j + 1)); break; }
    if (['--repo', '--receive-pack', '--exec', '-o', '--push-option'].includes(t)) { j++; continue; }
    if (t.startsWith('--')) { banderas.add(t.split('=')[0]); continue; }
    if (t.startsWith('-') && t.length > 1) { for (const letra of t.slice(1)) banderas.add(`-${letra}`); continue; }
    posicionalesPush.push(resto[j]);
  }
  if (['--mirror', '--all', '--branches', '--prune'].some((b) => banderas.has(b))) return negar(M.subirVarias);
  const refspecs = posicionalesPush.slice(1);
  if (refspecs.length === 0) {
    // Sin decir qué rama: git sube la de la sesión, adonde diga su configuración.
    const r = subeLaActual();
    if (r) return r;
    const destino = preguntarGit(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{push}']);
    return destino && RAMAS_PROTEGIDAS.has(destino.slice(destino.indexOf('/') + 1)) ? negar(M.subirAMain) : null;
  }
  const borrar = banderas.has('--delete') || banderas.has('-d');
  for (const refspec of refspecs) {
    if (refspec.cambia) {
      // git push origin "$(git branch --show-current)" sube la rama de la sesión.
      if (esLaRamaActual(refspec)) {
        const r = subeLaActual();
        if (r) return r;
        continue;
      }
      return negar(M.ramaVariable);
    }
    const destino = destinoDeRefspec(refspec.texto, borrar);
    if (destino === 'HEAD') {
      const r = subeLaActual();
      if (r) return r;
      continue;
    }
    // «:» o «+:» sube todas las ramas que coinciden; un patrón con * puede incluir main.
    if (destino === '' || destino.includes('*')) return negar(M.subirVarias);
    if (RAMAS_PROTEGIDAS.has(destino)) return negar(M.subirAMain);
  }
  return null;
}

const ORDENES_DE_LA_RAMA_ACTUAL = /^\s*git\s+(branch\s+--show-current|rev-parse\s+--abbrev-ref\s+HEAD|symbolic-ref\s+(--short\s+HEAD|--quiet\s+--short\s+HEAD))\s*$/;
const esLaRamaActual = (palabra) => palabra.texto === DESCONOCIDO && palabra.sustituciones.length === 1 && ORDENES_DE_LA_RAMA_ACTUAL.test(palabra.sustituciones[0]);

// Qué rama deja un checkout o un switch. Si no se puede saber, la pared lo anota.
function anotarCambioDeRama(args, estado) {
  const textos = args.map((a) => a.texto);
  if (args.some((a) => a.cambia)) { estado.ramaDesconocida = true; return; }
  // checkout -- archivo: trae archivos, no cambia de rama.
  if (textos.includes('--')) return;
  const crear = textos.findIndex((t) => ['-b', '-B', '-c', '-C', '--create', '--force-create', '--orphan'].includes(t));
  if (crear >= 0) { estado.ramas.push(textos[crear + 1] ?? ''); return; }
  if (textos.some((t) => t === '-' || t === '--detach' || t === '-d')) { estado.ramaDesconocida = true; return; }
  const rama = textos.find((t) => !t.startsWith('-'));
  if (rama !== undefined) estado.ramas.push(rama);
}

// La rama de GitHub que cambia un refspec: «origen:destino», «+rama», «:rama»
// (borrar). Devuelve HEAD cuando es la rama de la sesión. Un destino corto lo
// completa git con las reglas de rev-parse: heads/main es refs/heads/main.
function destinoDeRefspec(refspec, borrar) {
  const s = refspec.replace(/^\+/, '');
  const dosPuntos = s.indexOf(':');
  const destino = borrar || dosPuntos < 0 ? s : s.slice(dosPuntos + 1) || s.slice(0, dosPuntos);
  if (destino === '@') return 'HEAD';
  return destino.startsWith('refs/heads/') ? destino.slice('refs/heads/'.length) : destino.replace(/^heads\//, '');
}

// --- Scripts de package.json ---

function revisarScript(nombre, args, estado, ambiente, profundidad) {
  let dir = estado.dir;
  const resto = [];
  let despuesDeGuiones = [];
  // pnpm corre el script en otros paquetes del espacio de trabajo con --filter
  // (-F) o -r, y en su raíz con -w (que en pnpm no lleva valor).
  const donde = { filtros: [], recursivo: false, enLaRaiz: false };
  for (let i = 0; i < args.length; i++) {
    const t = args[i];
    if (t === '--') { despuesDeGuiones = args.slice(i + 1); break; }
    if (['--prefix', '-C', '--dir', '--cwd'].includes(t)) { dir = path.resolve(dir, args[++i] ?? '.'); continue; }
    if (/^--(prefix|dir|cwd)=/.test(t)) { dir = path.resolve(dir, t.slice(t.indexOf('=') + 1)); continue; }
    if (nombre === 'pnpm') {
      if (t === '--filter' || t === '-F') { donde.filtros.push(args[++i] ?? ''); continue; }
      if (t.startsWith('--filter=')) { donde.filtros.push(t.slice('--filter='.length)); continue; }
      if (t === '-r' || t === '--recursive') { donde.recursivo = true; continue; }
      if (t === '-w' || t === '--workspace-root') { donde.enLaRaiz = true; continue; }
    }
    if (['-w', '--workspace', '--filter'].includes(t)) { i++; continue; }
    if (!t.startsWith('-')) resto.push(t);
  }
  const [sub, ...despues] = resto;
  let script;
  let extras = despues;
  if (['run', 'run-script', 'rum', 'urn'].includes(sub)) [script, ...extras] = despues;
  else if (['test', 't', 'tst'].includes(sub)) script = 'test';
  else if (['start', 'stop', 'restart'].includes(sub)) script = sub;
  else if (nombre !== 'npm') script = sub;
  if (!script) return null;
  // Lo que va después del nombre del script se le suma a su orden.
  extras = [...extras, ...despuesDeGuiones];
  const paquetes = dondeCorre(dir, donde, ambiente);
  if (paquetes === null) return negar(M.paquetesSinVer);
  let resultado = null;
  for (const { contenido, carpeta } of paquetes) {
    if (contenido === null) continue;
    let scripts;
    try {
      scripts = JSON.parse(contenido).scripts ?? {};
    } catch {
      continue;
    }
    // npm corre también el pre y el post de cada script.
    for (const cual of [`pre${script}`, script, `post${script}`]) {
      if (typeof scripts[cual] !== 'string') continue;
      const texto = cual === script && extras.length > 0 ? `${scripts[cual]} ${extras.join(' ')}` : scripts[cual];
      resultado = peor(resultado, revisarOrden(texto, estadoHijo(estado, carpeta), ambiente, profundidad + 1));
      if (resultado?.decision === 'negar') return resultado;
    }
  }
  return resultado;
}

// Los package.json donde corre el script: el de la carpeta de la orden o, con
// --filter, -r o -w de pnpm, los del espacio de trabajo. Un filtro que es el
// nombre o la carpeta de un paquete elige ese paquete; uno con patrón («*»,
// «...», «!», «^», «[») los elige todos, raíz incluida: revisar de más no deja
// pasar nada. -r corre en todos menos la raíz, como pnpm. null si la pared no
// sabe abrir un patrón de pnpm-workspace.yaml.
function dondeCorre(dir, { filtros, recursivo, enLaRaiz }, ambiente) {
  if (filtros.length === 0 && !recursivo && !enLaRaiz) return [buscarPackageJson(dir, ambiente)];
  const espacio = espacioDeTrabajo(dir, ambiente);
  if (espacio === null) return [buscarPackageJson(dir, ambiente)];
  const leer = (carpeta) => ({ carpeta, contenido: ambiente.leerArchivo(path.join(carpeta, 'package.json')) });
  const raiz = leer(espacio.raiz);
  if (filtros.length === 0 && !recursivo) return [raiz];
  const carpetas = carpetasDePaquetes(espacio, ambiente);
  if (carpetas === null) return null;
  const paquetes = carpetas.map(leer).filter((p) => p.contenido !== null);
  const elegidos = new Set(enLaRaiz ? [raiz] : []);
  if (recursivo && filtros.length === 0) for (const p of paquetes) elegidos.add(p);
  for (const filtro of filtros) {
    const todos = [raiz, ...paquetes];
    if (!/^[\w@./{}-]+$/.test(filtro) || filtro.includes('...')) {
      for (const p of todos) elegidos.add(p);
      continue;
    }
    const sinLlaves = filtro.replace(/^\{(.*)\}$/, '$1');
    const esCarpeta = sinLlaves !== filtro || /^\.\.?(\/|$)/.test(filtro);
    const carpeta = path.resolve(dir, sinLlaves);
    for (const p of todos) if (esCarpeta ? p.carpeta === carpeta : nombreDelPaquete(p.contenido) === filtro) elegidos.add(p);
  }
  return [...elegidos];
}

const nombreDelPaquete = (contenido) => {
  try {
    return JSON.parse(contenido ?? 'null')?.name ?? null;
  } catch {
    return null;
  }
};

// La raíz del espacio de trabajo de pnpm (donde está pnpm-workspace.yaml) y sus
// patrones de paquetes, buscando hacia arriba. null fuera de uno.
function espacioDeTrabajo(dir, ambiente) {
  let actual = dir;
  for (let vuelta = 0; vuelta < 40; vuelta++) {
    const yaml = ambiente.leerArchivo(path.join(actual, 'pnpm-workspace.yaml'));
    if (yaml !== null) return { raiz: actual, patrones: patronesDePaquetes(yaml) };
    const arriba = path.dirname(actual);
    if (arriba === actual) return null;
    actual = arriba;
  }
  return null;
}

// La lista «packages:» de pnpm-workspace.yaml, un patrón por línea.
function patronesDePaquetes(yaml) {
  const patrones = [];
  let dentro = false;
  for (const linea of yaml.split('\n')) {
    if (/^packages:\s*$/.test(linea)) { dentro = true; continue; }
    if (!dentro || /^\s*(#.*)?$/.test(linea)) continue;
    const item = /^\s+-\s*["']?([^"'#]+?)["']?\s*(#.*)?$/.exec(linea);
    if (!item) break;
    patrones.push(item[1].trim());
  }
  return patrones;
}

// Las carpetas de los paquetes: «a/b» es esa carpeta y «a/b/*», cada una de las
// de a/b. Un patrón que excluye («!a») se salta: revisar de más no deja pasar
// nada. null si hay otro patrón («**», «a*b») o no se pueden leer las carpetas.
function carpetasDePaquetes({ raiz, patrones }, ambiente) {
  const carpetas = [];
  for (const patron of patrones) {
    if (patron.startsWith('!')) continue;
    const tramos = patron.replace(/^\.\//, '').replace(/\/$/, '').split('/');
    const todas = tramos.at(-1) === '*';
    const fijos = todas ? tramos.slice(0, -1) : tramos;
    if (fijos.some((t) => /[*?[\]{}!]/.test(t))) return null;
    const base = path.join(raiz, ...fijos);
    if (!todas) { carpetas.push(base); continue; }
    const hijas = ambiente.carpetas?.(base);
    if (!hijas) return null;
    for (const hija of hijas) carpetas.push(path.join(base, hija));
  }
  return carpetas;
}

// npm busca el package.json subiendo de carpeta.
function buscarPackageJson(dir, ambiente) {
  let actual = dir;
  for (let vuelta = 0; vuelta < 40; vuelta++) {
    const contenido = ambiente.leerArchivo(path.join(actual, 'package.json'));
    if (contenido !== null) return { contenido, carpeta: actual };
    const arriba = path.dirname(actual);
    if (arriba === actual) break;
    actual = arriba;
  }
  return { contenido: null, carpeta: dir };
}

// --- Bases de datos ---

const PSQL_CON_VALOR = new Set(['-c', '--command', '-f', '--file', '-U', '--username', '-p', '--port', '-o', '--output', '-v', '--set', '--variable', '-P', '--pset', '-L', '--log-file']);

function revisarClientePostgres(args, variables) {
  const hosts = [];
  let servicio = false;
  const sumar = (palabra) => {
    if (palabra.cambia) return negar(M.baseDesconocida(palabra.texto));
    const r = destinosDeConexion(palabra.texto);
    hosts.push(...r.hosts);
    servicio ||= r.servicio;
    return null;
  };
  for (let i = 0; i < args.length; i++) {
    const p = args[i];
    const t = p.texto;
    if (t === '-h' || t === '--host') { hosts.push(args[++i]?.texto ?? ''); continue; }
    if (t.startsWith('--host=')) { hosts.push(t.slice('--host='.length)); continue; }
    if (/^-h./.test(t)) { hosts.push(t.slice(2)); continue; }
    let r = null;
    if (t === '-d' || t === '--dbname') r = sumar(args[++i] ?? { texto: '', cambia: false });
    else if (t.startsWith('--dbname=')) r = sumar({ ...p, texto: t.slice('--dbname='.length) });
    else if (PSQL_CON_VALOR.has(t)) { i++; continue; }
    else if (t.startsWith('-')) continue;
    else r = sumar(p);
    if (r) return r;
  }
  for (const nombre of ['PGHOST', 'PGHOSTADDR']) if (variables[nombre] !== undefined) hosts.push(variables[nombre]);
  if (servicio || variables.PGSERVICE !== undefined) return negar(M.baseServicio);
  const lejano = hosts.flatMap((h) => h.split(',')).find((h) => !esLocal(h));
  return lejano === undefined ? null : negar(M.baseLejana(lejano));
}

// Una conexión de Postgres: una dirección postgres:// o «host=... dbname=...».
function destinosDeConexion(texto) {
  if (/^postgres(ql)?:\/\//i.test(texto)) return { hosts: hostsDeUri(texto), servicio: /[?&]service=/.test(texto) };
  const hosts = [];
  let servicio = false;
  for (const [, clave, valor] of texto.matchAll(/(?:^|\s)(host|hostaddr|service)\s*=\s*('(?:[^'\\]|\\.)*'|\S+)/g)) {
    if (clave === 'service') servicio = true;
    else hosts.push(valor.replace(/^'|'$/g, ''));
  }
  return { hosts, servicio };
}

// Una dirección postgres:// que va a una base de afuera. Los hosts con * [ ] ( )
// < > { } o \ son patrones o ejemplos de una guía, no una base.
function revisarDirecciones(texto) {
  const hosts = [...texto.matchAll(/postgres(?:ql)?:\/\/[^\s'"]*/gi)].flatMap(([uri]) => hostsDeUri(uri));
  const lejana = hosts.find((h) => !esLocal(h) && !/[*\\()<>{}[\]]/.test(h));
  return lejana === undefined ? null : negar(M.baseLejana(lejana));
}

function hostsDeUri(uri) {
  const sinEsquema = uri.replace(/^postgres(ql)?:\/\//i, '');
  const autoridad = sinEsquema.split(/[/?#]/)[0];
  const servidores = autoridad.slice(autoridad.lastIndexOf('@') + 1);
  const hosts = servidores.split(',').map((h) => h.replace(/:\d*$/, '').replace(/^\[|\]$/g, ''));
  const consulta = sinEsquema.includes('?') ? sinEsquema.slice(sinEsquema.indexOf('?') + 1) : '';
  for (const par of consulta.split('&')) {
    const [clave, valor] = par.split('=');
    if ((clave === 'host' || clave === 'hostaddr') && valor) hosts.push(decodificar(valor));
  }
  return hosts.map(decodificar);
}

function esLocal(host) {
  const h = host.trim().toLowerCase();
  return h === '' || h.startsWith('/') || h === 'localhost' || h.endsWith('.localhost') || /^127\.\d+\.\d+\.\d+$/.test(h) || h === '::1' || h === '0.0.0.0' || h === 'host.docker.internal';
}

function revisarSupabase(args) {
  const [uno, dos] = posicionales(args.map((texto) => ({ texto })), new Set(['--workdir', '--network-id', '-o', '--output', '--profile', '--dns-resolver', '--db-url', '--project-ref', '--project-id', '-s', '--schema', '-p', '--password'])).map((p) => p.texto);
  if (uno === undefined || pideAyuda(args)) return null;
  const remoto = args.some((t) => t === '--linked' || /^--project-(ref|id)(=|$)/.test(t));
  const dbUrl = valorDe(args, '--db-url');
  const urlLocal = dbUrl !== undefined && hostsDeUri(dbUrl).every(esLocal);
  if (dbUrl !== undefined && !urlLocal) return negar(M.supabase);
  if (['start', 'stop', 'status', 'init', 'help', 'completion', 'logout'].includes(uno)) return null;
  // Lo que por omisión trabaja con la base de esta computadora.
  const LOCALES = { db: ['reset', 'diff', 'lint', 'start'], migration: ['new', 'up', 'down', 'squash'], functions: ['new', 'serve'], test: ['db', 'new'], gen: ['types', 'keys', 'signing-key', 'bearer-jwt'] };
  if (LOCALES[uno]?.includes(dos) && !remoto) return null;
  // Lo que mira el proyecto enlazado, salvo que se le diga --local.
  const CON_LOCAL = { migration: ['list'], db: ['dump', 'pull'] };
  if (CON_LOCAL[uno]?.includes(dos) && !remoto && (args.includes('--local') || urlLocal)) return null;
  return negar(M.supabase);
}

// --- Cloudflare y Vercel ---

function revisarWrangler(args) {
  const [uno, dos] = posicionales(args.map((texto) => ({ texto })), new Set(['-c', '--config', '-e', '--env', '--cwd'])).map((p) => p.texto);
  if (uno === undefined || pideAyuda(args)) return null;
  if (['dev', 'types', 'whoami', 'logout', 'help', 'version', 'docs', 'telemetry'].includes(uno)) return null;
  if (uno === 'pages' && dos === 'dev') return null;
  // Lo que solo lee qué hay publicado.
  if ((uno === 'deployments' && ['list', 'status'].includes(dos)) || (uno === 'versions' && ['list', 'view'].includes(dos))) return null;
  if ((uno === 'deploy' || (uno === 'versions' && dos === 'upload')) && args.includes('--dry-run')) return null;
  if (['d1', 'kv', 'r2'].includes(uno) && args.includes('--local')) return null;
  return negar(M.publicar);
}

function revisarVercel(args) {
  if (pideAyuda(args)) return null;
  if (args.some((t) => t === '--prod' || t === '--production' || t.startsWith('--prod='))) return negar(M.publicar);
  const [uno, dos] = posicionales(args.map((texto) => ({ texto })), new Set(['--scope', '--token', '-t', '-S', '--cwd', '-A', '--local-config', '-Q', '--global-config', '-e', '--env', '-b', '--build-env', '-m', '--meta'])).map((p) => p.texto);
  if (uno === undefined) return args.length > 0 && args.every((t) => ['--version', '-v'].includes(t)) ? null : negar(M.publicar);
  if (['dev', 'build', 'help', 'whoami', 'logout', 'ls', 'list', 'inspect', 'logs'].includes(uno)) return null;
  if ((uno === 'env' || uno === 'project' || uno === 'projects') && ['ls', 'list'].includes(dos)) return null;
  return negar(M.publicar);
}

// --- Llamadas por internet ---

const HOSTS_DE_BASE = [/\.supabase\.co$/, /\.supabase\.in$/, /^api\.supabase\.com$/, /\.pooler\.supabase\.com$/];
const HOSTS_QUE_NO_SE_ESCRIBEN = [/^api\.github\.com$/, /^uploads\.github\.com$/, /^github\.com$/, /^api\.cloudflare\.com$/, /^api\.vercel\.com$/, ...DOMINIOS_PUBLICADOS.map((d) => new RegExp(`(^|\\.)${d.replace(/\./g, '\\.')}$`))];
const CURL_DATOS = new Set(['-d', '--data', '--data-raw', '--data-binary', '--data-urlencode', '--data-ascii', '-F', '--form', '--form-string', '--json', '-T', '--upload-file']);
const CURL_CON_VALOR = new Set(['-o', '--output', '-H', '--header', '-u', '--user', '-A', '--user-agent', '-e', '--referer', '-b', '--cookie', '-c', '--cookie-jar', '-x', '--proxy', '-w', '--write-out', '-m', '--max-time', '--connect-timeout', '-K', '--config', '-r', '--range', '-E', '--cert', '--key', '--cacert', '--resolve', '--retry', '-Y', '-y', '--limit-rate', '-z', '--time-cond', '-C', '--continue-at', '--max-redirs', '--oauth2-bearer', '--interface', '-U', '--proxy-user', '--url-query', '-D', '--dump-header', '--stderr', '--trace', '--trace-ascii', '-Q', '--quote', '--aws-sigv4', '--connect-to']);
// Letras cortas de curl que llevan valor: si van al final de un grupo (-sXPOST, -so archivo), el valor sigue.
const CURL_LETRAS_CON_VALOR = new Set([...'oHuAebcxwmKrEYyzCUDQ']);
const HTTPIE_CON_VALOR = new Set(['-a', '--auth', '-A', '--auth-type', '--session', '--session-read-only', '-o', '--output', '--verify', '--cert', '--cert-key', '--proxy', '--timeout', '--max-redirects', '-p', '--print', '--pretty', '-s', '--style', '--format-options', '--boundary']);
const HOST_DESCONOCIDO = Symbol('host desconocido');

function revisarHttp(nombre, args) {
  const { metodo, urls } = nombre === 'curl' ? leerCurl(args) : nombre === 'wget' ? leerWget(args) : leerHttpie(args);
  const escribe = !['GET', 'HEAD', 'OPTIONS'].includes(metodo);
  for (const url of urls) {
    const host = hostDeUrl(url);
    if (host === HOST_DESCONOCIDO) {
      if (escribe) return negar(M.httpDesconocido);
      continue;
    }
    if (!host) continue;
    if (HOSTS_DE_BASE.some((re) => re.test(host))) return negar(M.httpBase);
    if (escribe && HOSTS_QUE_NO_SE_ESCRIBEN.some((re) => re.test(host))) return negar(M.httpEscribir);
  }
  return null;
}

function leerCurl(args) {
  let metodo = null;
  let datos = false;
  let soloGet = false;
  let cabecera = false;
  const urls = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i].texto;
    if (t === '-X' || t === '--request') { metodo = (args[++i]?.texto ?? '').toUpperCase(); continue; }
    if (t.startsWith('--request=')) { metodo = t.slice('--request='.length).toUpperCase(); continue; }
    if (CURL_DATOS.has(t)) { datos = true; i++; continue; }
    if (t.startsWith('--') && CURL_DATOS.has(t.split('=')[0])) { datos = true; continue; }
    if (t === '-G' || t === '--get') { soloGet = true; continue; }
    if (t === '-I' || t === '--head') { cabecera = true; continue; }
    if (t === '--url') { if (args[i + 1]) urls.push(args[++i]); continue; }
    if (CURL_CON_VALOR.has(t)) { i++; continue; }
    if (/^-[A-Za-z]/.test(t) && !t.startsWith('--')) {
      // Un grupo de letras: -sSL, -fsSL, -sI, -XPOST, -sd '{}'
      for (let k = 1; k < t.length; k++) {
        const letra = t[k];
        const ultima = k === t.length - 1;
        if (letra === 'X') { metodo = (ultima ? args[++i]?.texto ?? '' : t.slice(k + 1)).toUpperCase(); break; }
        if (letra === 'I') cabecera = true;
        if (letra === 'G') soloGet = true;
        if ('dFT'.includes(letra)) { datos = true; if (ultima) i++; break; }
        if (CURL_LETRAS_CON_VALOR.has(letra)) { if (ultima) i++; break; }
      }
      continue;
    }
    if (t.startsWith('-')) continue;
    urls.push(args[i]);
  }
  return { metodo: metodo ?? (cabecera ? 'HEAD' : datos && !soloGet ? 'POST' : 'GET'), urls };
}

function leerWget(args) {
  let metodo = null;
  let datos = false;
  const urls = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i].texto;
    if (t === '--method') { metodo = (args[++i]?.texto ?? '').toUpperCase(); continue; }
    if (t.startsWith('--method=')) { metodo = t.slice('--method='.length).toUpperCase(); continue; }
    if (/^--(post|body)-(data|file)(=|$)/.test(t)) { datos = true; if (!t.includes('=')) i++; continue; }
    if (['-O', '-o', '--output-document', '--header', '-U', '--user-agent'].includes(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    urls.push(args[i]);
  }
  return { metodo: metodo ?? (datos ? 'POST' : 'GET'), urls };
}

// httpie y xh: http [opciones] [MÉTODO] URL [campo=valor ...]
function leerHttpie(args) {
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i].texto;
    if (HTTPIE_CON_VALOR.has(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    pos.push(args[i]);
  }
  let metodo = null;
  if (pos[0] && /^[A-Z]+$/.test(pos[0].texto)) metodo = pos.shift().texto;
  const [url, ...campos] = pos;
  const conDatos = campos.some((c) => /^[^:=@]+(=|:=|@)/.test(c.texto));
  return { metodo: metodo ?? (conDatos ? 'POST' : 'GET'), urls: url ? [url] : [] };
}

// El servidor de una dirección. Si sale de una variable, no se conoce.
function hostDeUrl(palabra) {
  const texto = palabra.texto;
  const conEsquema = /^[a-z][a-z0-9+.-]*:\/\//i.test(texto);
  const autoridad = texto.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[/?#]/)[0];
  const host = autoridad.slice(autoridad.lastIndexOf('@') + 1).replace(/:[^:\]]*$/, '').replace(/^\[|\]$/g, '').toLowerCase();
  if (palabra.cambia && /[$…]/.test(host)) return conEsquema || /^[$…]/.test(texto) ? HOST_DESCONOCIDO : null;
  if (!conEsquema && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return null;
  return host || null;
}

// --- Pequeñas piezas ---

// El nombre del programa sin su carpeta ni su versión (npx supabase@2.1 → supabase).
// En macOS los nombres no distinguen mayúsculas: GH corre gh.
// En zsh, =gh corre gh.
function programa(texto) {
  return (texto.split('/').pop() ?? '').replace(/^=/, '').replace(/(.)@.*$/, '$1').toLowerCase();
}

// Las palabras que no son banderas ni el valor de una bandera.
function posicionales(args, conValor) {
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i].texto;
    if (conValor.has(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    pos.push(args[i]);
  }
  return pos;
}

// Con --help, la terminal de Supabase, Wrangler y Vercel solo muestran la ayuda.
const pideAyuda = (args) => args.includes('--help') || args.includes('-h');

function valorDe(args, bandera) {
  const i = args.indexOf(bandera);
  if (i >= 0) return args[i + 1] ?? '';
  return args.find((t) => t.startsWith(`${bandera}=`))?.slice(bandera.length + 1);
}

function partirAsignacion(texto) {
  const igual = texto.indexOf('=');
  return [texto.slice(0, igual).replace(/\+$/, ''), texto.slice(igual + 1)];
}

function decodificar(texto) {
  try {
    return decodeURIComponent(texto);
  } catch {
    return texto;
  }
}
