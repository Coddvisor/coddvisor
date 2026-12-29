// El despliegue de la función «servicio»: la revisión de las variables, el
// archivo que recibe la CLI, la lista de secretos, la comprobación del final y
// las reglas de los dos flujos de GitHub. Nada de esto llama a Supabase: la CLI y
// la red se reemplazan por funciones de prueba.

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { leerConfiguracion, VARIABLES, VARIABLES_DE_LA_COMUNIDAD } from '../../../aplicaciones/servicio/configuracion.ts';
import {
  API_RETIRADA, ENCABEZADOS as ENCABEZADOS_DEL_WORKER, ERRORES as ERRORES_DEL_WORKER, PREFIJO_DE_LAS_COOKIES, REGION_DE_SUPABASE, VARIABLES as DEL_WORKER,
} from '../../../aplicaciones/repartidor/publico.ts';
import { CAMINOS as CAMINOS_DE_LA_COMUNIDAD } from '../../../aplicaciones/servicio/comunidad/paginas.ts';
import { configuracionDeWrangler, SISTEMA } from '../../repartidor/despliegue.ts';
import {
  COMPROBACION, COMPROBACION_POR_EL_REPARTIDOR, DEL_ENTORNO, FUNCION, NUNCA_LOS_CARGA_EL_FLUJO, SECRETOS_QUE_CARGA_EL_FLUJO, SECRETOS_QUE_DEBEN_ESTAR, SUPABASE,
  VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO, VARIABLES_QUE_CARGA_EL_FLUJO,
} from '../configuracion.mjs';
import {
  archivoDeVariables, comprobar, comprobarPorElRepartidor, guardarVariables, revisarElProyecto, revisarLaComprobacion, revisarVariables, secretosQueFaltan,
} from '../desplegar.mjs';

const PROYECTO = 'abcdefghij0123456789';
const REGION = 'sa-east-1';
const AUTH = `https://${PROYECTO}.supabase.co/auth/v1`;
const bueno = {
  [DEL_ENTORNO.proyecto]: PROYECTO,
  [DEL_ENTORNO.region]: REGION,
  [VARIABLES.origenDelPanel]: 'https://app.ejemplo.test',
  [VARIABLES.emisorDelPase]: AUTH,
  [VARIABLES.audienciaDelPase]: 'authenticated',
  [VARIABLES.llavesDelPase]: `${AUTH}/.well-known/jwks.json`,
  [VARIABLES.direccionDeLasCuentas]: AUTH,
  [VARIABLES.clavePublicaDeLasCuentas]: 'sb_publishable_clave-de-prueba-0123456789',
  // Con la forma de las llaves de Turnstile, sin ser las de prueba (que el servicio no acepta).
  [VARIABLES.llaveDelSitioDelCaptcha]: '0x4AAAAAAAsitio-de-ejemplo',
  [VARIABLES.secretoDelCaptcha]: '0x4AAAAAAAsecreto-de-ejemplo-0123456789',
};
/** Todo lo que el flujo guarda en los secretos de la función: las variables y los secretos sin ceremonia. */
const CARGADOS = [...VARIABLES_QUE_CARGA_EL_FLUJO, ...SECRETOS_QUE_CARGA_EL_FLUJO];
/** Las de la comunidad, como las pide la sección 20 de su propuesta. */
const COMUNIDAD = {
  [VARIABLES_DE_LA_COMUNIDAD.pais]: 'PE',
  [VARIABLES_DE_LA_COMUNIDAD.origen]: 'https://comunidad.ejemplo.test',
  [VARIABLES_DE_LA_COMUNIDAD.sitio]: 'https://www.ejemplo.test',
  // La copia de las guías: la base del sitio y su clave pública.
  [VARIABLES_DE_LA_COMUNIDAD.baseDelSitio]: 'https://sitio.supabase.ejemplo.test',
  [VARIABLES_DE_LA_COMUNIDAD.clavePublicaDelSitio]: 'sb_publishable_de_ejemplo_0123456789',
};

const leer = (relativo) => readFileSync(new URL(relativo, import.meta.url), 'utf8');
const flujo = (nombre) => leer(`../../../../.github/workflows/${nombre}`);
const disparadores = (texto) => texto.slice(texto.indexOf('\non:'), texto.indexOf('\npermissions:'));

