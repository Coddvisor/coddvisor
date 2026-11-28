// Las reglas de la primera pared: lo que una sesión de Claude Code no puede
// hacer sola en Coddvisor (decisión 1 de arquitectura/propuestas/desarrollo-aumentado.md).
// Las corre .claude/hooks/pared.mjs antes de cada orden de la terminal (Bash),
// del monitor (Monitor), de cada herramienta que escribe un archivo (Edit,
// Write, NotebookEdit) y de cada herramienta de un conector (mcp__...).
//
// Contrato (lo que promete y lo que asume):
//   - Niega, con el camino correcto, lo que es de la fundadora (unir, aprobar,
//     cambiar la protección o la configuración de GitHub) y lo que llega a una
//     base o a un proyecto que no está en esta computadora.
//   - De un conector deja pasar solo lo que lee (list_, get_, search_, find_,
//     read_). Lo demás se niega, también lo de un conector que se sume mañana.
//     Aplicar una migración o subir una función pide confirmación mientras la
//     base del sitio no tenga su camino por GitHub (decisión 2).
//   - Se cuida sola: pregunta antes de cambiar los archivos que dicen qué puede
//     hacer cada sesión (la pared de la copia principal, de donde la lee cada
//     sesión de la app, y los ajustes de Claude Code de esta computadora),
//     antes de cambiar con git lo que tiene la copia principal y antes de abrir
//     otra sesión de Claude Code. Niega abrirla sin la pared.
//   - Lo que no puede saber (una orden, una rama o una dirección que sale de una
//     variable o de otra orden) lo niega cuando podría ser algo de lo de arriba.
//   - Nunca aprueba: lo que deja pasar sigue sujeto a las reglas de permiso y
//     al modo de la sesión.
//   - Es una red, no un muro: una orden se puede disfrazar. El muro es la
//     segunda pared, en GitHub, con una cuenta propia para las sesiones.
//   - Asume la entrada de PreToolUse de Claude Code. Lo que no sabe leer, lo niega.
//
// Para cambiar lo que niega: aquí y en sistema/herramientas/pared.test.mjs, en
// la misma solicitud, y la aprueba la fundadora (arquitectura/bases/06-antes-de-unir.md).

import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

import { DESCONOCIDO, OrdenIlegible, leerOrden } from './leer-orden.mjs';

// La rama que solo cambia cuando la fundadora une una solicitud.
const RAMAS_PROTEGIDAS = new Set(['main']);

// Lo publicado de Coddvisor: se lee desde la terminal, pero no se le escribe.
// www.coddvisor.com apunta a coddvisor.pages.dev (sistema/herramientas/repartidor/mudar-el-dns.md).
const DOMINIOS_PUBLICADOS = ['coddvisor.com', 'coddvisor.pages.dev'];

