// Las reglas de la primera pared: lo que una sesión de Claude Code no puede
// hacer sola en Coddvisor (decisión 1 de arquitectura/propuestas/desarrollo-aumentado.md).
// Las corre .claude/hooks/pared.mjs antes de cada orden de la terminal (Bash),
// del monitor (Monitor) y de cada herramienta de un conector (mcp__...).
//
// Contrato (lo que promete y lo que asume):
//   - Niega, con el camino correcto, lo que es de la fundadora (unir, aprobar,
//     cambiar la protección o la configuración de GitHub) y lo que llega a una
//     base o a un proyecto que no está en esta computadora.
//   - De un conector deja pasar solo lo que lee (list_, get_, search_). Lo
//     demás se niega, también lo de un conector que se sume mañana. Aplicar una
//     migración o subir una función pide confirmación mientras la base del
//     sitio no tenga su camino por GitHub (decisión 2).
//   - Nunca aprueba: lo que deja pasar sigue sujeto a las reglas de permiso y
//     al modo de la sesión.
//   - Es una red, no un muro: una orden se puede disfrazar. El muro es la
//     segunda pared, en GitHub, con una cuenta propia para las sesiones.
//   - Asume la entrada de PreToolUse de Claude Code. Lo que no sabe leer, lo niega.
//
// Para cambiar lo que niega: aquí y en sistema/herramientas/pared.test.mjs, en
// la misma solicitud, y la aprueba la fundadora (arquitectura/bases/06-antes-de-unir.md).

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

import { OrdenIlegible, leerOrden } from './leer-orden.mjs';

// La rama que solo cambia cuando la fundadora une una solicitud.
const RAMAS_PROTEGIDAS = new Set(['main']);

// Lo publicado de Coddvisor: se lee desde la terminal, pero no se le escribe.
const DOMINIOS_PUBLICADOS = ['coddvisor.com'];

const M = {
  unir: 'unir una solicitud es de la fundadora. Deje la solicitud lista, con la plantilla llena, y dígale que puede unirla.',
  aprobar: 'aprobar una solicitud es de la fundadora. Si revisó el cambio, deje su revisión como comentario (gh pr review --comment).',
  ghApi: 'por «gh api» una sesión solo escribe comentarios, respuestas y revisiones que no aprueban. Unir, aprobar corridas, cambiar la protección de main o la configuración del repositorio es de la fundadora. Para comentar use gh pr comment; para la descripción, gh pr edit --body-file.',
  graphqlSinVer: "la pared no ve qué hace esta consulta de GraphQL. Escríbala en -f query='...' para que se pueda revisar.",
  flujos: 'lanzar, encender o apagar un flujo de GitHub cambia lo que corre solo: despliegues, migraciones y revisiones. Lo hace la fundadora; los flujos de main arrancan solos al unir.',
  corridas: 'borrar una corrida borra el registro de lo que se hizo.',
  secretos: 'los secretos y las variables de GitHub los maneja la fundadora.',
  repositorio: 'la configuración del repositorio (nombre, visibilidad, llaves, borrarlo) es de la fundadora.',
  cuenta: 'la sesión de GitHub de esta computadora la maneja la fundadora. Para ver con qué cuenta se trabaja: gh auth status.',
  alias: 'un alias de gh puede esconder una orden que la pared niega. Escriba la orden completa.',
  subirAMain: 'nadie sube directo a main. Suba su rama (git push origin <su-rama>) y abra una solicitud: main cambia solo cuando la fundadora la une.',
  subirVarias: 'esta forma de git push sube o borra varias ramas a la vez, y puede tocar main o las de otras sesiones. Suba solo la suya: git push origin <su-rama>.',
  ramaVariable: 'la pared no sabe a qué rama sube «git push» con una variable. Escriba el nombre: git push origin <su-rama>.',
  baseLejana: (host) => `«${host}» es una base que no está en esta computadora. Desde aquí, psql y las direcciones postgres:// solo van a la base local (localhost o el Docker del ensayo). La base real cambia solo por GitHub: migraciones.yml, con la aprobación de la fundadora.`,
  baseServicio: 'una conexión por «service=» o PGSERVICE no dice a qué base va. Use -h localhost para la base de esta computadora; la base real cambia solo por GitHub.',
  supabase: 'la terminal de Supabase solo se usa contra la base de esta computadora (supabase start, db reset, migration new). Lo que llega a un proyecto real (db push, functions deploy, link, login, secrets) va por GitHub, con la aprobación de la fundadora: migraciones.yml y desplegar-servicio.yml.',
  publicar: 'publicar o cambiar un proyecto en Cloudflare o Vercel desde la terminal no pasa por GitHub. El repartidor se publica con desplegar-repartidor.yml, con la aprobación de la fundadora. Para probar: wrangler dev, o wrangler deploy --dry-run.',
  httpBase: 'llamar desde la terminal a la base real o a sus funciones (supabase.co, api.supabase.com) la toca sin pasar por GitHub. Pruebe contra la base de esta computadora.',
  httpEscribir: 'escribir desde la terminal en GitHub, Cloudflare, Vercel o en lo publicado de Coddvisor cambia algo real sin pasar por una solicitud. Para GitHub use gh pr; lo publicado se prueba en esta computadora.',
  tuberia: (shell) => `la pared no ve qué órdenes recibe «${shell}» por la tubería. Escriba la orden directamente.`,
  programaDesconocido: (texto) => `la pared no sabe qué programa corre «${texto}»: el nombre sale de una variable o de otra orden. Escriba el nombre del programa.`,
  ilegible: (detalle) => `la pared no pudo leer esta orden (${detalle}). Revise comillas y paréntesis, o escríbala más simple.`,
  profunda: 'la orden tiene demasiadas órdenes dentro de otras para revisarla. Escríbala más directa.',
  sinHerramienta: 'la pared no recibió qué herramienta se quiere usar, así que no puede revisarla.',
  sinOrden: 'la pared no recibió la orden que se quiere correr, así que no puede revisarla.',
  conector: (herramienta, servidor) => `«${herramienta}» (conector ${servidor}) escribe, despliega o compra. En Coddvisor esas herramientas están cerradas: la base real cambia por GitHub, con la aprobación de la fundadora, y contratar o comprar lo decide ella. Siguen abiertas las que solo leen (list_, get_, search_).`,
  confirmar: 'aplicar una migración o subir una función por un conector cambia una base real sin pasar por GitHub. Mientras la base del sitio no tenga su camino por GitHub (decisión 2 de arquitectura/propuestas/desarrollo-aumentado.md), lo confirma la fundadora. Si es la base del sistema, la respuesta es no: va por migraciones.yml.',
  autoMerge: 'activar la unión automática une la solicitud sin que la fundadora la apruebe.',
  modoPermisos: 'el modo de permisos de una sesión lo cambia la fundadora desde la app.',
};