describe('las variables del despliegue', () => {
  test('con el entorno completo, junta lo que se guarda y nada más', () => {
    const r = revisarVariables(bueno);
    assert.deepEqual(r.faltas, []);
    assert.equal(r.proyecto, PROYECTO);
    assert.equal(r.region, REGION);
    assert.deepEqual(Object.keys(r.valores).sort(), [...CARGADOS].sort());
  });

  test('dice cada variable que falta', () => {
    const r = revisarVariables({});
    for (const nombre of [DEL_ENTORNO.proyecto, DEL_ENTORNO.region, ...CARGADOS]) {
      assert.ok(r.faltas.some((f) => f.includes(nombre)), nombre);
    }
  });

  test('lo que el flujo carga y lo que miran las ceremonias es todo lo que la función exige al arrancar', () => {
    const r = revisarVariables(bueno);
    const ceremonias = Object.fromEntries(SECRETOS_QUE_DEBEN_ESTAR.map((nombre) => [nombre, 'x']));
    const leida = leerConfiguracion({ ...r.valores, ...ceremonias });
    // Sin las ceremonias, solo faltan ellas; con ellas, ninguna dice que falta algo.
    const sin = leerConfiguracion(r.valores);
    assert.ok(!sin.ok);
    for (const falta of sin.error.filter((f) => f.startsWith('Falta '))) {
      assert.ok(SECRETOS_QUE_DEBEN_ESTAR.some((nombre) => falta === `Falta ${nombre}.`), falta);
    }
    if (!leida.ok) assert.deepEqual(leida.error.filter((f) => f.startsWith('Falta ')), []);
  });

  test('no guarda nunca un secreto ni lo que tiene su propio camino', () => {
    for (const nombre of NUNCA_LOS_CARGA_EL_FLUJO) assert.ok(![...CARGADOS, ...VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO].includes(nombre), nombre);
    // Y el servicio no lee ninguna variable que no tenga dueño: o la carga el flujo, o es un secreto con su ceremonia.
    const conDueno = new Set([...CARGADOS, ...VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO, ...NUNCA_LOS_CARGA_EL_FLUJO]);
    for (const nombre of [...Object.values(VARIABLES), ...Object.values(VARIABLES_DE_LA_COMUNIDAD)]) assert.ok(conDueno.has(nombre), nombre);
    // Los secretos que la función necesita para arrancar se miran antes de desplegar.
    for (const nombre of [VARIABLES.direccionDeLaBase, VARIABLES.secretoDeLaLlaveDelPortero, VARIABLES.secretoDelWorker]) {
      assert.ok(SECRETOS_QUE_DEBEN_ESTAR.includes(nombre), nombre);
    }
  });

  test('rechaza Auth de otro proyecto, un proyecto o una región mal escritos, y lo que el servicio no aceptaría', () => {
    for (const cambio of [
      { [DEL_ENTORNO.proyecto]: 'Proyecto-Raro' },
      { [DEL_ENTORNO.region]: 'Sao Paulo' },
      { [VARIABLES.emisorDelPase]: 'https://otroproyecto0123456789.supabase.co/auth/v1' },
      { [VARIABLES.direccionDeLasCuentas]: `${AUTH}/` },
      { [VARIABLES.llavesDelPase]: `${AUTH}/jwks.json` },
      { [VARIABLES.origenDelPanel]: 'http://app.ejemplo.test' },
      { [VARIABLES.origenDelPanel]: 'https://app.ejemplo.test/panel' },
      { [VARIABLES.clavePublicaDeLasCuentas]: 'sb_secret_esto-no-va-nunca-aqui-0123' },
      { [VARIABLES.audienciaDelPase]: 'con "comillas"' },
      // Las llaves de Turnstile: la de prueba, que deja pasar a todos, y las dos cruzadas.
      { [VARIABLES.llaveDelSitioDelCaptcha]: '1x00000000000000000000AA' },
      { [VARIABLES.llaveDelSitioDelCaptcha]: '0x4AAAAAAAsecreto-de-ejemplo-0123456789', [VARIABLES.secretoDelCaptcha]: '0x4AAAAAAAsitio-de-ejemplo' },
    ]) {
      assert.notDeepEqual(revisarVariables({ ...bueno, ...cambio }).faltas, [], JSON.stringify(cambio));
    }
  });

  test('las de la comunidad son opcionales: sin ellas no falta nada; con ellas se guardan, revisadas como las revisa el servicio', () => {
    const sin = revisarVariables(bueno);
    assert.deepEqual(sin.faltas, []);
    for (const nombre of VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO) assert.equal(sin.valores[nombre], undefined, nombre);
    const con = revisarVariables({ ...bueno, ...COMUNIDAD });
    assert.deepEqual(con.faltas, []);
    assert.deepEqual(Object.keys(con.valores).sort(), [...CARGADOS, ...VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO].sort());
    for (const [nombre, valor] of Object.entries(COMUNIDAD)) assert.equal(con.valores[nombre], valor, nombre);
    // Con el país, el servicio pide también los dos orígenes, bien escritos; el país, en dos mayúsculas.
    for (const cambio of [
      { [VARIABLES_DE_LA_COMUNIDAD.origen]: undefined },
      { [VARIABLES_DE_LA_COMUNIDAD.sitio]: '' },
      { [VARIABLES_DE_LA_COMUNIDAD.origen]: 'https://comunidad.ejemplo.test/' },
      { [VARIABLES_DE_LA_COMUNIDAD.sitio]: 'http://www.ejemplo.test' },
      { [VARIABLES_DE_LA_COMUNIDAD.pais]: 'pe' },
      { [VARIABLES_DE_LA_COMUNIDAD.origen]: 'https://comunidad.ejemplo.test/ "x"' },
      // La base del sitio sin su clave, o con la de servicio.
      { [VARIABLES_DE_LA_COMUNIDAD.clavePublicaDelSitio]: '' },
      { [VARIABLES_DE_LA_COMUNIDAD.clavePublicaDelSitio]: 'sb_secret_de_ejemplo_0123456789' },
    ]) {
      const r = revisarVariables({ ...bueno, ...COMUNIDAD, ...cambio });
      assert.notDeepEqual(r.faltas, [], JSON.stringify(cambio));
    }
    // Sin el país, el servicio no atiende la comunidad: los orígenes solos no hacen fallar el despliegue.
    const sinPais = revisarVariables({ ...bueno, ...COMUNIDAD, [VARIABLES_DE_LA_COMUNIDAD.pais]: '' });
    assert.deepEqual(sinPais.faltas, []);
  });

  test('ningún mensaje repite un valor', () => {
    const raro = 'sb_secret_valor-que-no-debe-salir-0123456789';
    const r = revisarVariables({ ...bueno, [VARIABLES.clavePublicaDeLasCuentas]: raro });
    assert.ok(r.faltas.length > 0);
    assert.ok(!r.faltas.join(' ').includes(raro));
    const secreto = revisarVariables({ ...bueno, [VARIABLES.secretoDelCaptcha]: 'secreto con espacios' });
    assert.ok(secreto.faltas.length > 0);
    assert.ok(!secreto.faltas.join(' ').includes('secreto con espacios'));
  });
});