const M = {
  unir: 'unir una solicitud es de la fundadora. Deje la solicitud lista, con la plantilla llena, y dígale que puede unirla.',
  aprobar: 'aprobar una solicitud es de la fundadora. Si revisó el cambio, deje su revisión como comentario (gh pr review --comment).',
  ghApi: 'por «gh api» una sesión solo escribe comentarios, respuestas y revisiones que no aprueban. Unir, aprobar corridas, cambiar la protección de main o la configuración del repositorio es de la fundadora. Para comentar use gh pr comment; para la descripción, gh pr edit --body-file.',
  ghDesconocido: 'la pared no sabe qué hace esta orden de gh: una parte sale de una variable o de otra orden. Escriba la orden completa.',
  graphqlSinVer: "la pared no ve qué hace esta consulta de GraphQL. Escríbala en -f query='...' para que se pueda revisar.",
  revisionPorTuberia: 'la pared no ve la revisión que entra por la tubería (--input -), y una revisión puede aprobar. Escriba los campos con -f (event=COMMENT) o use gh pr review --comment.',
  flujos: 'lanzar, encender o apagar un flujo de GitHub cambia lo que corre solo: despliegues, migraciones y revisiones. Lo hace la fundadora; los flujos de main arrancan solos al unir.',
  corridas: 'borrar una corrida borra el registro de lo que se hizo.',
  secretos: 'los secretos y las variables de GitHub los maneja la fundadora.',
  repositorio: 'la configuración del repositorio (nombre, visibilidad, llaves, borrarlo) es de la fundadora.',
  cuenta: 'la sesión de GitHub de esta computadora la maneja la fundadora. Para ver con qué cuenta se trabaja: gh auth status.',
  verLlave: 'mostrar la llave de GitHub de esta computadora la deja escrita en la conversación. Para ver con qué cuenta se trabaja: gh auth status, sin --show-token.',
  alias: 'un alias de gh puede esconder una orden que la pared niega. Escriba la orden completa.',
  subirAMain: 'nadie sube directo a main. Suba su rama (git push origin <su-rama>) y abra una solicitud: main cambia solo cuando la fundadora la une.',
  subirVarias: 'esta forma de git push sube o borra varias ramas a la vez, y puede tocar main o las de otras sesiones. Suba solo la suya: git push origin <su-rama>.',
  ramaVariable: 'la pared no sabe a qué rama sube «git push» con una variable. Escriba el nombre: git push origin <su-rama>.',
  cambiaDeRama: 'en esta misma orden se cambia de rama, y la pared no sabe cuál quedará al subir. Suba con el nombre de la rama: git push origin <su-rama>.',
  baseLejana: (host) => `«${host}» es una base que no está en esta computadora. Desde aquí, psql y las direcciones postgres:// solo van a la base local (localhost o el Docker del ensayo). La base real cambia solo por GitHub: migraciones.yml, con la aprobación de la fundadora.`,
  baseDesconocida: (texto) => `la pared no sabe a qué base va «${texto}»: la dirección sale de una variable. Escriba la de esta computadora (localhost); la base real cambia solo por GitHub, con la aprobación de la fundadora.`,
  baseServicio: 'una conexión por «service=» o PGSERVICE no dice a qué base va. Use -h localhost para la base de esta computadora; la base real cambia solo por GitHub.',
  supabase: 'la terminal de Supabase solo se usa contra la base de esta computadora (supabase start, db reset, migration new). Lo que llega a un proyecto real (db push, functions deploy, link, login, secrets) va por GitHub, con la aprobación de la fundadora: migraciones.yml y desplegar-servicio.yml.',
  publicar: 'publicar o cambiar un proyecto en Cloudflare o Vercel desde la terminal no pasa por GitHub. El repartidor se publica con desplegar-repartidor.yml, con la aprobación de la fundadora. Para probar: wrangler dev, o wrangler deploy --dry-run.',
  httpBase: 'llamar desde la terminal a la base real o a sus funciones (supabase.co, api.supabase.com) la toca sin pasar por GitHub. Pruebe contra la base de esta computadora.',
  httpEscribir: 'escribir desde la terminal en GitHub, Cloudflare, Vercel o en lo publicado de Coddvisor cambia algo real sin pasar por una solicitud. Para GitHub use gh pr; lo publicado se prueba en esta computadora.',
  httpDesconocido: 'la pared no sabe a qué servidor escribe esta llamada: la dirección sale de una variable. Escriba la dirección; a lo publicado y a la base real no se les escribe desde aquí.',
  tuberia: (shell) => `la pared no ve qué órdenes recibe «${shell}» por la tubería. Escriba la orden directamente.`,
  ordenQueSaleDeOtra: 'la pared no ve qué orden se corre: sale de lo que imprime otra orden ($(...) o `...`). Escriba la orden directamente.',
  programaDesconocido: (texto) => `la pared no sabe qué programa corre «${texto}»: el nombre sale de una variable o de otra orden. Escriba el nombre del programa.`,
  ilegible: (detalle) => `la pared no pudo leer esta orden (${detalle}). Revise comillas y paréntesis, o escríbala más simple.`,
  profunda: 'la orden tiene demasiadas órdenes dentro de otras para revisarla. Escríbala más directa.',
  sinHerramienta: 'la pared no recibió qué herramienta se quiere usar, así que no puede revisarla.',
  sinOrden: 'la pared no recibió la orden que se quiere correr, así que no puede revisarla.',
  conector: (herramienta, servidor) => `«${herramienta}» (conector ${servidor}) escribe, despliega o compra. En Coddvisor esas herramientas están cerradas: la base real cambia por GitHub, con la aprobación de la fundadora, y contratar o comprar lo decide ella. Siguen abiertas las que solo leen (list_, get_, search_, find_, read_).`,
  confirmar: 'aplicar una migración o subir una función por un conector cambia una base real sin pasar por GitHub. Mientras la base del sitio no tenga su camino por GitHub (decisión 2 de arquitectura/propuestas/desarrollo-aumentado.md), lo confirma la fundadora. Si es la base del sistema, la respuesta es no: va por migraciones.yml.',
  autoMerge: 'activar la unión automática une la solicitud sin que la fundadora la apruebe.',
  modoPermisos: 'el modo de permisos de una sesión lo cambia la fundadora desde la app.',
  archivoDeLaPared: (ruta) => `«${ruta}» es de los archivos que dicen qué puede hacer cada sesión: la pared de Coddvisor o los ajustes de Claude Code de esta computadora. Si cambia, cambia al instante para todas las sesiones abiertas. Un cambio de la pared va por una solicitud, en .claude/ de la copia de trabajo. Apruebe solo si usted lo pidió.`,
  archivoQuizas: (texto) => `la pared no sabe a qué archivo va «${texto}» (sale de una variable), y podría ser uno de los que dicen qué puede hacer cada sesión. Apruebe solo si usted lo pidió.`,
  copiaPrincipal: (dir) => `esta orden cambia los archivos de la copia principal (${dir}), y de ahí lee la pared cada sesión de la app: cambiaría al instante para todas. Apruebe solo si usted lo pidió, por ejemplo para actualizarla después de unir una solicitud.`,
  claudeSinPared: 'esto abre otra sesión de Claude Code sin la pared o con permisos que la saltan (--dangerously-skip-permissions, --permission-mode bypassPermissions o auto, --settings, --allowedTools, --setting-sources sin project, --permission-prompt-tool). Una sesión no se da más permisos de los que tiene. Si hace falta otra sesión, se abre desde la app.',
  claudeDesconocido: 'la pared no sabe qué recibe esta sesión nueva de Claude Code: una parte sale de una variable o de otra orden, y podría apagarle la pared. Escriba las banderas, y pase el pedido por la entrada (claude -p < pedido.md).',
  otraSesion: (dir) => `esta orden abre otra sesión de Claude Code en ${dir}. Esa sesión obedece la pared de esa carpeta, que una sesión puede cambiar sin solicitud. Apruebe solo si sabe para qué es, por ejemplo para probar un cambio de la pared.`,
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
  if (Object.hasOwn(ESCRIBEN_ARCHIVOS, nombre)) return revisarArchivo(datos[ESCRIBEN_ARCHIVOS[nombre]], cwd, ambiente);
  if (nombre.startsWith('mcp__')) return revisarConector(nombre, datos, cwd, ambiente);
  return SEGUIR;
}

