// Lo que deciden las pruebas de carga sin hablar con nadie: qué escenario corre,
// con qué ritmo y qué metas, con qué sesiones, si una respuesta es del negocio
// que la pidió y cómo se lee el resultado.
//
// No importa nada de k6 ni de Node: lo usa carga.js dentro de k6, que tiene su
// propio motor, y lo prueban las pruebas de Node (pruebas/revisar.test.mjs).
// Por eso tampoco usa URL ni nada que k6 no traiga.
//
// La propuesta está en arquitectura/propuestas/pruebas-de-carga.md; cómo se
// corre, en LEEME.md de esta carpeta.

/**
 * Las variables con que se corre. Ninguna sesión se escribe en un archivo:
 * llegan por CODDVISOR_CARGA_SESIONES, que en GitHub es un secreto.
 */
export const VARIABLES = {
  escenario: 'CODDVISOR_CARGA_ESCENARIO',
  destino: 'CODDVISOR_CARGA_DESTINO',
  sesiones: 'CODDVISOR_CARGA_SESIONES',
  maquina: 'CODDVISOR_CARGA_MAQUINA',
};

/**
 * Las rutas del servicio que se piden y la cookie de la sesión. Son copia de
 * RUTAS y COOKIES (aplicaciones/servicio/rutas/): k6 no puede importar el
 * código del servicio. Una prueba exige que digan lo mismo.
 */
export const RUTAS = { negocios: '/api/negocios', negocio: '/api/negocio' };
export const COOKIE_DE_LA_SESION = '__Host-coddvisor-sesion';

/** Los pedidos que se miden, con el nombre que llevan en los resultados. */
export const PEDIDOS = { comparacion: 'comparacion', negocio: 'negocio', negocios: 'negocios' };

/**
 * Lo que hace cada escenario. Los números (ritmo, duración, máquinas) son
 * datos, en escenarios.json; lo que hace cada uno es código.
 * - comparacion: /api/negocios sin sesión. El servicio responde 401 antes de
 *   tocar la base: mide el viaje (la red, el Worker y la función).
 * - negocios: cada vuelta pide /api/negocio y /api/negocios con la sesión de
 *   una cuenta de prueba, a un ritmo fijo.
 * - techo: lo mismo, con el ritmo que sube por etapas.
 */
export const TIPOS_DE_ESCENARIO = {
  comparacion: { funcion: 'comparar', pedidos: [PEDIDOS.comparacion], conSesiones: false },
  negocios: { funcion: 'trabajar', pedidos: [PEDIDOS.negocio, PEDIDOS.negocios], conSesiones: true },
  techo: { funcion: 'trabajar', pedidos: [PEDIDOS.negocio, PEDIDOS.negocios], conSesiones: true },
};

/** Las métricas propias. Los tiempos no cuentan los pedidos frenados: el Worker los corta antes de la función. */
export const METRICAS = {
  tiempo: 'tiempo_de_respuesta',
  fallidos: 'fallidos',
  frenados: 'frenados',
  ajenas: 'respuestas_ajenas',
};

/** Lo que puede salir de un pedido. */
export const RESULTADOS = { bien: 'bien', frenado: 'frenado', fallido: 'fallido', ajena: 'ajena' };

/** Los archivos que deja cada corrida, en la carpeta donde corre k6. */
export const ARCHIVOS = { resumen: 'resumen.json', datos: 'datos-de-k6.json' };

/** Cómo se presenta la prueba en los registros del Worker y de Supabase. */
export const PRESENTACION = 'coddvisor-prueba-de-carga';

const FRENADO = 429;
const SIN_SESION = 401;
const BIEN = 200;
const MS_POR_S = 1000;
const LARGO_DE_UN_ID = 36;
const PARECE_UN_ID = /^[0-9a-f-]+$/i;
// Una cookie no lleva espacios, comas, puntos y comas ni comillas (RFC 6265).
const PARECE_UNA_COOKIE = /^[\x21\x23-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]+$/;
// El destino es un origen, sin camino: el panel en https, o el modo de prueba de esta computadora.
const DESTINO_PUBLICO = /^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
const DESTINO_LOCAL = /^http:\/\/(localhost|127\.0\.0\.1):[0-9]{2,5}$/;
const ESTADISTICAS = ['med', 'p(95)', 'p(99)', 'max', 'count'];
// Una condición que siempre se cumple: hace que k6 guarde la métrica de un solo pedido o etapa para el resumen.
const SIEMPRE = { tiempo: 'max>=0', tasa: 'rate>=0', cuenta: 'count>=0' };