describe('lo que lee cada orden', () => {
  test('mirar los secretos y comprobar no piden la llave secreta de Turnstile', () => {
    const sinLaLlave = Object.fromEntries(Object.entries(bueno).filter(([nombre]) => !SECRETOS_QUE_CARGA_EL_FLUJO.includes(nombre)));
    assert.deepEqual(revisarElProyecto({ [DEL_ENTORNO.proyecto]: PROYECTO, [DEL_ENTORNO.region]: REGION }).faltas, []);
    assert.deepEqual(revisarLaComprobacion({ [DEL_ENTORNO.proyecto]: PROYECTO, [DEL_ENTORNO.region]: REGION, [VARIABLES.origenDelPanel]: 'https://app.ejemplo.test' }).faltas, []);
    // El origen de la comunidad es opcional; si está, se lee como lo lee el servicio.
    const conComunidad = revisarLaComprobacion({ [DEL_ENTORNO.proyecto]: PROYECTO, [DEL_ENTORNO.region]: REGION, [VARIABLES.origenDelPanel]: 'https://app.ejemplo.test', [VARIABLES_DE_LA_COMUNIDAD.origen]: 'https://comunidad.ejemplo.test' });
    assert.deepEqual(conComunidad.faltas, []);
    assert.equal(conComunidad.comunidad, 'https://comunidad.ejemplo.test');
    assert.equal(revisarLaComprobacion({ [DEL_ENTORNO.proyecto]: PROYECTO, [DEL_ENTORNO.region]: REGION, [VARIABLES.origenDelPanel]: 'https://app.ejemplo.test' }).comunidad, null);
    assert.ok(revisarLaComprobacion({ [VARIABLES_DE_LA_COMUNIDAD.origen]: 'http://comunidad.ejemplo.test/x' }).faltas.some((f) => f.includes(VARIABLES_DE_LA_COMUNIDAD.origen)));
    // Revisar y guardar sí la piden.
    assert.ok(revisarVariables(sinLaLlave).faltas.some((f) => SECRETOS_QUE_CARGA_EL_FLUJO.some((nombre) => f.includes(nombre))));
  });

  test('comprobar pide el origen del panel, con https y sin camino', () => {
    const base = { [DEL_ENTORNO.proyecto]: PROYECTO, [DEL_ENTORNO.region]: REGION };
    for (const malo of [undefined, 'http://app.ejemplo.test', 'https://app.ejemplo.test/', 'https://app.ejemplo.test/panel', 'no es una dirección']) {
      const r = revisarLaComprobacion(malo === undefined ? base : { ...base, [VARIABLES.origenDelPanel]: malo });
      assert.ok(r.faltas.some((f) => f.includes(VARIABLES.origenDelPanel)), String(malo));
    }
    assert.ok(revisarLaComprobacion({}).faltas.some((f) => f.includes(DEL_ENTORNO.proyecto)));
  });
});

describe('lo que recibe la CLI de Supabase', () => {
  test('el archivo de variables tiene una línea por variable', () => {
    assert.equal(archivoDeVariables({ A: 'uno', B: 'https://x.test/y' }), 'A="uno"\nB="https://x.test/y"\n');
  });

  test('guardar pasa los valores por un archivo, nunca por la línea de órdenes, y confirma sin preguntar', async () => {
    const { valores } = revisarVariables(bueno);
    let visto = null;
    let contenido = null;
    const nombres = await guardarVariables({
      proyecto: PROYECTO,
      valores,
      correr: (argumentos) => {
        visto = argumentos;
        contenido = readFileSync(argumentos[argumentos.indexOf('--env-file') + 1], 'utf8');
        return '';
      },
    });
    assert.deepEqual(nombres.sort(), [...CARGADOS].sort());
    assert.deepEqual(visto.slice(0, 4), ['secrets', 'set', '--project-ref', PROYECTO]);
    assert.ok(visto.includes('--yes'));
    for (const valor of Object.values(valores)) {
      assert.ok(!visto.some((a) => a.includes(valor)), 'un valor en la línea de órdenes');
      assert.ok(contenido.includes(`"${valor}"`));
    }
    // El archivo se borra al terminar.
    assert.equal(existsSync(visto[visto.indexOf('--env-file') + 1]), false);
  });

  test('los secretos que faltan se leen por su nombre', () => {
    const correr = (argumentos) => {
      assert.deepEqual(argumentos, ['secrets', 'list', '--project-ref', PROYECTO, '--output', 'json']);
      return JSON.stringify([{ name: VARIABLES.direccionDeLaBase, value: 'huella' }, { name: 'SUPABASE_URL', value: 'huella' }]);
    };
    assert.deepEqual(secretosQueFaltan({ proyecto: PROYECTO, correr }), SECRETOS_QUE_DEBEN_ESTAR.filter((n) => n !== VARIABLES.direccionDeLaBase));
    const todos = () => JSON.stringify(SECRETOS_QUE_DEBEN_ESTAR.map((name) => ({ name, value: 'huella' })));
    assert.deepEqual(secretosQueFaltan({ proyecto: PROYECTO, correr: todos }), []);
    assert.throws(() => secretosQueFaltan({ proyecto: PROYECTO, correr: () => 'no es json' }), /JSON/);
  });
});