function revisarTexto(texto, dir, ambiente) {
  if (typeof texto !== 'string') return negar(M.sinOrden);
  return revisarOrden(texto, { dir, variables: {}, ramas: [], ramaDesconocida: false, casos: 0 }, ambiente, 0) ?? SEGUIR;
}

// --- La pared se cuida sola ---

// Las herramientas que escriben un archivo, y en qué campo dicen cuál.
const ESCRIBEN_ARCHIVOS = { Edit: 'file_path', Write: 'file_path', MultiEdit: 'file_path', NotebookEdit: 'notebook_path' };

function revisarArchivo(ruta, cwd, ambiente) {
  if (typeof ruta !== 'string' || ruta === '') return SEGUIR;
  const destino = rutaDe(ruta, false, cwd, ambiente);
  return tocaLaPared(destino, ambiente) ? preguntar(M.archivoDeLaPared(destino)) : SEGUIR;
}

// Los archivos que dicen qué puede hacer cada sesión: la pared de la carpeta
// del proyecto (en la app, la copia principal) y los ajustes de Claude Code de
// la persona. Las copias de trabajo de la app viven en .claude/worktrees/.
const PAREDES = new WeakMap();
function laPared(ambiente) {
  let pared = PAREDES.get(ambiente);
  if (!pared) {
    const proyecto = path.resolve(ambiente.proyecto);
    const carpeta = path.join(proyecto, '.claude');
    const raices = [path.join(carpeta, 'settings.json'), path.join(carpeta, 'settings.local.json'), path.join(carpeta, 'hooks'), path.join(ambiente.hogar, '.claude', 'settings.json')];
    pared = { proyecto, raices: raices.map((r) => clave(r, ambiente)), principal: clave(proyecto, ambiente), trabajos: clave(path.join(carpeta, 'worktrees'), ambiente) };
    PAREDES.set(ambiente, pared);
  }
  return pared;
}

