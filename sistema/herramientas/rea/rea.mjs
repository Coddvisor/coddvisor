// REA al día: las piezas para pasar a una versión nueva de REA (rea-agents en
// npm) sin que la pared pierda de vista sus herramientas destructivas.
//
// La versión vive en dos archivos que cambian juntos (la prueba de la pared lo
// exige): .mcp.json, que la arranca en cada sesión, y .claude/hooks/rea.json,
// con las herramientas que esa versión marca como destructivas (la pared las
// pregunta) y el Node que pide. La lista sale de lo que la propia versión
// declara al arrancar: en su lista de herramientas (tools/list), las que traen
// destructiveHint.
//
// Lo usan el flujo semanal .github/workflows/rea-al-dia.yml, que abre la
// solicitud, y npm run rea:al-dia, para hacerlo a mano. Ver .claude/LEEME.md,
// «REA, el servidor de análisis».

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PAQUETE = 'rea-agents';
export const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
export const ARCHIVOS = { mcp: '.mcp.json', lista: '.claude/hooks/rea.json' };

const VERSION_FIJA = /^\d+\.\d+\.\d+$/;
const NOMBRE_DE_HERRAMIENTA = /^[a-z][a-z0-9_]{0,79}$/;
const RANGO_DE_NODE = /^[0-9A-Za-z.^~<>=| *-]{1,200}$/;

export const esVersionFija = (version) => typeof version === 'string' && VERSION_FIJA.test(version);