describe('la comprobación después de desplegar', () => {
  const respuesta = (estado, cuerpo, region) => new Response(JSON.stringify(cuerpo), { status: estado, headers: region === null ? {} : { [SUPABASE.regionEnQueCorrio]: region } });
  const sinPrisa = async () => {};
  const callado = () => {};

  test('llama a la función directo, sin el secreto del Worker y pidiendo la región', async () => {
    let direccion = null;
    let encabezados = null;
    const r = await comprobar({
      proyecto: PROYECTO, region: REGION, dormir: sinPrisa, informar: callado,
      pedir: async (d, init) => { direccion = d; encabezados = init.headers; return respuesta(403, { error: 'sin_repartidor' }, REGION); },
    });
    assert.deepEqual(r, { estado: 403, region: REGION });
    assert.equal(direccion, `https://${PROYECTO}.supabase.co/functions/v1/${FUNCION}${COMPROBACION.ruta}`);
    assert.deepEqual(encabezados, { [SUPABASE.pedirRegion]: REGION });
  });

  test('falla si corrió en otra región o sin decirla', async () => {
    for (const region of ['us-east-1', null]) {
      await assert.rejects(
        comprobar({ proyecto: PROYECTO, region: REGION, dormir: sinPrisa, informar: callado, pedir: async () => respuesta(403, { error: 'sin_repartidor' }, region) }),
        /no en «sa-east-1»/);
    }
  });

  test('falla en seguida si atendió sin el secreto del Worker', async () => {
    let veces = 0;
    await assert.rejects(
      comprobar({ proyecto: PROYECTO, region: REGION, dormir: sinPrisa, informar: callado, pedir: async () => { veces += 1; return respuesta(303, {}, REGION); } }),
      /sin el secreto del Worker/);
    assert.equal(veces, 1);
  });

  test('espera a la versión nueva si al principio no arranca, y se rinde después de los intentos', async () => {
    let veces = 0;
    const r = await comprobar({
      proyecto: PROYECTO, region: REGION, dormir: sinPrisa, informar: callado,
      pedir: async () => { veces += 1; return veces < 3 ? respuesta(503, {}, REGION) : respuesta(403, { error: 'sin_repartidor' }, REGION); },
    });
    assert.equal(r.estado, 403);
    assert.equal(veces, 3);
    veces = 0;
    await assert.rejects(
      comprobar({ proyecto: PROYECTO, region: REGION, dormir: sinPrisa, informar: callado, pedir: async () => { veces += 1; throw new Error('sin red'); } }),
      /Logs/);
    assert.equal(veces, COMPROBACION.intentos);
  });
});