// En macOS las rutas no distinguen mayúsculas: se comparan en minúsculas.
const clave = (ruta, ambiente) => ambiente.real(ruta).toLowerCase();
const dentro = (ruta, carpeta) => ruta === carpeta || ruta.startsWith(carpeta.endsWith(path.sep) ? carpeta : `${carpeta}${path.sep}`);

// La ruta es uno de esos archivos, está dentro de uno (hooks/) o es una
// carpeta que los tiene (borrarla o moverla también apaga la pared).
function tocaLaPared(ruta, ambiente) {
  const r = clave(ruta, ambiente);
  return laPared(ambiente).raices.some((raiz) => dentro(r, raiz) || dentro(raiz, r));
}

// La carpeta es de la copia principal y no de una copia de trabajo de la app.
function esLaCopiaPrincipal(dir, ambiente) {
  const { principal, trabajos } = laPared(ambiente);
  const d = clave(dir, ambiente);
  return dentro(d, principal) && !dentro(d, trabajos);
}

// Adónde apunta una ruta escrita en una orden. $HOME y ~ son la carpeta de la
// persona; con otra variable no se sabe (null).
function rutaDe(texto, cambia, dir, ambiente) {
  let t = cambia ? texto.replace(/^(\$HOME|\$\{HOME\})(?=\/|$)/, ambiente.hogar) : texto;
  if (cambia && /[$…]/.test(t)) return null;
  if (t === '~' || t.startsWith('~/')) t = path.join(ambiente.hogar, t.slice(1));
  return path.resolve(dir, t);
}

// La parte de una palabra que podría ser una ruta: «--salida=x» y «of=x» dan x.
// Una bandera sola no es una ruta.
function candidatoDeRuta(texto) {
  const igual = texto.indexOf('=');
  if (texto.startsWith('-')) return igual > 0 ? texto.slice(igual + 1) : null;
  return /^[A-Za-z_][A-Za-z0-9_]*=/.test(texto) ? texto.slice(igual + 1) : texto;
}

// Una ruta que sale de una variable y se parece a uno de esos archivos.
const PODRIA_SER_DE_LA_PARED = /(^|\/)\.claude(\/|$)|(^|\/)settings(\.local)?\.json$/i;

// Pregunta si alguna de estas palabras es un archivo de la pared. Las de una
// redirección (> archivo) son archivos siempre; las de una orden, solo si no
// son una bandera.
function revisarEscrituras(palabras, dir, ambiente, sonArchivos) {
  for (const p of palabras) {
    const texto = sonArchivos ? p.texto : candidatoDeRuta(p.texto);
    if (!texto) continue;
    const ruta = rutaDe(texto, p.cambia, dir, ambiente);
    if (ruta === null) {
      if (PODRIA_SER_DE_LA_PARED.test(texto)) return preguntar(M.archivoQuizas(p.texto));
      continue;
    }
    if (tocaLaPared(ruta, ambiente)) return preguntar(M.archivoDeLaPared(ruta));
  }
  return null;
}

// Otra sesión de Claude Code obedece la pared de la carpeta donde corre, que
// una sesión puede cambiar en su copia de trabajo: se pregunta siempre. Con
// lo que apaga la pared o salta los permisos, se niega.
const CLAUDE_SIN_PARED = new Set(['--dangerously-skip-permissions', '--allow-dangerously-skip-permissions', '--settings', '--allowedTools', '--allowed-tools', '--permission-prompt-tool']);
const CLAUDE_MODOS_CON_PARED = new Set(['default', 'plan', 'dontAsk']);
const CLAUDE_SOLO_MUESTRA = new Set(['--version', '-v', '--help', '-h']);