/** Compara dos versiones fijas (1.2.3): negativo si a es anterior, 0 si son iguales. */
export function compararVersiones(a, b) {
  if (!esVersionFija(a) || !esVersionFija(b)) throw new Error(`no son versiones fijas: «${a}» y «${b}»`);
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/**
 * ¿La versión de Node cumple el rango que pide el paquete (engines.node)?
 * Entiende alternativas con «||» de la forma ^X.Y.Z, >=X.Y.Z o X.Y.Z. Con otra
 * forma devuelve null: no se sabe, y quien pregunta no debe dar por bueno nada.
 */
export function nodeCumple(version, rango) {
  const actual = version.replace(/^v/, '');
  if (!esVersionFija(actual) || typeof rango !== 'string') return null;
  let cumple = false;
  for (const parte of rango.split('||').map((p) => p.trim())) {
    const m = /^(\^|>=)?(\d+\.\d+\.\d+)$/.exec(parte);
    if (!m) return null;
    const [, signo, minima] = m;
    if (!signo) cumple ||= compararVersiones(actual, minima) === 0;
    else if (signo === '>=') cumple ||= compararVersiones(actual, minima) >= 0;
    else cumple ||= actual.split('.')[0] === minima.split('.')[0] && compararVersiones(actual, minima) >= 0;
  }
  return cumple;
}

/**
 * Los días que espera una versión recién publicada antes de poder entrar: la
 * misma regla que sistema/.npmrc (min-release-age) pone a todo paquete del
 * sistema. Si alguien publica una versión dañina, suele descubrirse en esos días.
 */
export function diasDeEspera(raiz = RAIZ) {
  const npmrc = readFileSync(path.join(raiz, 'sistema/.npmrc'), 'utf8');
  const dias = /^min-release-age=(\d+)\s*$/m.exec(npmrc)?.[1];
  if (dias === undefined) throw new Error('sistema/.npmrc no dice min-release-age: no se sabe cuánto esperar');
  return Number(dias);
}

/**
 * La versión fija más nueva publicada hace al menos `dias` días, de lo que
 * devuelve «npm view <paquete> time». Sin ninguna, null.
 */
export function ultimaConEspera(tiempos, ahora, dias) {
  const limite = ahora.getTime() - dias * 86_400_000;
  let mejor = null;
  for (const [version, fecha] of Object.entries(tiempos ?? {})) {
    if (!esVersionFija(version)) continue;
    const publicada = Date.parse(fecha);
    if (Number.isNaN(publicada) || publicada > limite) continue;
    if (mejor === null || compararVersiones(version, mejor) > 0) mejor = version;
  }
  return mejor;
}

/** Las herramientas que una versión marca como destructivas, ordenadas, de su tools/list. */
export function herramientasDestructivas(herramientas) {
  if (!Array.isArray(herramientas) || herramientas.length === 0) throw new Error('REA no devolvió ninguna herramienta');
  const nombres = new Set();
  for (const h of herramientas) {
    if (!NOMBRE_DE_HERRAMIENTA.test(h?.name ?? '')) throw new Error(`REA devolvió una herramienta con un nombre que no se entiende: ${JSON.stringify(h?.name).slice(0, 100)}`);
    if (h.annotations?.destructiveHint === true) nombres.add(h.name);
  }
  if (nombres.size === 0) throw new Error('REA no marcó ninguna herramienta como destructiva: algo cambió en cómo las declara');
  return [...nombres].sort();
}

/**
 * Revisa lo que llega del trabajo que corrió REA antes de escribir con ello:
 * ese trabajo ejecutó un programa ajeno, y lo que devuelve se trata como dato
 * sin confianza.
 */
export function validarListaNueva(datos) {
  const errores = [];
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return ['no es un objeto'];
  const sobran = Object.keys(datos).filter((k) => !['version', 'node', 'preguntan'].includes(k));
  if (sobran.length) errores.push(`trae campos que no se esperan: ${sobran.join(', ')}`);
  if (!esVersionFija(datos.version)) errores.push('la versión no es fija (X.Y.Z)');
  if (typeof datos.node !== 'string' || !RANGO_DE_NODE.test(datos.node)) errores.push('el Node que pide no se entiende');
  if (!Array.isArray(datos.preguntan) || datos.preguntan.length === 0) errores.push('la lista de destructivas está vacía');
  else {
    if (!datos.preguntan.every((n) => typeof n === 'string' && NOMBRE_DE_HERRAMIENTA.test(n))) errores.push('un nombre de la lista no se entiende');
    else if (datos.preguntan.some((n, i, a) => i > 0 && a[i - 1] >= n)) errores.push('la lista no está ordenada o repite un nombre');
  }
  return errores;
}

/** El rea.json nuevo: la versión, su lista y el Node que pide; el porqué no cambia. */
export function armarLista(anterior, { version, node, preguntan }) {
  return {
    version,
    fuente: `Las herramientas que ${PAQUETE}@${version} marca con destructiveHint en su lista (tools/list). Las anota npm run rea:al-dia (sistema/herramientas/rea/).`,
    por_que: anterior.por_que,
    node,
    preguntan,
  };
}

/** El texto de .mcp.json con la versión nueva, sin tocar lo demás. */
export function cambiarVersionEnMcp(texto, version) {
  if (!esVersionFija(version)) throw new Error(`versión no fija: ${version}`);
  const patron = new RegExp(`"${PAQUETE}@\\d+\\.\\d+\\.\\d+"`, 'g');
  const veces = (texto.match(patron) ?? []).length;
  if (veces !== 1) throw new Error(`.mcp.json nombra ${veces} veces a ${PAQUETE}@<versión>; se espera una`);
  return texto.replace(patron, `"${PAQUETE}@${version}"`);
}

/** Lo que cambia entre dos listas de destructivas. */
export function diferencia(anterior, nueva) {
  const a = new Set(anterior);
  const n = new Set(nueva);
  return { agregadas: nueva.filter((x) => !a.has(x)), quitadas: anterior.filter((x) => !n.has(x)) };
}

/** La versión fijada hoy, si los dos archivos coinciden. */
export function versionFijada(raiz = RAIZ) {
  const lista = JSON.parse(readFileSync(path.join(raiz, ARCHIVOS.lista), 'utf8'));
  const mcp = JSON.parse(readFileSync(path.join(raiz, ARCHIVOS.mcp), 'utf8'));
  const enMcp = mcp.mcpServers?.rea?.args?.find((a) => a.startsWith(`${PAQUETE}@`))?.slice(PAQUETE.length + 1);
  if (enMcp !== lista.version) throw new Error(`.mcp.json arranca ${PAQUETE}@${enMcp} y hooks/rea.json es de la ${lista.version}: deben coincidir`);
  return { version: lista.version, lista };
}

/** Escribe los dos archivos para la versión nueva. Devuelve lo que cambió. */
export function aplicar(datos, raiz = RAIZ) {
  const errores = validarListaNueva(datos);
  if (errores.length) throw new Error(`la lista nueva no sirve: ${errores.join('; ')}`);
  const { version: anterior, lista } = versionFijada(raiz);
  const rutaMcp = path.join(raiz, ARCHIVOS.mcp);
  writeFileSync(rutaMcp, cambiarVersionEnMcp(readFileSync(rutaMcp, 'utf8'), datos.version));
  writeFileSync(path.join(raiz, ARCHIVOS.lista), `${JSON.stringify(armarLista(lista, datos), null, 2)}\n`);
  return { anterior, nueva: datos.version, nodeAntes: lista.node ?? null, node: datos.node, ...diferencia(lista.preguntan, datos.preguntan) };
}

/**
 * Arranca una versión de REA como lo hace una sesión (.mcp.json) y le pide su
 * lista de herramientas. `programa` cambia lo que se arranca, para las pruebas.
 */
export function pedirHerramientas(version, { plazoMs = 600_000, programa = ['npx', ['-y', `${PAQUETE}@${version}`, 'mcp']] } = {}) {
  if (!esVersionFija(version)) throw new Error(`versión no fija: ${version}`);
  return new Promise((resolver, rechazar) => {
    const [comando, argumentos] = programa;
    const hijo = spawn(comando, argumentos, { stdio: ['pipe', 'pipe', 'pipe'], shell: process.platform === 'win32' });
    let errores = '';
    let resto = '';
    let listo = false;
    const terminar = (fn, valor) => {
      if (listo) return;
      listo = true;
      clearTimeout(plazo);
      hijo.kill();
      fn(valor);
    };
    const plazo = setTimeout(() => terminar(rechazar, new Error(`REA ${version} no respondió en ${plazoMs / 1000} s. ${errores.slice(-800)}`)), plazoMs);
    const enviar = (m) => hijo.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...m })}\n`);
    hijo.stderr.on('data', (d) => { errores = (errores + d).slice(-4000); });
    hijo.on('error', (e) => terminar(rechazar, e));
    hijo.on('exit', (codigo) => terminar(rechazar, new Error(`REA ${version} terminó (código ${codigo}) sin dar su lista. ${errores.slice(-800)}`)));
    hijo.stdout.on('data', (d) => {
      resto += d;
      let corte;
      while ((corte = resto.indexOf('\n')) >= 0) {
        const linea = resto.slice(0, corte).trim();
        resto = resto.slice(corte + 1);
        let mensaje;
        try { mensaje = JSON.parse(linea); } catch { continue; }
        if (mensaje.id === 1) {
          if (mensaje.error) return terminar(rechazar, new Error(`REA no aceptó el saludo: ${JSON.stringify(mensaje.error)}`));
          enviar({ method: 'notifications/initialized' });
          enviar({ id: 2, method: 'tools/list', params: {} });
        } else if (mensaje.id === 2) {
          if (mensaje.error) return terminar(rechazar, new Error(`REA no dio su lista: ${JSON.stringify(mensaje.error)}`));
          if (mensaje.result?.nextCursor) return terminar(rechazar, new Error('REA dio su lista en varias páginas: falta leer las demás'));
          return terminar(resolver, mensaje.result?.tools ?? []);
        }
      }
    });
    enviar({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'coddvisor-rea-al-dia', version: '1' } } });
  });
}

const enCodigo = (nombres) => nombres.map((n) => `\`${n}\``).join(', ');