const esNumeroPositivo = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const esEnteroPositivo = (v) => Number.isSafeInteger(v) && v > 0;

function leerJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

/** Revisa la forma de escenarios.json. Falla diciendo qué falta, para que no corra a medias. */
export function revisarEscenarios(escenarios) {
  const faltas = [];
  for (const nombre of Object.keys(TIPOS_DE_ESCENARIO)) {
    const e = escenarios[nombre];
    if (e === undefined) {
      faltas.push(`falta el escenario «${nombre}»`);
      continue;
    }
    if (!esEnteroPositivo(e.maquinas)) faltas.push(`${nombre}: «maquinas» va como un entero mayor que cero`);
    if (!e.usuarios || !esEnteroPositivo(e.usuarios.listos) || !esEnteroPositivo(e.usuarios.maximo) || e.usuarios.maximo < e.usuarios.listos) {
      faltas.push(`${nombre}: «usuarios» va con «listos» y «maximo», enteros, y el máximo no es menor`);
    }
    const etapas = e.etapas === undefined ? [{ vueltasPorSegundo: e.vueltasPorSegundo, duracionS: e.duracionS }] : e.etapas;
    if (!Array.isArray(etapas) || etapas.length === 0) faltas.push(`${nombre}: «etapas» va con al menos una`);
    else if (etapas.some((t) => !esNumeroPositivo(t.vueltasPorSegundo) || !esEnteroPositivo(t.duracionS))) {
      faltas.push(`${nombre}: cada ritmo va con «vueltasPorSegundo» mayor que cero y «duracionS» entera`);
    }
  }
  for (const nombre of Object.keys(escenarios)) {
    if (TIPOS_DE_ESCENARIO[nombre] === undefined) faltas.push(`«${nombre}» no es un escenario que el guion sepa correr`);
  }
  if (faltas.length > 0) throw new Error(`escenarios.json: ${faltas.join('; ')}.`);
  return escenarios;
}

/** Revisa la forma de metas.json. Una meta vacía (null) no corta nada: solo se mide. */
export function revisarMetas(metas) {
  const faltas = [];
  const tiempos = metas && metas.tiempos;
  for (const pedido of Object.values(PEDIDOS)) {
    const t = tiempos && tiempos[pedido];
    if (!t) {
      faltas.push(`faltan los tiempos de «${pedido}»`);
      continue;
    }
    for (const clave of ['p95Ms', 'p99Ms']) {
      if (t[clave] !== null && !esNumeroPositivo(t[clave])) faltas.push(`«${pedido}.${clave}» va como un número mayor que cero o null`);
    }
  }
  const maximo = metas && metas.fallidosMaximo;
  if (maximo !== null && !(typeof maximo === 'number' && maximo >= 0 && maximo < 1)) faltas.push('«fallidosMaximo» va de 0 a menos de 1, o null');
  if (faltas.length > 0) throw new Error(`metas.json: ${faltas.join('; ')}.`);
  return metas;
}

/** Las etapas de un escenario: una sola si va a ritmo fijo. */
export function etapasDe(escenario) {
  return escenario.etapas === undefined ? [{ vueltasPorSegundo: escenario.vueltasPorSegundo, duracionS: escenario.duracionS }] : escenario.etapas;
}

/** Cuántos pedidos por segundo manda una máquina en el momento de más ritmo. */
export function pedidosPorSegundoMasAlto(nombre, escenario) {
  const porVuelta = TIPOS_DE_ESCENARIO[nombre].pedidos.length;
  return Math.max(...etapasDe(escenario).map((t) => t.vueltasPorSegundo)) * porVuelta;
}

/** En qué etapa (desde 1) va la prueba, según los segundos que lleva. La última si ya pasó de todas. */
export function etapaEn(etapas, transcurridoS) {
  let hasta = 0;
  for (let i = 0; i < etapas.length; i++) {
    hasta += etapas[i].duracionS;
    if (transcurridoS < hasta) return i + 1;
  }
  return etapas.length;
}