function revisarClaude(args, estado) {
  const textos = args.map((a) => a.texto);
  if (textos.length > 0 && textos.every((t) => CLAUDE_SOLO_MUESTRA.has(t))) return null;
  if (args.some((a) => a.cambia)) return negar(M.claudeDesconocido);
  for (let i = 0; i < textos.length; i++) {
    const [bandera] = textos[i].split('=');
    const valor = textos[i].includes('=') ? textos[i].slice(bandera.length + 1) : textos[i + 1];
    if (CLAUDE_SIN_PARED.has(bandera)) return negar(M.claudeSinPared);
    if (bandera === '--permission-mode' && !CLAUDE_MODOS_CON_PARED.has(valor)) return negar(M.claudeSinPared);
    if (bandera === '--setting-sources' && !(valor ?? '').split(',').map((s) => s.trim()).includes('project')) return negar(M.claudeSinPared);
  }
  return preguntar(M.otraSesion(estado.dir));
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
const LEE = /^(list|get|search|find|read)_/;
const LECTURAS = new Set(['whoami', 'guide', 'read']);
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
  if (ultimo === 'terminal' && herramienta === 'run_in_terminal') return revisarTexto(datos.command, typeof datos.cwd === 'string' ? moverse(cwd, datos.cwd, ambiente.hogar) : cwd, ambiente);
  if (SERVIDORES_DE_LA_APP.has(tramos[0]) || tramos[0].startsWith('ccd_')) return SEGUIR;
  if (CONFIRMAR.has(herramienta)) return preguntar(M.confirmar);
  const lee = LECTURAS.has(herramienta) || (LEE.test(herramienta) && !herramienta.split('_').some((p) => VERBOS_QUE_ESCRIBEN.has(p)));
  return lee ? SEGUIR : negar(M.conector(herramienta || nombre, servidor));
}

// --- La terminal ---

const RESERVADAS = new Set(['if', 'then', 'else', 'elif', 'fi', 'do', 'done', 'while', 'until', '!', '{', '}', 'function', 'coproc']);
const ASIGNACION = /^[A-Za-z_][A-Za-z0-9_]*\+?=/;
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh', 'fish']);
const CLIENTES_POSTGRES = new Set(['psql', 'pg_dump', 'pg_dumpall', 'pg_restore', 'pg_basebackup', 'pgcli', 'createdb', 'dropdb', 'createuser', 'dropuser', 'vacuumdb', 'reindexdb', 'clusterdb', 'pg_receivewal', 'pg_recvlogical', 'pgbench', 'pg_amcheck']);
// Programas que la pared revisa aunque vengan detrás de pnpm o yarn.
const VIGILADOS = new Set(['gh', 'git', 'supabase', 'wrangler', 'vercel', ...CLIENTES_POSTGRES]);
// Programas que solo leen o escriben texto: una dirección postgres:// en sus
// palabras es texto (un grep, un mensaje de commit), no una conexión.
const SOLO_TEXTO = new Set(['echo', 'printf', 'grep', 'egrep', 'fgrep', 'rg', 'ag', 'ack', 'sed', 'awk', 'gawk', 'cat', 'tee', 'head', 'tail', 'less', 'more', 'wc', 'sort', 'uniq', 'cut', 'tr', 'jq', 'yq', 'diff', 'git', 'gh', 'test', '[', '[[', 'true', 'false', ':']);
// Programas que no escriben en los archivos que nombran: los leen, los
// muestran o los abren para la persona. git, gh y claude tienen su propia
// revisión. Los demás (cp, mv, rm, tee, sed, node...) pueden escribir, así que
// preguntan si nombran un archivo de la pared.
const SOLO_LEEN = new Set(['cat', 'head', 'tail', 'less', 'more', 'wc', 'grep', 'egrep', 'fgrep', 'rg', 'ag', 'ack', 'diff', 'cmp', 'comm', 'ls', 'stat', 'file', 'tree', 'du', 'realpath', 'readlink', 'basename', 'dirname', 'shasum', 'sha1sum', 'sha256sum', 'md5', 'md5sum', 'cksum', 'jq', 'bat', 'nl', 'od', 'hexdump', 'strings', 'echo', 'printf', 'test', '[', '[[', 'true', 'false', ':', 'open', 'code', 'cd', 'pushd', 'popd', 'export', 'declare', 'typeset', 'local', 'readonly', 'git', 'gh', 'claude', 'claude-code']);
// Lo que imprimen estas órdenes es la preparación de la terminal: se puede
// correr con eval "$(...)".
const SALIDAS_DE_CONFIANZA = /^\s*(fnm\s+env\b|(\S*\/)?brew\s+shellenv\b|ssh-agent\b|direnv\s+hook\b)/;