/** El texto de la solicitud que abre el flujo semanal: qué cambia y qué mira quien aprueba. */
export function cuerpoDeLaSolicitud(cambio, total, dias) {
  const { anterior, nueva, nodeAntes, node, agregadas, quitadas } = cambio;
  const cambioNode = nodeAntes !== null && nodeAntes !== node;
  const decide = [];
  if (quitadas.length) decide.push(`- [ ] REA ya no marca como destructivas ${enCodigo(quitadas)}: al unir, la pared deja de preguntarlas. Mire en el enlace de arriba qué hacen ahora. Si no está de acuerdo, cierre la solicitud.`);
  if (cambioNode) decide.push(`- [ ] REA ahora pide Node \`${node}\` (antes \`${nodeAntes}\`). Con uno anterior su servidor no arranca: avise al equipo al unir. \`npm run verificar\` le avisa a cada uno.`);
  return [
    '**Este cambio toca `.claude/` (la lista de la pared para REA): lo dice en esta línea propia.**',
    '',
    '## Plan',
    '',
    'No cambia código.',
    '',
    '## Qué cambia',
    '',
    `REA pasa de la versión ${anterior} a la ${nueva}. Esta solicitud la abrió el flujo semanal «REA al día» (\`.github/workflows/rea-al-dia.yml\`).`,
    '',
    `- \`.mcp.json\` arranca \`${PAQUETE}@${nueva}\`.`,
    `- \`.claude/hooks/rea.json\` trae las ${total} herramientas que la ${nueva} marca como destructivas. La pared las pregunta antes de usarlas.`,
    `  - Nuevas, que la pared va a preguntar: ${agregadas.length ? enCodigo(agregadas) : 'ninguna'}.`,
    `  - Que deja de marcar, y la pared deja de preguntar: ${quitadas.length ? enCodigo(quitadas) : 'ninguna'}.`,
    `- El Node que pide: \`${node}\`${cambioNode ? ` (antes \`${nodeAntes}\`)` : ', igual que antes'}.`,
    '',
    `Qué trae la versión: https://github.com/morluto/rea/compare/${PAQUETE}-${anterior}...${PAQUETE}-${nueva}`,
    '',
    '## Qué decide quien aprueba',
    '',
    ...(decide.length ? decide : ['Nada: solo revisar y unir.']),
    '',
    '## Trabajo relacionado',
    '',
    'Si queda abierta otra solicitud «REA …» de una versión anterior, esta la reemplaza: ciérrela sin unir.',
    '',
    '## Cómo se comprobó',
    '',
    `- La lista sale de lo que la propia versión ${nueva} declara al arrancar (las herramientas con \`destructiveHint\`), en un trabajo de GitHub sin permiso de escribir. El trabajo que escribe no corre REA y revisa esa lista antes de usarla.`,
    `- La ${nueva} se publicó hace al menos ${dias} días: el flujo no propone una versión más reciente, la misma espera que \`sistema/.npmrc\` (\`min-release-age\`) pone a todo paquete del sistema.`,
    '- La revisión obligatoria «Reglas de la base, valores fijos y pruebas» la lanza el mismo flujo: GitHub no la arranca sola en una solicitud que abre un flujo.',
    '',
    '## Revisión independiente',
    '',
    'No hubo: solo cambian una versión y una lista, sin código.',
    '',
    '## Lo que revisa la máquina',
    '',
    '- [ ] `npm run verificar` pasa en `sistema/`: es la revisión obligatoria de esta solicitud.',
    '',
    'No trae migraciones ni contratos.',
    '',
    '## Lo que responde una persona',
    '',
    'No aplica: no cambia el sistema ni el sitio, solo la herramienta de análisis de quien programa.',
    '',
    '## Después de unir',
    '',
    'Cada persona actualiza su copia principal (`git pull` en `main`). Las sesiones que se abran después arrancan la versión nueva.',
    '',
  ].join('\n');
}