/**
 * Las sesiones de las cuentas de prueba: [{ "sesion": "...", "negocio": "..." }].
 * «sesion» es el valor de la cookie de la sesión, y «negocio» el id del negocio
 * de prueba de esa cuenta. Cada cuenta, su propio negocio: así se puede saber
 * si una respuesta trae el de otra. Los mensajes dicen el lugar, nunca el valor.
 */
export function leerSesiones(texto) {
  if (typeof texto !== 'string' || texto.trim() === '') {
    throw new Error(`Faltan las sesiones de las cuentas de prueba en ${VARIABLES.sesiones}.`);
  }
  const lista = leerJson(texto);
  if (!Array.isArray(lista) || lista.length === 0) {
    throw new Error(`${VARIABLES.sesiones} va como una lista JSON, con al menos una sesión.`);
  }
  const faltas = [];
  lista.forEach((s, i) => {
    const lugar = `la sesión ${String(i + 1)}`;
    if (!s || typeof s.sesion !== 'string' || !PARECE_UNA_COOKIE.test(s.sesion)) faltas.push(`${lugar} no trae «sesion», el valor de la cookie`);
    if (!s || typeof s.negocio !== 'string' || s.negocio.length !== LARGO_DE_UN_ID || !PARECE_UN_ID.test(s.negocio)) faltas.push(`${lugar} no trae «negocio», el id de su negocio`);
  });
  if (faltas.length > 0) throw new Error(`${VARIABLES.sesiones}: ${faltas.join('; ')}.`);
  if (new Set(lista.map((s) => s.sesion)).size !== lista.length) throw new Error(`${VARIABLES.sesiones}: una sesión está repetida.`);
  if (new Set(lista.map((s) => s.negocio.toLowerCase())).size !== lista.length) {
    throw new Error(`${VARIABLES.sesiones}: cada cuenta va con su propio negocio; uno está repetido.`);
  }
  return lista.map((s) => ({ sesion: s.sesion, negocio: s.negocio.toLowerCase() }));
}

/** Lo que dicen las variables: el escenario, el destino, la máquina y, si hacen falta, las sesiones. */
export function leerEntorno(entorno, escenarios) {
  const nombre = entorno[VARIABLES.escenario];
  if (typeof nombre !== 'string' || TIPOS_DE_ESCENARIO[nombre] === undefined || escenarios[nombre] === undefined) {
    throw new Error(`${VARIABLES.escenario} va con uno de estos: ${Object.keys(TIPOS_DE_ESCENARIO).join(', ')}.`);
  }
  const destino = entorno[VARIABLES.destino];
  if (typeof destino !== 'string' || !(DESTINO_PUBLICO.test(destino) || DESTINO_LOCAL.test(destino))) {
    throw new Error(`${VARIABLES.destino} va con el origen del panel, sin barra al final (https://...), o con http://localhost:<puerto> para el modo de prueba.`);
  }
  const maquina = entorno[VARIABLES.maquina] === undefined ? 1 : Number(entorno[VARIABLES.maquina]);
  if (!esEnteroPositivo(maquina)) throw new Error(`${VARIABLES.maquina} va como un entero mayor que cero.`);
  const sesiones = TIPOS_DE_ESCENARIO[nombre].conSesiones ? leerSesiones(entorno[VARIABLES.sesiones]) : [];
  return { nombre, destino, maquina, sesiones };
}

function condicionesDeTiempo(meta) {
  const condiciones = [];
  if (meta.p95Ms !== null) condiciones.push(`p(95)<${String(meta.p95Ms)}`);
  if (meta.p99Ms !== null) condiciones.push(`p(99)<${String(meta.p99Ms)}`);
  return condiciones.length > 0 ? condiciones : [SIEMPRE.tiempo];
}