// Órdenes que corren otra orden. Se quitan para ver la de adentro.
const ENVOLTORIOS = {
  sudo: { conValor: ['-u', '-g', '-h', '-p', '-C', '-D', '-r', '-t', '-U', '-T', '--user', '--group', '--host', '--prompt'] },
  env: { conValor: ['-u', '--unset', '-C', '--chdir'], cadena: ['-S', '--split-string'], asignaciones: true },
  'cross-env': { asignaciones: true },
  'cross-env-shell': { asignaciones: true, unir: true },
  dotenv: { conValor: ['-e', '-v', '-c', '-p'] },
  'env-cmd': { conValor: ['-f', '--file', '-e', '--environments', '-r', '--rc-file'] },
  command: { detener: ['-v', '-V'] },
  builtin: {},
  exec: { conValor: ['-a'] },
  nohup: {},
  time: {},
  noglob: {},
  stdbuf: { conValor: ['-i', '-o', '-e', '--input', '--output', '--error'] },
  nice: { conValor: ['-n', '--adjustment'] },
  timeout: { conValor: ['-s', '--signal', '-k', '--kill-after'], saltar: 1 },
  caffeinate: { conValor: ['-w', '-t'] },
  xargs: { conValor: ['-I', '-n', '-P', '-L', '-s', '-E', '-e', '-d', '-a', '--max-args', '--max-procs', '--max-lines', '--max-chars', '--delimiter', '--arg-file', '--replace', '--eof'] },
  watch: { conValor: ['-n', '--interval'], unir: true },
  npx: { conValor: ['-p', '--package'], cadena: ['-c', '--call'] },
  bunx: { conValor: ['-p', '--package'] },
  pnpx: {},
};
// Órdenes de dos palabras que corren otra: npm exec, op run...
const EJECUTORES = { npm: ['exec', 'x'], pnpm: ['exec', 'dlx'], yarn: ['exec', 'dlx'], bun: ['x'], op: ['run'] };
const DOCKER_CON_VALOR = new Set(['-e', '--env', '-v', '--volume', '-p', '--publish', '--name', '-w', '--workdir', '--network', '--net', '-u', '--user', '--env-file', '-l', '--label', '--mount', '--platform', '-h', '--hostname', '--add-host', '--cpus', '-m', '--memory', '--restart', '--pull', '--cap-add', '--cap-drop', '--device', '--dns', '--ipc', '--pid', '--shm-size', '--stop-signal', '--tmpfs', '--ulimit', '--gpus', '--runtime', '--security-opt', '--cidfile', '--link', '--expose', '--label-file', '--detach-keys', '--log-driver', '--log-opt', '--health-cmd']);
const DOCKER_GLOBAL_CON_VALOR = new Set(['--context', '-c', '-H', '--host', '--config', '--log-level', '-f', '--file', '-p', '--project-name', '--profile', '--env-file', '--project-directory']);

const estadoHijo = (estado, dir = estado.dir) => ({ dir, variables: { ...estado.variables }, ramas: [...estado.ramas], ramaDesconocida: estado.ramaDesconocida, casos: 0 });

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
  const porSalidas = revisarEscrituras(orden.salidas, estado.dir, ambiente, true);
  return peor(revisarPalabras(orden, estado, ambiente, profundidad), porSalidas);
}