// Hasta el 11-dic-2026 esta comprobación entraba con contraseña por /api del
// panel y probaba también Supabase Auth. Desde que se retiró la entrada vieja
// (arquitectura/propuestas/retirar-la-entrada-vieja.md), la base se prueba por
// una página de la comunidad, y Supabase Auth ya no se prueba por el Worker.
// Desde el 22-dic-2026 el Worker quita de la comunidad lo que agrega Supabase,
// también su región (x-sb-edge-region): esta comprobación se la pregunta, y el
// Worker la dice con su propio encabezado. El Worker de antes la dejaba pasar.
describe('la comprobación por el Worker: la base, por la comunidad, y /api del panel retirada', () => {
  const ORIGEN = 'https://app.ejemplo.test';
  const COMUNIDAD_ = 'https://comunidad.ejemplo.test';
  const C = COMPROBACION_POR_EL_REPARTIDOR;
  /** Donde viene la región: el Worker de hoy la dice con la suya a quien pregunta; el de antes dejaba pasar la de Supabase. */
  const REGION_DEL_WORKER = ENCABEZADOS_DEL_WORKER.regionEnQueCorrio;
  const DE_ANTES = SUPABASE.regionEnQueCorrio;
  const conRegion = (region, donde) => (region === null ? {} : { [donde]: region });
  const json = (estado, cuerpo, region = null, donde = REGION_DEL_WORKER) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', ...conRegion(region, donde) } });
  const html = (estado, region = REGION, donde = REGION_DEL_WORKER) => new Response('<!doctype html>', { status: estado, headers: { 'content-type': 'text/html; charset=utf-8', ...conRegion(region, donde) } });
  const retirada = () => json(C.panel.estado, { error: C.panel.error });
  const sinPrisa = async () => {};
  const callado = () => {};
  const con = (pedir, comunidad = COMUNIDAD_) => comprobarPorElRepartidor({ origen: ORIGEN, comunidad, region: REGION, dormir: sinPrisa, informar: callado, pedir });
  /** Responde la comunidad y el panel por separado, y anota lo que se pidió. */
  const worker = ({ comunidad = () => html(200), panel = retirada } = {}) => {
    const pedidos = [];
    const pedir = async (direccion, init) => {
      pedidos.push({ direccion, init });
      return direccion.startsWith(COMUNIDAD_) ? comunidad() : panel();
    };
    return { pedidos, pedir };
  };

  test('pide la página de la comunidad que lee la base, con una cookie de Coddvisor para no recibirla de lo guardado y preguntando la región, y /api del panel, sin secretos', async () => {
    const w = worker();
    const r = await con(w.pedir);
    assert.deepEqual(r, { region: REGION, cortada: true, avisos: [] });
    assert.deepEqual(w.pedidos.map((p) => `${p.init.method} ${p.direccion}`), [`GET ${COMUNIDAD_}${C.comunidad.ruta}`, `GET ${ORIGEN}${C.panel.ruta}`]);
    const [comunidad, panel] = w.pedidos;
    assert.ok(comunidad.init.headers.cookie.startsWith(PREFIJO_DE_LAS_COOKIES), 'el Worker no sirve de lo guardado a quien trae una cookie de Coddvisor');
    for (const p of w.pedidos) assert.equal(p.init.redirect, 'manual');
    // No llevan el secreto del Worker, una IP ni la región que se pide: eso lo pone el Worker. La comunidad, solo la pregunta.
    assert.deepEqual(Object.keys(comunidad.init.headers).filter((n) => n.startsWith('x-')), [ENCABEZADOS_DEL_WORKER.preguntarRegion]);
    assert.deepEqual(Object.keys(panel.init.headers).filter((n) => n.startsWith('x-')), []);
    assert.equal(panel.init.headers.accept, 'application/json');
    // La ruta lee la base: la de los espacios de la comunidad, abierta o cerrada.
    assert.equal(C.comunidad.ruta, CAMINOS_DE_LA_COMUNIDAD.espacios);
    assert.deepEqual(C.comunidad.estados, [200, 404]);
  });

  test('la comunidad cerrada también lee la base: 404 como página pasa', async () => {
    const r = await con(worker({ comunidad: () => html(404) }).pedir);
    assert.equal(r.region, REGION);
  });

  test('un 500 de la comunidad es la base que no responde: falla en seguida y dice qué revisar', async () => {
    let veces = 0;
    await assert.rejects(con(worker({ comunidad: () => { veces += 1; return html(500); } }).pedir), /no llega a la base.*Migraciones a la base real.*Contraseña de la entrada.*verify-full/s);
    assert.equal(veces, 1);
  });

  test('un 403 de la puerta es el Worker con otro secreto', async () => {
    await assert.rejects(con(worker({ comunidad: () => json(403, { error: 'sin_repartidor' }, REGION) }).pedir), /«nuevo»/);
  });

  test('si la función responde en JSON (no atiende la comunidad), la base no queda comprobada: un aviso, no un rojo', async () => {
    const r = await con(worker({ comunidad: () => json(404, { error: 'no_existe' }, REGION) }).pedir);
    assert.equal(r.region, null);
    assert.equal(r.avisos.length, 1);
    assert.match(r.avisos[0], /no atiende la comunidad.*no comprobó que la función llegue a la base.*CODDVISOR_COMUNIDAD_ORIGEN/s);
  });

  // El repartidor espera a este flujo para publicar: si esto fuera rojo, no podría publicar el arreglo.
  test('si la comunidad no responde o responde sin llegar a la función (sin conectar, o el Worker solo), la base no queda comprobada: un aviso, no un rojo', async () => {
    for (const [nombre, comunidad] of [
      ['no responde', () => { throw new Error('getaddrinfo ENOTFOUND'); }],
      ['el Worker no conoce su dirección', () => json(404, { error: 'no_existe' })],
      ['el aviso del Worker cuando la función no arranca', () => html(503, null)],
      ['el aviso del Worker cuando Supabase responde su falla', () => html(546, null)],
      ['el desafío de Cloudflare', () => new Response('<html>desafío</html>', { status: 403, headers: { 'content-type': 'text/html' } })],
      ['una página que no dice la región', () => html(200, null)],
    ]) {
      const r = await con(worker({ comunidad }).pedir);
      assert.equal(r.region, null, nombre);
      assert.equal(r.cortada, true, nombre);
      assert.equal(r.avisos.length, 1, nombre);
      assert.match(r.avisos[0], /no comprobó que la función llegue a la base/, nombre);
    }
  });

  test('falla si el Worker pidió otra región', async () => {
    await assert.rejects(con(worker({ comunidad: () => html(200, 'us-east-1') }).pedir), /el Worker pide otra región/);
  });

  test('con el Worker de antes, que dejaba pasar la región de Supabase, comprueba igual: la base y la región', async () => {
    assert.deepEqual(await con(worker({ comunidad: () => html(200, REGION, DE_ANTES) }).pedir), { region: REGION, cortada: true, avisos: [] });
    await assert.rejects(con(worker({ comunidad: () => html(200, 'us-east-1', DE_ANTES) }).pedir), /el Worker pide otra región/);
    await assert.rejects(con(worker({ comunidad: () => html(500, REGION, DE_ANTES) }).pedir), /no llega a la base/);
  });

  test('vuelve a intentar si no respondió o respondió 503, y se rinde después de los intentos, con un aviso', async () => {
    let veces = 0;
    const r = await con(worker({ comunidad: () => { veces += 1; if (veces === 1) throw new Error('sin red'); return veces === 2 ? html(503, null) : html(200); } }).pedir);
    assert.equal(r.region, REGION);
    assert.equal(veces, 3);
    veces = 0;
    const rendida = await con(worker({ comunidad: () => { veces += 1; return html(503, null); } }).pedir);
    assert.equal(veces, C.intentos);
    assert.match(rendida.avisos[0] ?? '', /después de 3 intentos.*dominio/s);
  });

  test('con el Worker de antes del corte, /api del panel llega a la función: lo dice como aviso, sin rojo, porque el repartidor publica después', async () => {
    const r = await con(worker({ panel: () => json(401, { error: 'sin_sesion' }, REGION, DE_ANTES) }).pedir);
    assert.equal(r.cortada, false);
    assert.equal(r.avisos.length, 1);
    assert.match(r.avisos[0], /todavía lleva .*\/api a la función.*Desplegar el repartidor/s);
  });

  test('/api del panel que no responde, ni retirada ni desde la función, es un aviso que dice qué revisar: lo exige «Desplegar el repartidor»', async () => {
    for (const panel of [
      () => json(404, { error: 'no_existe' }),
      () => new Response('<html>desafío</html>', { status: 403, headers: { 'content-type': 'text/html' } }),
      () => { throw new Error('getaddrinfo ENOTFOUND'); },
    ]) {
      const r = await con(worker({ panel }).pedir);
      assert.equal(r.cortada, false);
      assert.equal(r.region, REGION, 'la base sí quedó comprobada por la comunidad');
      assert.equal(r.avisos.length, 1);
      assert.match(r.avisos[0], /pasos 6, 7 y 8\.5.*pruebe que es una persona.*Desplegar el repartidor/s);
    }
  });

  test('sin la comunidad, no hay página que lea la base por el Worker: no la pide, y lo dice como aviso', async () => {
    const w = worker();
    const r = await con(w.pedir, null);
    assert.deepEqual(w.pedidos.map((p) => p.direccion), [`${ORIGEN}${C.panel.ruta}`]);
    assert.equal(r.region, null);
    assert.equal(r.avisos.length, 1);
    assert.match(r.avisos[0], /no comprobó que la función llegue a la base/);
    assert.ok(r.avisos[0].includes(VARIABLES_DE_LA_COMUNIDAD.origen));
  });

  test('el 410 que espera es el que responde el Worker', () => {
    assert.equal(C.panel.estado, API_RETIRADA.estado);
    assert.equal(C.panel.error, ERRORES_DEL_WORKER.noDisponible);
  });

  test('la región la pregunta y la lee con los encabezados del Worker, y el Worker lee la de Supabase con el mismo nombre que este flujo', () => {
    assert.equal(C.comunidad.preguntarRegion, ENCABEZADOS_DEL_WORKER.preguntarRegion);
    assert.equal(C.comunidad.regionDelWorker, ENCABEZADOS_DEL_WORKER.regionEnQueCorrio);
    assert.equal(REGION_DE_SUPABASE, SUPABASE.regionEnQueCorrio);
  });
});