/** Las opciones de k6 para un escenario: su ritmo, sus metas y lo que guarda para el resumen. */
export function opcionesDe(nombre, escenarios, metas) {
  revisarEscenarios(escenarios);
  revisarMetas(metas);
  const tipo = TIPOS_DE_ESCENARIO[nombre];
  const e = escenarios[nombre];
  const usuarios = { preAllocatedVUs: e.usuarios.listos, maxVUs: e.usuarios.maximo };
  const ejecucion = e.etapas === undefined
    ? { executor: 'constant-arrival-rate', rate: e.vueltasPorSegundo, timeUnit: '1s', duration: `${String(e.duracionS)}s`, ...usuarios }
    : {
        executor: 'ramping-arrival-rate',
        startRate: 0,
        timeUnit: '1s',
        stages: e.etapas.map((t) => ({ target: t.vueltasPorSegundo, duration: `${String(t.duracionS)}s` })),
        ...usuarios,
      };

  const thresholds = {};
  for (const pedido of tipo.pedidos) {
    thresholds[`${METRICAS.tiempo}{nombre:${pedido}}`] = condicionesDeTiempo(metas.tiempos[pedido]);
  }
  thresholds[METRICAS.fallidos] = metas.fallidosMaximo === null ? [SIEMPRE.tasa] : [`rate<=${String(metas.fallidosMaximo)}`];
  // Que una respuesta traiga otro negocio no es una meta que se elige: no pasa nunca.
  if (tipo.conSesiones) thresholds[METRICAS.ajenas] = ['rate==0'];
  // Con etapas, cada una guarda lo suyo: así el resumen dice dónde empezaron los fallos.
  if (e.etapas !== undefined) {
    e.etapas.forEach((_, i) => {
      const etapa = `{etapa:${String(i + 1)}}`;
      thresholds[`${METRICAS.tiempo}${etapa}`] = [SIEMPRE.tiempo];
      thresholds[`${METRICAS.fallidos}${etapa}`] = [SIEMPRE.tasa];
      thresholds[`${METRICAS.frenados}${etapa}`] = [SIEMPRE.cuenta];
    });
  }

  return {
    scenarios: { [nombre]: { ...ejecucion, exec: tipo.funcion } },
    thresholds,
    summaryTrendStats: ESTADISTICAS,
    userAgent: PRESENTACION,
  };
}

/** La sesión que usa una vuelta: se reparten por turno, así todas las cuentas trabajan parejo. */
export function sesionDeLaVuelta(sesiones, vuelta) {
  return sesiones[vuelta % sesiones.length];
}

/** Los negocios de las demás cuentas: ninguno puede aparecer en una respuesta de esta. */
export function negociosAjenos(sesiones, propia) {
  return new Set(sesiones.filter((s) => s.negocio !== propia.negocio).map((s) => s.negocio));
}

/** /api/negocios sin sesión: lo esperado es 401 «sin_sesion». */
export function revisarComparacion(respuesta) {
  if (respuesta.estado === FRENADO) return RESULTADOS.frenado;
  const cuerpo = leerJson(respuesta.cuerpo);
  return respuesta.estado === SIN_SESION && cuerpo !== null && cuerpo.error === 'sin_sesion' ? RESULTADOS.bien : RESULTADOS.fallido;
}

/** /api/negocio?id=...: lo esperado es 200 con ese mismo negocio. Otro negocio es una respuesta ajena. */
export function revisarNegocio(respuesta, propio) {
  if (respuesta.estado === FRENADO) return RESULTADOS.frenado;
  if (respuesta.estado !== BIEN) return RESULTADOS.fallido;
  const cuerpo = leerJson(respuesta.cuerpo);
  const id = cuerpo !== null && cuerpo.negocio ? cuerpo.negocio.id : undefined;
  if (typeof id !== 'string') return RESULTADOS.fallido;
  return id.toLowerCase() === propio ? RESULTADOS.bien : RESULTADOS.ajena;
}

/** /api/negocios: lo esperado es 200 con el negocio propio y ninguno de las demás cuentas. */
export function revisarNegocios(respuesta, propio, ajenos) {
  if (respuesta.estado === FRENADO) return RESULTADOS.frenado;
  if (respuesta.estado !== BIEN) return RESULTADOS.fallido;
  const cuerpo = leerJson(respuesta.cuerpo);
  if (cuerpo === null || !Array.isArray(cuerpo.negocios)) return RESULTADOS.fallido;
  const ids = cuerpo.negocios.map((n) => (n && typeof n.id === 'string' ? n.id.toLowerCase() : ''));
  if (ids.some((id) => ajenos.has(id))) return RESULTADOS.ajena;
  return ids.includes(propio) ? RESULTADOS.bien : RESULTADOS.fallido;
}

const redondo = (ms) => (typeof ms === 'number' ? Math.round(ms) : null);