const SEGUIR = Object.freeze({ decision: 'seguir', motivo: '' });
const negar = (motivo) => ({ decision: 'negar', motivo });
const preguntar = (motivo) => ({ decision: 'preguntar', motivo });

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
  if (nombre.startsWith('mcp__')) return revisarConector(nombre, datos, cwd, ambiente);
  return SEGUIR;
}

function revisarTexto(texto, dir, ambiente) {
  if (typeof texto !== 'string') return negar(M.sinOrden);
  return revisarOrden(texto, { dir, variables: {} }, ambiente, 0) ?? SEGUIR;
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
const LEE = /^(list|get|search)_/;
// Una herramienta que empieza como lectura y escribe igual (get_or_create_drive).
const VERBOS_QUE_ESCRIBEN = new Set(['create', 'delete', 'update', 'upsert', 'set', 'add', 'remove', 'deploy', 'buy', 'merge', 'pause', 'unpause', 'restore', 'reset', 'rebase', 'apply', 'execute', 'exec', 'run', 'cancel', 'revoke', 'transfer', 'share', 'trash', 'upload', 'write', 'patch', 'edit', 'enable', 'disable', 'invalidate', 'issue', 'activate', 'approve', 'promote', 'rollback', 'kill', 'stop', 'start', 'import', 'send', 'post', 'put', 'rename', 'move', 'copy', 'publish', 'submit', 'accept', 'assign', 'link', 'unlink', 'grant', 'purchase', 'order', 'pay', 'charge', 'refund', 'fork', 'replace', 'stage']);

function revisarConector(nombre, datos, cwd, ambiente) {
  const resto = nombre.slice('mcp__'.length);
  const corte = resto.lastIndexOf('__');
  const servidor = corte > 0 ? resto.slice(0, corte) : resto;
  const herramienta = corte > 0 ? resto.slice(corte + 2) : '';
  const cerrada = CERRADAS_EN_LA_APP[`${servidor}__${herramienta}`];
  if (cerrada) return negar(cerrada);
  if (servidor === 'terminal' && herramienta === 'run_in_terminal') return revisarTexto(datos.command, typeof datos.cwd === 'string' ? datos.cwd : cwd, ambiente);
  const primero = servidor.split('__')[0];
  if (SERVIDORES_DE_LA_APP.has(primero) || primero.startsWith('ccd_')) return SEGUIR;
  if (CONFIRMAR.has(herramienta)) return preguntar(M.confirmar);
  if (LEE.test(herramienta) && !herramienta.split('_').some((p) => VERBOS_QUE_ESCRIBEN.has(p))) return SEGUIR;
  return negar(M.conector(herramienta || nombre, servidor));
}

// --- La terminal ---

const RESERVADAS = new Set(['if', 'then', 'else', 'elif', 'fi', 'do', 'done', 'while', 'until', 'for', 'case', 'esac', 'select', '!', '{', '}', 'function', 'coproc']);
const ASIGNACION = /^[A-Za-z_][A-Za-z0-9_]*\+?=/;
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh', 'fish']);
const CLIENTES_POSTGRES = new Set(['psql', 'pg_dump', 'pg_dumpall', 'pg_restore', 'pg_basebackup', 'pgcli', 'createdb', 'dropdb', 'createuser', 'dropuser', 'vacuumdb', 'reindexdb', 'clusterdb', 'pg_receivewal', 'pg_recvlogical', 'pgbench', 'pg_amcheck']);
// Programas que la pared revisa aunque vengan detrás de pnpm o yarn.
const VIGILADOS = new Set(['gh', 'git', 'supabase', 'wrangler', 'vercel', ...CLIENTES_POSTGRES]);

// Órdenes que corren otra orden. Se quitan para ver la de adentro.
const ENVOLTORIOS = {
  sudo: { conValor: ['-u', '-g', '-h', '-p', '-C', '-D', '-r', '-t', '-U', '-T', '--user', '--group', '--host', '--prompt'] },
  env: { conValor: ['-u', '--unset', '-C', '--chdir'], cadena: ['-S', '--split-string'], asignaciones: true },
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

function revisarOrden(texto, estado, ambiente, profundidad) {
  if (profundidad > 6) return negar(M.profunda);
  let ordenes;
  try {
    ordenes = leerOrden(texto);
  } catch (error) {
    if (error instanceof OrdenIlegible) return negar(M.ilegible(error.message));
    throw error;
  }
  for (const orden of ordenes) {
    const r = revisarSimple(orden, estado, ambiente, profundidad);
    if (r) return r;
  }
  return null;
}

function revisarSimple(orden, estado, ambiente, profundidad) {
  // En cualquier palabra, una dirección de Postgres que no es de esta computadora.
  for (const p of orden.palabras) {
    const lejana = direccionesDeBase(p.texto).find((h) => !esLocal(h));
    if (lejana !== undefined) return negar(M.baseLejana(lejana));
  }
  let palabras = orden.palabras.slice();
  while (palabras.length > 0 && !palabras[0].cambia && RESERVADAS.has(palabras[0].texto)) palabras.shift();
  const asignaciones = {};
  while (palabras.length > 0 && ASIGNACION.test(palabras[0].texto)) {
    const [k, v] = partirAsignacion(palabras.shift().texto);
    asignaciones[k] = v;
  }
  if (palabras.length === 0) {
    if (!orden.anidada) Object.assign(estado.variables, asignaciones);
    return null;
  }

  const desenvuelta = quitarEnvoltorios(palabras, asignaciones);
  if (desenvuelta.cadena !== undefined) return revisarOrden(desenvuelta.cadena, { dir: estado.dir, variables: { ...estado.variables } }, ambiente, profundidad + 1);
  palabras = desenvuelta.palabras;
  if (palabras.length === 0) return null;
  if (palabras[0].cambia) return negar(M.programaDesconocido(palabras[0].texto));

  const nombre = programa(palabras[0].texto);
  const args = palabras.slice(1);
  const variables = { ...ambiente.variables, ...estado.variables, ...asignaciones };
  if (nombre === 'cd' || nombre === 'pushd') {
    if (!orden.anidada) estado.dir = moverse(estado.dir, args[0]?.texto);
    return null;
  }
  if (['export', 'declare', 'typeset', 'local', 'readonly'].includes(nombre)) {
    for (const a of args) {
      if (!ASIGNACION.test(a.texto)) continue;
      const [k, v] = partirAsignacion(a.texto);
      estado.variables[k] = v;
    }
    return null;
  }
  if (nombre === 'eval') return revisarOrden(args.map((a) => a.texto).join(' '), estado, ambiente, profundidad + 1);
  if (SHELLS.has(nombre)) return revisarShell(nombre, args, orden, estado, ambiente, profundidad);
  if (nombre === 'find') return revisarFind(args, estado, ambiente, profundidad);
  if (nombre === 'gh') return revisarGh(args.map((a) => a.texto), estado, ambiente);
  if (nombre === 'git') return revisarGit(args, estado, ambiente);
  if (['npm', 'pnpm', 'yarn', 'bun'].includes(nombre)) return revisarScript(nombre, args.map((a) => a.texto), estado, ambiente, profundidad);
  if (nombre === 'supabase') return revisarSupabase(args.map((a) => a.texto));
  if (nombre === 'wrangler') return revisarWrangler(args.map((a) => a.texto));
  if (nombre === 'vercel') return revisarVercel(args.map((a) => a.texto));
  if (['curl', 'wget', 'http', 'https', 'xh', 'xhs'].includes(nombre)) return revisarHttp(nombre, args.map((a) => a.texto));
  if (CLIENTES_POSTGRES.has(nombre)) return revisarClientePostgres(args.map((a) => a.texto), variables);
  return null;
}

function quitarEnvoltorios(palabras, asignaciones) {
  let resto = palabras;
  for (let vuelta = 0; vuelta < 12 && resto.length > 0; vuelta++) {
    if (resto[0].cambia) break;
    const nombre = programa(resto[0].texto);
    const segunda = resto[1]?.texto;
    // npm exec, npm x, pnpm exec, pnpm dlx, yarn exec, yarn dlx, bun x
    const ejecutor = (nombre === 'npm' && (segunda === 'exec' || segunda === 'x')) || ((nombre === 'pnpm' || nombre === 'yarn') && (segunda === 'exec' || segunda === 'dlx')) || (nombre === 'bun' && segunda === 'x');
    if (ejecutor) {
      const r = saltarOpciones(resto.slice(2), ENVOLTORIOS.npx, asignaciones);
      if (r.cadena !== undefined) return { cadena: r.cadena };
      resto = r.resto;
      continue;
    }
    if ((nombre === 'pnpm' || nombre === 'yarn') && segunda !== undefined && VIGILADOS.has(programa(segunda))) {
      resto = resto.slice(1);
      continue;
    }
    const regla = ENVOLTORIOS[nombre];
    if (!regla) break;
    const r = saltarOpciones(resto.slice(1), regla, asignaciones);
    if (r.detener) return { palabras: [] };
    if (r.cadena !== undefined) return { cadena: r.cadena };
    if (regla.unir) return { cadena: r.resto.map((p) => p.texto).join(' ') };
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
    if (cadena.has(t)) return { cadena: palabras[i + 1]?.texto ?? '' };
    const bandera = t.split('=')[0];
    if (t.includes('=') && cadena.has(bandera)) return { cadena: t.slice(bandera.length + 1) };
    i += conValor.has(t) ? 2 : 1;
  }
  return { resto: palabras.slice(i + (regla.saltar ?? 0)) };
}

function revisarShell(nombre, args, orden, estado, ambiente, profundidad) {
  let conTexto = false;
  let i = 0;
  for (; i < args.length; i++) {
    const t = args[i].texto;
    if (t === '--') { i++; break; }
    if (t === '-o' || t === '+o' || t === '--rcfile' || t === '--init-file') { i++; continue; }
    if (/^-[A-Za-z]+$/.test(t)) { if (t.includes('c')) conTexto = true; continue; }
    if (/^[-+]/.test(t)) continue;
    break;
  }
  const estadoNuevo = { dir: estado.dir, variables: { ...estado.variables } };
  if (conTexto) return args[i] ? revisarOrden(args[i].texto, estadoNuevo, ambiente, profundidad + 1) : null;
  // Corre un archivo: la pared no lo abre (es una red, no un muro).
  if (i < args.length) return null;
  if (orden.entrada !== null) return revisarOrden(orden.entrada, estadoNuevo, ambiente, profundidad + 1);
  if (orden.deTuberia) return negar(M.tuberia(nombre));
  return null;
}

// find -exec orden {} \; corre la orden por cada archivo.
function revisarFind(args, estado, ambiente, profundidad) {
  for (let i = 0; i < args.length; i++) {
    if (!['-exec', '-execdir', '-ok', '-okdir'].includes(args[i].texto)) continue;
    const fin = args.findIndex((a, j) => j > i && (a.texto === ';' || a.texto === '+'));
    const palabras = args.slice(i + 1, fin < 0 ? args.length : fin);
    const r = revisarSimple({ palabras, entrada: null, deTuberia: false, anidada: true }, estado, ambiente, profundidad + 1);
    if (r) return r;
  }
  return null;
}

// --- GitHub ---

function revisarGh(args, estado, ambiente) {
  const pos = posicionales(args, new Set(['-R', '--repo', '--hostname']));
  const [grupo, sub] = pos;
  if (grupo === 'pr' && sub === 'merge') return negar(M.unir);
  if (grupo === 'pr' && sub === 'review' && args.some((t) => t === '--approve' || /^-[A-Za-z]*a[A-Za-z]*$/.test(t))) return negar(M.aprobar);
  if (grupo === 'api') return revisarGhApi(args.slice(args.indexOf('api') + 1), estado, ambiente);
  if (grupo === 'workflow' && ['run', 'enable', 'disable'].includes(sub)) return negar(M.flujos);
  if (grupo === 'run' && sub === 'delete') return negar(M.corridas);
  if ((grupo === 'secret' || grupo === 'variable') && ['set', 'delete', 'remove'].includes(sub)) return negar(M.secretos);
  if (grupo === 'repo' && ['edit', 'delete', 'rename', 'archive', 'unarchive'].includes(sub)) return negar(M.repositorio);
  if (grupo === 'repo' && sub === 'deploy-key' && ['add', 'delete'].includes(pos[2])) return negar(M.repositorio);
  if (grupo === 'auth' && sub !== undefined && sub !== 'status') return negar(M.cuenta);
  if (grupo === 'alias' && (sub === 'set' || sub === 'import')) return negar(M.alias);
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
    const t = args[i];
    if (t === '-X' || t === '--method') { metodo = (args[++i] ?? '').toUpperCase(); continue; }
    if (t.startsWith('--method=')) { metodo = t.slice('--method='.length).toUpperCase(); continue; }
    if (/^-X./.test(t)) { metodo = t.slice(2).toUpperCase(); continue; }
    if (['-f', '--raw-field', '-F', '--field'].includes(t)) { campos.push({ tipado: t === '-F' || t === '--field', par: args[++i] ?? '' }); continue; }
    if (t.startsWith('--raw-field=') || t.startsWith('--field=')) { campos.push({ tipado: t.startsWith('--field='), par: t.slice(t.indexOf('=') + 1) }); continue; }
    if (/^-[fF]./.test(t)) { campos.push({ tipado: t[1] === 'F', par: t.slice(2) }); continue; }
    if (t === '--input') { archivo = args[++i] ?? ''; continue; }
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
    if (!consulta || archivo !== null || (consulta.tipado && consulta.par.startsWith('query=@'))) return negar(M.graphqlSinVer);
    if (campos.some((c) => /=APPROVE$/i.test(c.par))) return negar(M.aprobar);
    return revisarGraphql(consulta.par.slice('query='.length));
  }

  const efectivo = metodo ?? (campos.length > 0 || archivo !== null ? 'POST' : 'GET');
  if (efectivo === 'GET' || efectivo === 'HEAD') return null;
  const permitida = ESCRITURAS_PERMITIDAS.find(({ metodos, patron }) => metodos.includes(efectivo) && patron.test(limpia));
  if (!permitida) return negar(M.ghApi);
  if (permitida.revision) {
    if (/^APPROVE$/i.test(campo('event')?.par.slice('event='.length) ?? '')) return negar(M.aprobar);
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

function revisarGit(args, estado, ambiente) {
  let dir = estado.dir;
  const config = [];
  let i = 0;
  for (; i < args.length; i++) {
    const t = args[i].texto;
    if (t === '-C') { dir = path.resolve(dir, args[++i]?.texto ?? '.'); continue; }
    if (t === '-c') { config.push('-c', args[++i]?.texto ?? ''); continue; }
    if (['--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env'].includes(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    break;
  }
  if (args[i]?.texto !== 'push') return null;
  const preguntarGit = (consulta) => ambiente.git(dir, [...config, ...consulta]);
  const ramaActual = () => preguntarGit(['symbolic-ref', '--quiet', '--short', 'HEAD']);

  const banderas = new Set();
  const posicionalesPush = [];
  const resto = args.slice(i + 1);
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
    const rama = ramaActual();
    if (rama && RAMAS_PROTEGIDAS.has(rama)) return negar(M.subirAMain);
    const destino = preguntarGit(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{push}']);
    if (destino && RAMAS_PROTEGIDAS.has(destino.slice(destino.indexOf('/') + 1))) return negar(M.subirAMain);
    return null;
  }
  const borrar = banderas.has('--delete') || banderas.has('-d');
  for (const refspec of refspecs) {
    if (refspec.cambia) return negar(M.ramaVariable);
    const destino = destinoDeRefspec(refspec.texto, borrar, ramaActual);
    if (destino.includes('*')) return negar(M.subirVarias);
    if (RAMAS_PROTEGIDAS.has(destino)) return negar(M.subirAMain);
  }
  return null;
}

// La rama de GitHub que cambia un refspec: «origen:destino», «+rama», «:rama» (borrar).
function destinoDeRefspec(refspec, borrar, ramaActual) {
  const s = refspec.replace(/^\+/, '');
  const dosPuntos = s.indexOf(':');
  let destino = borrar || dosPuntos < 0 ? s : s.slice(dosPuntos + 1) || s.slice(0, dosPuntos);
  if (destino === 'HEAD' || destino === '@') destino = ramaActual() ?? 'HEAD';
  return destino.replace(/^refs\/heads\//, '');
}

// --- Scripts de package.json ---

function revisarScript(nombre, args, estado, ambiente, profundidad) {
  let dir = estado.dir;
  let i = 0;
  for (; i < args.length; i++) {
    const t = args[i];
    if (['--prefix', '-C', '--dir', '--cwd'].includes(t)) { dir = path.resolve(dir, args[++i] ?? '.'); continue; }
    if (/^--(prefix|dir|cwd)=/.test(t)) { dir = path.resolve(dir, t.slice(t.indexOf('=') + 1)); continue; }
    if (['-w', '--workspace', '--filter'].includes(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    break;
  }
  const sub = args[i];
  let script;
  if (['run', 'run-script', 'rum', 'urn'].includes(sub)) script = args.slice(i + 1).find((t) => !t.startsWith('-'));
  else if (['test', 't', 'tst'].includes(sub)) script = 'test';
  else if (['start', 'stop', 'restart'].includes(sub)) script = sub;
  else if (nombre !== 'npm') script = sub;
  if (!script) return null;
  const contenido = ambiente.leerArchivo(path.join(dir, 'package.json'));
  if (contenido === null) return null;
  let scripts;
  try {
    scripts = JSON.parse(contenido).scripts ?? {};
  } catch {
    return null;
  }
  // npm corre también el pre y el post de cada script.
  for (const cual of [`pre${script}`, script, `post${script}`]) {
    if (typeof scripts[cual] !== 'string') continue;
    const r = revisarOrden(scripts[cual], { dir, variables: { ...estado.variables } }, ambiente, profundidad + 1);
    if (r) return r;
  }
  return null;
}

// --- Bases de datos ---

const PSQL_CON_VALOR = new Set(['-c', '--command', '-f', '--file', '-U', '--username', '-p', '--port', '-o', '--output', '-v', '--set', '--variable', '-P', '--pset', '-L', '--log-file']);

function revisarClientePostgres(args, variables) {
  const hosts = [];
  let servicio = false;
  const sumar = (conexion) => {
    const r = destinosDeConexion(conexion);
    hosts.push(...r.hosts);
    servicio ||= r.servicio;
  };
  for (let i = 0; i < args.length; i++) {
    const t = args[i];
    if (t === '-h' || t === '--host') { hosts.push(args[++i] ?? ''); continue; }
    if (t.startsWith('--host=')) { hosts.push(t.slice('--host='.length)); continue; }
    if (/^-h./.test(t)) { hosts.push(t.slice(2)); continue; }
    if (t === '-d' || t === '--dbname') { sumar(args[++i] ?? ''); continue; }
    if (t.startsWith('--dbname=')) { sumar(t.slice('--dbname='.length)); continue; }
    if (PSQL_CON_VALOR.has(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    sumar(t);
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

// Las direcciones postgres:// que aparecen en un texto, con sus hosts.
function direccionesDeBase(texto) {
  return [...texto.matchAll(/postgres(?:ql)?:\/\/[^\s'"]*/gi)].flatMap(([uri]) => hostsDeUri(uri));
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
  const pos = posicionales(args, new Set(['--workdir', '--network-id', '-o', '--output', '--profile', '--dns-resolver', '--db-url', '--project-ref', '--project-id', '-s', '--schema', '-p', '--password']));
  const [uno, dos] = pos;
  if (uno === undefined || pideAyuda(args)) return null;
  const remoto = args.some((t) => t === '--linked' || /^--project-(ref|id)(=|$)/.test(t));
  const dbUrl = valorDe(args, '--db-url');
  const urlLocal = dbUrl !== undefined && hostsDeUri(dbUrl).every(esLocal);
  if (dbUrl !== undefined && !urlLocal) return negar(M.supabase);
  if (['start', 'stop', 'status', 'init', 'help', 'completion', 'logout'].includes(uno)) return null;
  // Lo que por omisión trabaja con la base de esta computadora.
  const LOCALES = { db: ['reset', 'diff', 'lint', 'start'], migration: ['new', 'up', 'down', 'squash'], functions: ['new', 'serve'], test: ['db', 'new'], gen: ['types', 'keys', 'signing-key', 'bearer-jwt'] };
  if (LOCALES[uno]?.includes(dos) && !remoto) return null;
  // migration list mira el proyecto enlazado, salvo que se le diga --local.
  if (uno === 'migration' && dos === 'list' && !remoto && (args.includes('--local') || urlLocal)) return null;
  return negar(M.supabase);
}

// --- Cloudflare y Vercel ---

function revisarWrangler(args) {
  const [uno, dos] = posicionales(args, new Set(['-c', '--config', '-e', '--env', '--cwd']));
  if (uno === undefined || pideAyuda(args)) return null;
  if (['dev', 'types', 'whoami', 'logout', 'help', 'version', 'docs', 'telemetry'].includes(uno)) return null;
  if (uno === 'pages' && dos === 'dev') return null;
  if ((uno === 'deploy' || (uno === 'versions' && dos === 'upload')) && args.includes('--dry-run')) return null;
  if (['d1', 'kv', 'r2'].includes(uno) && args.includes('--local')) return null;
  return negar(M.publicar);
}

function revisarVercel(args) {
  if (pideAyuda(args)) return null;
  if (args.some((t) => t === '--prod' || t === '--production' || t.startsWith('--prod='))) return negar(M.publicar);
  const [uno, dos] = posicionales(args, new Set(['--scope', '--token', '-t', '-S', '--cwd', '-A', '--local-config', '-Q', '--global-config', '-e', '--env', '-b', '--build-env', '-m', '--meta']));
  if (uno === undefined) return args.length > 0 && args.every((t) => ['--version', '-v', '--help', '-h'].includes(t)) ? null : negar(M.publicar);
  if (['dev', 'build', 'help', 'whoami', 'logout', 'ls', 'list', 'inspect', 'logs'].includes(uno)) return null;
  if (uno === 'env' && dos === 'ls') return null;
  return negar(M.publicar);
}

// --- Llamadas por internet ---

const HOSTS_DE_BASE = [/\.supabase\.co$/, /\.supabase\.in$/, /^api\.supabase\.com$/, /\.pooler\.supabase\.com$/];
const HOSTS_QUE_NO_SE_ESCRIBEN = [/^api\.github\.com$/, /^uploads\.github\.com$/, /^github\.com$/, /^api\.cloudflare\.com$/, /^api\.vercel\.com$/, ...DOMINIOS_PUBLICADOS.map((d) => new RegExp(`(^|\\.)${d.replace(/\./g, '\\.')}$`))];
const CURL_DATOS = new Set(['-d', '--data', '--data-raw', '--data-binary', '--data-urlencode', '--data-ascii', '-F', '--form', '--form-string', '--json', '-T', '--upload-file']);
const CURL_CON_VALOR = new Set(['-o', '--output', '-H', '--header', '-u', '--user', '-A', '--user-agent', '-e', '--referer', '-b', '--cookie', '-c', '--cookie-jar', '-x', '--proxy', '-w', '--write-out', '-m', '--max-time', '--connect-timeout', '-K', '--config', '-r', '--range', '-E', '--cert', '--key', '--cacert', '--resolve', '--retry', '-Y', '-y', '--limit-rate', '-z', '--time-cond', '-C', '--continue-at', '--max-redirs', '--oauth2-bearer', '--interface', '-U', '--proxy-user', '--url-query', '-D', '--dump-header', '--stderr', '--trace', '--trace-ascii', '-Q', '--quote', '--aws-sigv4', '--connect-to']);
// Letras cortas de curl que llevan valor: si van al final de un grupo (-sXPOST, -so archivo), el valor sigue.
const CURL_LETRAS_CON_VALOR = new Set([...'oHuAebcxwmKrEYyzCUDQ']);

function revisarHttp(nombre, args) {
  const { metodo, urls } = nombre === 'curl' ? leerCurl(args) : nombre === 'wget' ? leerWget(args) : leerHttpie(args);
  for (const url of urls) {
    const host = hostDeUrl(url);
    if (!host) continue;
    if (HOSTS_DE_BASE.some((re) => re.test(host))) return negar(M.httpBase);
    if (!['GET', 'HEAD', 'OPTIONS'].includes(metodo) && HOSTS_QUE_NO_SE_ESCRIBEN.some((re) => re.test(host))) return negar(M.httpEscribir);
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
    const t = args[i];
    if (t === '-X' || t === '--request') { metodo = (args[++i] ?? '').toUpperCase(); continue; }
    if (t.startsWith('--request=')) { metodo = t.slice('--request='.length).toUpperCase(); continue; }
    if (CURL_DATOS.has(t)) { datos = true; i++; continue; }
    if (t.startsWith('--') && CURL_DATOS.has(t.split('=')[0])) { datos = true; continue; }
    if (t === '-G' || t === '--get') { soloGet = true; continue; }
    if (t === '-I' || t === '--head') { cabecera = true; continue; }
    if (t === '--url') { urls.push(args[++i] ?? ''); continue; }
    if (CURL_CON_VALOR.has(t)) { i++; continue; }
    if (/^-[A-Za-z]/.test(t) && !t.startsWith('--')) {
      // Un grupo de letras: -sSL, -fsSL, -sI, -XPOST, -sd '{}'
      for (let k = 1; k < t.length; k++) {
        const letra = t[k];
        const ultima = k === t.length - 1;
        if (letra === 'X') { metodo = (ultima ? args[++i] ?? '' : t.slice(k + 1)).toUpperCase(); break; }
        if (letra === 'I') cabecera = true;
        if (letra === 'G') soloGet = true;
        if ('dFT'.includes(letra)) { datos = true; if (ultima) i++; break; }
        if (CURL_LETRAS_CON_VALOR.has(letra)) { if (ultima) i++; break; }
      }
      continue;
    }
    if (t.startsWith('-')) continue;
    urls.push(t);
  }
  return { metodo: metodo ?? (cabecera ? 'HEAD' : datos && !soloGet ? 'POST' : 'GET'), urls };
}

function leerWget(args) {
  let metodo = null;
  let datos = false;
  const urls = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i];
    if (t === '--method') { metodo = (args[++i] ?? '').toUpperCase(); continue; }
    if (t.startsWith('--method=')) { metodo = t.slice('--method='.length).toUpperCase(); continue; }
    if (/^--(post|body)-(data|file)(=|$)/.test(t)) { datos = true; if (!t.includes('=')) i++; continue; }
    if (t === '-O' || t === '-o' || t === '--output-document' || t === '--header' || t === '-U' || t === '--user-agent') { i++; continue; }
    if (t.startsWith('-')) continue;
    urls.push(t);
  }
  return { metodo: metodo ?? (datos ? 'POST' : 'GET'), urls };
}

// httpie y xh: http [MÉTODO] URL [campo=valor ...]
function leerHttpie(args) {
  const pos = args.filter((t) => !t.startsWith('-'));
  let metodo = null;
  if (pos[0] && /^[A-Z]+$/.test(pos[0])) metodo = pos.shift();
  const [url, ...campos] = pos;
  const conDatos = campos.some((c) => /^[^:=@]+(=|:=|@)/.test(c));
  return { metodo: metodo ?? (conDatos ? 'POST' : 'GET'), urls: url ? [url] : [] };
}

function hostDeUrl(texto) {
  const conEsquema = /^[a-z][a-z0-9+.-]*:\/\//i.test(texto);
  if (!conEsquema && !/^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(:\d+)?(\/|$)/.test(texto)) return null;
  try {
    return new URL(conEsquema ? texto : `http://${texto}`).hostname.toLowerCase();
  } catch {
    return null;
  }
}

// --- Pequeñas piezas ---

// El nombre del programa sin su carpeta ni su versión (npx supabase@2.1 → supabase).
// En macOS los nombres no distinguen mayúsculas: GH corre gh.
function programa(texto) {
  return (texto.split('/').pop() ?? '').replace(/(.)@.*$/, '$1').toLowerCase();
}

function posicionales(args, conValor) {
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    const t = args[i];
    if (conValor.has(t)) { i++; continue; }
    if (t.startsWith('-')) continue;
    pos.push(t);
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

function moverse(dir, destino) {
  if (!destino || destino === '~') return homedir();
  if (destino.startsWith('~/')) return path.join(homedir(), destino.slice(2));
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