describe('el Worker y este flujo hablan de la misma función', () => {
  test('el Worker llama a la dirección y pide la región que comprueba este flujo', async () => {
    const vars = configuracionDeWrangler({ sistema: SISTEMA, paginas: '/x', proyecto: PROYECTO, region: REGION, panel: 'https://app.ejemplo.test' }).vars;
    let direccion = null;
    let pedida = null;
    await comprobar({
      proyecto: PROYECTO, region: REGION, dormir: async () => {}, informar: () => {},
      pedir: async (d, init) => { direccion = d; pedida = init.headers[SUPABASE.pedirRegion]; return new Response(JSON.stringify({ error: 'sin_repartidor' }), { status: 403, headers: { [SUPABASE.regionEnQueCorrio]: REGION } }); },
    });
    assert.equal(direccion, `${vars[DEL_WORKER.funcion]}${COMPROBACION.ruta}`);
    assert.equal(pedida, vars[DEL_WORKER.region]);
  });

  test('el flujo del repartidor lee el proyecto y la región de las mismas variables', () => {
    const repartidor = flujo('desplegar-repartidor.yml');
    for (const nombre of Object.values(DEL_ENTORNO)) assert.match(repartidor, new RegExp(`${nombre}: \\$\\{\\{ vars\\.${nombre} \\}\\}`), nombre);
  });
});