function revisarPalabras(orden, estado, ambiente, profundidad) {
  let palabras = orden.palabras.slice();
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
  const r = revisarPrograma(nombre, args, { orden, estado, ambiente, profundidad, variables });
  // Lo que escribe en los archivos que nombra (cp, mv, rm, tee, sed -i...)
  // pregunta antes de tocar la pared.
  if (r?.decision === 'negar' || SOLO_LEEN.has(nombre)) return r;
  return peor(r, revisarEscrituras(args, estado.dir, ambiente, false));
}

function revisarPrograma(nombre, args, { orden, estado, ambiente, profundidad, variables }) {
  const textos = args.map((a) => a.texto);
  if (nombre === 'cd' || nombre === 'pushd') {
    if (!orden.anidada) estado.dir = moverse(estado.dir, textos[0], ambiente.hogar);
    return null;
  }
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
  if (nombre === 'git') return revisarGit(args, orden, estado, ambiente, variables);
  if (nombre === 'claude' || nombre === 'claude-code') return revisarClaude(args, estado);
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
  for (let vuelta = 0; vuelta < 12 && resto.length > 0; vuelta++) {
    if (resto[0].cambia) break;
    const nombre = programa(resto[0].texto);
    const segunda = resto[1]?.texto;
    if (EJECUTORES[nombre]?.includes(segunda)) {
      const r = saltarOpciones(resto.slice(2), { ...ENVOLTORIOS.npx, conValor: [...ENVOLTORIOS.npx.conValor, '--env-file'] }, asignaciones);
      if (r.cadena !== undefined) return { cadena: r.cadena };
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
    const regla = ENVOLTORIOS[nombre];
    if (!regla) break;
    const r = saltarOpciones(resto.slice(1), regla, asignaciones);
    if (r.detener) return { palabras: [] };
    if (r.cadena !== undefined) return { cadena: r.cadena };
    if (regla.unir) return { cadena: paraReleer(r.resto.map((p) => p.texto).join(' '), r.resto.flatMap((p) => p.sustituciones)) };
    resto = r.resto;
  }
  return { palabras: resto };
}

function saltarOpciones(palabras, regla, asignaciones) {
  const conValor = new Set(regla.conValor ?? []);
  const cadena = new Set(regla.cadena ?? []);
  const detener = new Set(regla.detener ?? []);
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
    if (cadena.has(t)) {
      const p = palabras[i + 1];
      return { cadena: p ? paraReleer(p.texto, p.sustituciones) : '' };
    }
    if (t.includes('=') && cadena.has(bandera)) return { cadena: paraReleer(t.slice(bandera.length + 1), palabras[i].sustituciones) };
    i += conValor.has(t) ? 2 : 1;
  }
  return { resto: palabras.slice(i + (regla.saltar ?? 0)) };
}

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
  return null;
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