function tiemposDe(metrica) {
  if (!metrica) return null;
  const v = metrica.values;
  return { medianaMs: redondo(v.med), p95Ms: redondo(v['p(95)']), p99Ms: redondo(v['p(99)']), maximoMs: redondo(v.max), pedidos: v.count === undefined ? null : v.count };
}

function contarDe(data, sufijo = '') {
  const fallidos = data.metrics[`${METRICAS.fallidos}${sufijo}`];
  const frenados = data.metrics[`${METRICAS.frenados}${sufijo}`];
  return {
    bien: fallidos ? fallidos.values.fails : 0,
    fallidos: fallidos ? fallidos.values.passes : 0,
    frenados: frenados ? frenados.values.count : 0,
  };
}

/**
 * Lo que queda de una corrida, en resumen.json: por pedido, sus tiempos; cuántos
 * salieron bien, frenados (429: el freno funciona, no es una falla) y fallidos;
 * cuántas respuestas trajeron otro negocio; por etapa, si las hubo; y qué meta
 * no se cumplió.
 */
export function resumenDe(data, { nombre, destino, maquina, escenarios }) {
  const tipo = TIPOS_DE_ESCENARIO[nombre];
  const tiempos = {};
  for (const pedido of tipo.pedidos) tiempos[pedido] = tiemposDe(data.metrics[`${METRICAS.tiempo}{nombre:${pedido}}`]);
  const ajenas = data.metrics[METRICAS.ajenas];
  const etapas = escenarios[nombre].etapas === undefined
    ? []
    : escenarios[nombre].etapas.map((t, i) => {
        const sufijo = `{etapa:${String(i + 1)}}`;
        return { etapa: i + 1, vueltasPorSegundo: t.vueltasPorSegundo, ...contarDe(data, sufijo), tiempos: tiemposDe(data.metrics[`${METRICAS.tiempo}${sufijo}`]) };
      });
  const noSeCumplio = [];
  for (const [metrica, m] of Object.entries(data.metrics)) {
    for (const [condicion, r] of Object.entries(m.thresholds || {})) {
      if (!r.ok) noSeCumplio.push({ metrica, condicion });
    }
  }
  return {
    escenario: nombre,
    destino,
    maquina,
    duracionS: Math.round(data.state.testRunDurationMs / MS_POR_S),
    ...contarDe(data),
    ajenas: ajenas ? ajenas.values.passes : 0,
    tiempos,
    etapas,
    noSeCumplio,
  };
}

const ms = (v) => (v === null ? '-' : `${String(v)} ms`);
const lineaDeTiempos = (t) => (t === null ? 'sin pedidos medidos' : `mediana ${ms(t.medianaMs)}, p95 ${ms(t.p95Ms)}, p99 ${ms(t.p99Ms)}, el más lento ${ms(t.maximoMs)}`);

/** El resumen en palabras, para el registro de la corrida. */
export function textoDelResumen(r) {
  const lineas = [
    '',
    `Prueba de carga «${r.escenario}», máquina ${String(r.maquina)}, contra ${r.destino}, ${String(r.duracionS)} s.`,
    `Pedidos bien: ${String(r.bien)}. Frenados por el Worker (429): ${String(r.frenados)}. Fallidos: ${String(r.fallidos)}.`,
  ];
  if (TIPOS_DE_ESCENARIO[r.escenario].conSesiones) lineas.push(`Respuestas con el negocio de otra cuenta: ${String(r.ajenas)}.`);
  lineas.push('', 'Tiempos (sin los frenados):');
  for (const [pedido, t] of Object.entries(r.tiempos)) lineas.push(`  ${pedido}: ${lineaDeTiempos(t)}`);
  if (r.etapas.length > 0) {
    lineas.push('', 'Por etapa (vueltas por segundo en esta máquina):');
    for (const e of r.etapas) {
      lineas.push(`  ${String(e.etapa)}. hasta ${String(e.vueltasPorSegundo)}: bien ${String(e.bien)}, frenados ${String(e.frenados)}, fallidos ${String(e.fallidos)}; ${lineaDeTiempos(e.tiempos)}`);
    }
  }
  lineas.push('');
  if (r.noSeCumplio.length === 0) lineas.push('Todo lo que se exige se cumplió.');
  else {
    lineas.push('No se cumplió:');
    for (const n of r.noSeCumplio) lineas.push(`  ${n.metrica}: ${n.condicion}`);
  }
  lineas.push('');
  return lineas.join('\n');
}