describe('el flujo que despliega', () => {
  const texto = flujo('desplegar-servicio.yml');
  const desplegar = texto.slice(texto.indexOf('\n  desplegar:'), texto.indexOf('\n  anotar:'));
  const verificar = texto.slice(0, texto.indexOf('\n  desplegar:'));

  test('corre al unir a main lo que lleva la función, o a mano, y la parte que despliega solo en el entorno protegido', () => {
    const on = disparadores(texto);
    // La lista exacta: cualquier otro disparador (pull_request_target,
    // issue_comment, repository_dispatch...) correría con github.ref = main.
    assert.deepEqual([...on.matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]), ['push', 'workflow_dispatch']);
    assert.match(on, /push:\n\s+branches: \[main\]\n\s+paths:\n/, 'al unir, solo en main y solo por sus archivos');
    for (const camino of ['sistema/aplicaciones/servicio/**', 'sistema/supabase/functions/**', 'sistema/nucleo/**', 'sistema/modulos/**', 'sistema/paquetes/**', 'sistema/contratos/**']) {
      assert.ok(on.includes(`'${camino}'`), `despliega si cambia ${camino}`);
    }
    assert.match(on, /'!\*\*\/\*\.md'\n/, 'una guía sola no despliega');
    for (const parte of [verificar, desplegar]) assert.match(parte, /if: github\.ref == 'refs\/heads\/main'/);
    assert.match(desplegar, /needs: verificar/);
    assert.match(desplegar, /environment: base-real/);
    assert.match(verificar, /npm run verificar/);
    assert.ok(!verificar.includes('secrets.') && !verificar.includes('environment:'), 'el paso sin entorno no ve ningún secreto');
  });

  test('antes de publicar aplica las migraciones de main que le falten a la base real, y solo ese paso ve la conexión', () => {
    // Desde el 2-dic-2026 nada pide aprobación: al unir, las migraciones y el
    // servicio arrancan a la vez, en cualquier orden. Si el servicio va primero,
    // aplica él lo que falta; si no, no encuentra nada que aplicar.
    const pasos = desplegar.split('\n      - ').slice(1);
    const indice = (patron) => pasos.findIndex((p) => patron.test(p));
    const alDia = indice(/run: node herramientas\/migrador\/migrar\.mjs\n/);
    assert.ok(alDia >= 0, 'aplica las migraciones, sin --solo-mirar ni --exigir-al-dia');
    const vigente = indice(/run: node herramientas\/desplegar\/sigue-vigente\.mjs desplegar-servicio\.yml\n/);
    assert.ok(vigente >= 0 && vigente < alDia, 'antes de todo, que nada de lo que publica haya cambiado en main después de esta corrida');
    assert.ok(!pasos[vigente].includes('secrets.') && !pasos[vigente].includes('env:'), 'esa revisión no ve ningún secreto');
    for (const despues of [/desplegar\.mjs revisar/, /desplegar\.mjs guardar/, /supabase functions deploy/]) assert.ok(indice(despues) > alDia, `${despues} va después`);
    const conConexion = pasos.filter((p) => p.includes('secrets.CODDVISOR_MIGRAR_CONEXION'));
    assert.equal(conConexion.length, 1, 'un solo paso ve la conexión que migra');
    assert.ok(!/--solo-mirar|--exigir-al-dia/.test(conConexion[0]), 'ese paso aplica: no solo mira');
  });

  test('va en la misma fila que los otros flujos de la base real', () => {
    for (const nombre of ['desplegar-servicio.yml', 'migraciones.yml', 'llave-del-portero.yml']) {
      assert.match(flujo(nombre), /concurrency:\n\s+group: base-real\n\s+cancel-in-progress: false\n\s+queue: max\n/, nombre);
    }
  });

  test('usa la misma CLI de Supabase, por la misma huella, que la ceremonia de la llave', () => {
    const cli = (t) => /uses: (supabase\/setup-cli@[0-9a-f]{40}).*\n\s+with:\n\s+version: (\S+)/.exec(t)?.slice(1);
    assert.ok(cli(desplegar));
    assert.deepEqual(cli(desplegar), cli(flujo('llave-del-portero.yml')));
  });

  test('toda acción va fijada por su huella', () => {
    for (const nombre of ['desplegar-servicio.yml', 'candado-de-deno.yml']) {
      for (const [, accion] of flujo(nombre).matchAll(/uses: (\S+)/g)) assert.match(accion, /@[0-9a-f]{40}$/, `${nombre}: ${accion}`);
    }
  });

  // El 23-dic-2026 el registro por omisión, public.ecr.aws, respondió
  // «toomanyrequests»: la base quedó migrada y la función, sin desplegar.
  test('la imagen con que arma la función se baja de ghcr.io, en el paso que despliega', () => {
    const pasos = desplegar.split('\n      - ').slice(1);
    const paso = pasos.find((p) => p.includes('run: supabase functions deploy')) ?? '';
    assert.match(paso, /^ {10}SUPABASE_INTERNAL_IMAGE_REGISTRY: ghcr\.io$/m);
    // Dicho una sola vez: otra definición más arriba o más abajo confundiría cuál vale.
    assert.equal([...texto.matchAll(/SUPABASE_INTERNAL_IMAGE_REGISTRY/g)].length, 1);
  });

  test('despliega la función del config.toml, sin revisión del pase, y no toca otras', () => {
    assert.match(leer('../../../supabase/config.toml'), new RegExp(`\\[functions\\.${FUNCION}\\]\\n(?:#.*\\n)*verify_jwt = false`));
    const orden = /run: (supabase functions deploy .*)/.exec(desplegar)?.[1] ?? '';
    assert.match(orden, new RegExp(`^supabase functions deploy ${FUNCION} `));
    assert.match(orden, /--no-verify-jwt/);
    assert.match(orden, /--project-ref "\$SUPABASE_PROYECTO_REF"/);
    assert.ok(!/--prune/.test(texto), 'nunca borra funciones');
  });

  test('carga las variables que pide la herramienta, y el token solo donde habla con Supabase', () => {
    for (const nombre of [DEL_ENTORNO.proyecto, DEL_ENTORNO.region, ...VARIABLES_QUE_CARGA_EL_FLUJO]) {
      assert.match(desplegar, new RegExp(`${nombre}: \\$\\{\\{ vars\\.${nombre} \\}\\}`), nombre);
    }
    // Las de la comunidad, opcionales, en los dos pasos que revisan y guardan.
    const pasos = desplegar.slice(desplegar.indexOf('\n    steps:')).split('\n      - ').slice(1);
    for (const orden of ['revisar', 'guardar']) {
      const paso = pasos.find((p) => p.includes(`run: node herramientas/desplegar/desplegar.mjs ${orden}`)) ?? '';
      assert.ok(paso !== '', orden);
      for (const nombre of VARIABLES_OPCIONALES_QUE_CARGA_EL_FLUJO) assert.ok(paso.includes(`${nombre}: \${{ vars.${nombre} }}`), `${orden}: ${nombre}`);
    }
    // Los secretos sin ceremonia salen de los secretos del entorno, con su mismo nombre.
    for (const nombre of SECRETOS_QUE_CARGA_EL_FLUJO) {
      assert.match(desplegar, new RegExp(`${nombre}: \\$\\{\\{ secrets\\.${nombre} \\}\\}`), nombre);
    }
    // Ningún otro secreto de GitHub: los que tienen ceremonia los guarda ella, nunca este flujo.
    // La conexión que migra la ve solo el paso que mira si faltan migraciones (prueba de arriba).
    const secretos = [...texto.matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]);
    assert.deepEqual([...new Set(secretos)].sort(), ['SUPABASE_ACCESS_TOKEN', 'CODDVISOR_MIGRAR_CONEXION', ...SECRETOS_QUE_CARGA_EL_FLUJO].sort());
    for (const nombre of SECRETOS_QUE_DEBEN_ESTAR) assert.ok(!secretos.includes(nombre), nombre);
    // La comprobación final no lleva el token: llama como cualquiera desde afuera.
    const ultimo = desplegar.slice(desplegar.indexOf('Comprobar la puerta'));
    assert.ok(!ultimo.includes('SUPABASE_ACCESS_TOKEN'));
    assert.match(ultimo, new RegExp(`${VARIABLES.origenDelPanel}: \\$\\{\\{ vars\\.${VARIABLES.origenDelPanel} \\}\\}`));
    // Y el de la comunidad: por ella prueba que la función llega a la base por el Worker.
    assert.match(ultimo, new RegExp(`${VARIABLES_DE_LA_COMUNIDAD.origen}: \\$\\{\\{ vars\\.${VARIABLES_DE_LA_COMUNIDAD.origen} \\}\\}`));
    // Las entradas de quien lo corre no se pegan al texto de una orden.
    assert.ok(!/run:.*\$\{\{/.test(texto));
  });

  test('la llave secreta de Turnstile la ven solo los dos pasos que la revisan y la guardan', () => {
    // Lo del trabajo entero lo ven todos sus pasos, también las acciones de afuera.
    const delTrabajo = desplegar.slice(desplegar.indexOf('\n    env:'), desplegar.indexOf('\n    steps:'));
    assert.ok(delTrabajo.length > 0);
    assert.ok(!delTrabajo.includes('secrets.'), 'ningún secreto en el env del trabajo');
    for (const nombre of VARIABLES_QUE_CARGA_EL_FLUJO.filter((n) => n !== VARIABLES.origenDelPanel)) assert.ok(!delTrabajo.includes(nombre), nombre);
    const pasos = desplegar.slice(desplegar.indexOf('\n    steps:')).split('\n      - ').slice(1);
    for (const nombre of SECRETOS_QUE_CARGA_EL_FLUJO) {
      const conElSecreto = pasos.filter((p) => p.includes(`secrets.${nombre}`)).map((p) => /run: (.*)/.exec(p)?.[1] ?? p.slice(0, 40));
      assert.deepEqual(conElSecreto, ['node herramientas/desplegar/desplegar.mjs revisar', 'node herramientas/desplegar/desplegar.mjs guardar'], nombre);
    }
  });
});