function revisarGhApi(args, estado, ambiente) {
  let metodo = null;
  let archivo = null;
  let ruta = null;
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
    if (GH_API_CON_VALOR.has(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    if (ruta === null) ruta = t;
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
const GIT_NO_TOCA_ARCHIVOS = new Set(['status', 'log', 'show', 'diff', 'fetch', 'rev-parse', 'reflog', 'merge-base', 'ls-files', 'ls-tree', 'ls-remote', 'cat-file', 'describe', 'shortlog', 'blame', 'annotate', 'grep', 'remote', 'config', 'worktree', 'branch', 'tag', 'notes', 'show-ref', 'for-each-ref', 'symbolic-ref', 'rev-list', 'name-rev', 'count-objects', 'fsck', 'gc', 'prune', 'maintenance', 'help', 'version', 'var', 'check-ignore', 'check-attr', 'check-ref-format', 'verify-commit', 'verify-tag', 'whatchanged', 'range-diff', 'cherry', 'show-branch', 'add', 'commit', 'push', 'archive', 'bundle', 'format-patch', 'request-pull']);

function revisarGit(args, orden, estado, ambiente, variables) {
  let dir = estado.dir;
  // La carpeta cuyos archivos cambia git, si se le dice otra que la de trabajo.
  let arbol = variables.GIT_WORK_TREE === undefined ? null : path.resolve(dir, variables.GIT_WORK_TREE);
  const config = [];
  let i = 0;
  for (; i < args.length; i++) {
    const t = args[i].texto;
    if (t === '-C') { dir = path.resolve(dir, args[++i]?.texto ?? '.'); continue; }
    if (t === '-c') { config.push('-c', args[++i]?.texto ?? ''); continue; }
    if (t === '--work-tree') { arbol = path.resolve(dir, args[++i]?.texto ?? '.'); continue; }
    if (t.startsWith('--work-tree=')) { arbol = path.resolve(dir, t.slice('--work-tree='.length)); continue; }
    if (['--git-dir', '--namespace', '--super-prefix', '--config-env'].includes(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    break;
  }
  const sub = args[i]?.texto;
  const resto = args.slice(i + 1);
  if ((sub === 'checkout' || sub === 'switch') && !orden.anidada) anotarCambioDeRama(resto, estado);
  if (sub === 'branch' && !orden.anidada && resto.some((a) => ['-m', '-M', '--move'].includes(a.texto))) estado.ramaDesconocida = true;
  if (sub !== undefined && !GIT_NO_TOCA_ARCHIVOS.has(sub) && esLaCopiaPrincipal(arbol ?? dir, ambiente)) return preguntar(M.copiaPrincipal(laPared(ambiente).proyecto));
  if (sub !== 'push') return null;

  const preguntarGit = (consulta) => ambiente.git(dir, [...config, ...consulta]);
  // La rama que se sube cuando no se nombra: la de la sesión, o la que dejó un
  // checkout anterior en la misma orden.
  const subeLaActual = () => {
    if (estado.ramaDesconocida) return negar(M.cambiaDeRama);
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
// (borrar). Devuelve HEAD cuando es la rama de la sesión.
function destinoDeRefspec(refspec, borrar) {
  const s = refspec.replace(/^\+/, '');
  const dosPuntos = s.indexOf(':');
  const destino = borrar || dosPuntos < 0 ? s : s.slice(dosPuntos + 1) || s.slice(0, dosPuntos);
  return destino === '@' ? 'HEAD' : destino.replace(/^refs\/heads\//, '');
}

// --- Scripts de package.json ---

function revisarScript(nombre, args, estado, ambiente, profundidad) {
  let dir = estado.dir;
  const resto = [];
  let despuesDeGuiones = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i];
    if (t === '--') { despuesDeGuiones = args.slice(i + 1); break; }
    if (['--prefix', '-C', '--dir', '--cwd'].includes(t)) { dir = path.resolve(dir, args[++i] ?? '.'); continue; }
    if (/^--(prefix|dir|cwd)=/.test(t)) { dir = path.resolve(dir, t.slice(t.indexOf('=') + 1)); continue; }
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
  const { contenido, carpeta } = buscarPackageJson(dir, ambiente);
  if (contenido === null) return null;
  let scripts;
  try {
    scripts = JSON.parse(contenido).scripts ?? {};
  } catch {
    return null;
  }
  // npm corre también el pre y el post de cada script.
  let resultado = null;
  for (const cual of [`pre${script}`, script, `post${script}`]) {
    if (typeof scripts[cual] !== 'string') continue;
    const texto = cual === script && extras.length > 0 ? `${scripts[cual]} ${extras.join(' ')}` : scripts[cual];
    resultado = peor(resultado, revisarOrden(texto, estadoHijo(estado, carpeta), ambiente, profundidad + 1));
    if (resultado?.decision === 'negar') return resultado;
  }
  return resultado;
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
function programa(texto) {
  return (texto.split('/').pop() ?? '').replace(/(.)@.*$/, '$1').toLowerCase();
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

function moverse(dir, destino, hogar = homedir()) {
  if (!destino || destino === '~') return hogar;
  if (destino.startsWith('~/')) return path.join(hogar, destino.slice(2));
  if (destino === '-') return dir;
  return path.resolve(dir, destino);
}

function decodificar(texto) {
  try {
    return decodeURIComponent(texto);
  } catch {
    return texto;
  }
}