describe('el candado de Deno', () => {
  const texto = flujo('candado-de-deno.yml');

  test('se genera sin secretos, con el mismo Deno que revisa el despliegue', () => {
    assert.ok(!texto.includes('secrets.') && !texto.includes('environment:'));
    const deno = (t) => [...t.matchAll(/uses: (denoland\/setup-deno@[0-9a-f]{40}).*\n\s+with:\n\s+deno-version: (\S+)/g)].map((m) => m.slice(1).join(' '));
    assert.equal(deno(texto).length, 1);
    assert.deepEqual(deno(flujo('desplegar-servicio.yml')), deno(texto));
  });

  test('si está en el repositorio, fija la misma huella de postgres.js que el candado de npm', () => {
    const camino = new URL('../../../supabase/functions/servicio/deno.lock', import.meta.url);
    // Mientras no entre por su solicitud de revisión, el flujo que despliega no deja desplegar.
    if (!existsSync(camino)) return;
    const deno = JSON.parse(readFileSync(camino, 'utf8'));
    const npm = JSON.parse(leer('../../../package-lock.json'));
    const paquete = JSON.parse(leer('../../../package.json'));
    for (const [nombre, version] of Object.entries(paquete.dependencies ?? {})) {
      const enDeno = deno.npm?.[`${nombre}@${version}`];
      assert.ok(enDeno, `${nombre}@${version} en deno.lock`);
      assert.equal(enDeno.integrity, npm.packages[`node_modules/${nombre}`].integrity, nombre);
    }
  });
});
