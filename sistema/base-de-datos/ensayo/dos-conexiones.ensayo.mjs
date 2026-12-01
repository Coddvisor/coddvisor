// Lo que depende de dos escrituras a la vez, probado en un Postgres de verdad con
// dos conexiones (comunidad-etapa-2.md, sección 15). PGlite, la base en memoria
// de las demás pruebas, tiene una sola conexión: ahí no se puede ver que una
// puerta espere a otra.
//
// Corre en el ensayo de cada solicitud (.github/workflows/ensayo-en-supabase.yml),
// sobre la base que el migrador acaba de dejar como la de Supabase, y en esta
// computadora sobre una base de prueba recién migrada (base-de-datos/ensayo/LEEME.md):
//
//   CODDVISOR_ENSAYO_CONEXION=postgresql://postgres@localhost:5432/postgres \
//     node --test base-de-datos/ensayo/dos-conexiones.ensayo.mjs
//
// Escribe filas de prueba y no las borra. Por eso solo corre contra una base de
// esta computadora o del ensayo, nunca contra una base real.
//
// Cada caso deja una transacción abierta en una conexión, lanza la otra puerta en
// la segunda conexión, comprueba que la segunda espera a la primera (Postgres
// dice que espera un candado), termina la primera y mira cómo terminó la segunda.
// Cada puerta va en su propia transacción, como en el servicio: lo sin firma,
// «Me sirvió» y la tanda lo exigen.

import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import postgres from 'postgres';

import { firmar, LLAVE_DE_PRUEBA, uuid7 } from '../pruebas/apoyo.mjs';

const direccion = process.env.CODDVISOR_ENSAYO_CONEXION;
if (!direccion) {
  throw new Error('Falta CODDVISOR_ENSAYO_CONEXION: la dirección de la base de prueba donde correr.');
}
const servidor = new URL(direccion).hostname;
if (!['localhost', '127.0.0.1', '[::1]'].includes(servidor)) {
  throw new Error(`Estas pruebas escriben filas y no las borran: corren solo en una base de esta computadora o del ensayo, no en «${servidor}».`);
}

const ROL_DE_LA_APLICACION = 'coddvisor_entrada';
const sql = postgres(direccion, { max: 8, onnotice: () => {} });

const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => (texto == null ? Buffer.alloc(0) : Buffer.from(texto, 'utf8'));
const n = (numero) => { const b = Buffer.alloc(4); b.writeInt32BE(numero); return b; };
const huellaDe = (llave) => createHash('sha256').update(llave).digest();

// ---------------------------------------------------------------------------
// Las conexiones
// ---------------------------------------------------------------------------
// Una conexión propia, con su transacción abierta y actuando como la aplicación.
async function abrir() {
  const c = await sql.reserve();
  await c.unsafe('begin');
  await c.unsafe(`set local role ${ROL_DE_LA_APLICACION}`);
  const [{ pid }] = await c.unsafe('select pg_backend_pid() as pid');
  return { c, pid };
}

async function soltar({ c }) {
  // Si ya terminó, Postgres solo avisa que no hay transacción.
  await c.unsafe('rollback').catch(() => {});
  c.release();
}

// Algo guardado en su propia transacción, como lo hace el servicio.
async function enSuTransaccion(accion) {
  const cx = await abrir();
  try {
    const resultado = await accion(cx);
    await cx.c.unsafe('commit');
    return resultado;
  } finally {
    await soltar(cx);
  }
}

// Espera a que la conexión quede esperando un candado de otra. Si no espera,
// la prueba no prueba lo que dice: falla.
async function quedaEsperando(pid) {
  for (let i = 0; i < 400; i += 1) {
    const [fila] = await sql`select wait_event_type from pg_stat_activity where pid = ${pid}`;
    if (fila?.wait_event_type === 'Lock') return;
    await new Promise((listo) => setTimeout(listo, 25));
  }
  throw new Error(`La conexión ${pid} no quedó esperando a la otra.`);
}

// Lo contrario: la segunda conexión termina mientras la primera sigue abierta,
// sin quedar nunca esperando un candado suyo.
async function terminaSinEsperar(pid, pendiente) {
  let listo = false;
  pendiente.then(() => { listo = true; });
  for (let i = 0; i < 400 && !listo; i += 1) {
    const [fila] = await sql`select wait_event_type from pg_stat_activity where pid = ${pid}`;
    if (!listo && fila?.wait_event_type === 'Lock') throw new Error(`La conexión ${pid} esperó a la otra.`);
    await new Promise((seguir) => setTimeout(seguir, 25));
  }
  if (!listo) throw new Error(`La conexión ${pid} no terminó.`);
}

// Corre «primero» sin terminar su transacción, lanza «segundo» en otra conexión,
// comprueba que espera (o, con segundoEspera: false, que termina sin esperar),
// termina la primera y devuelve cómo terminó la segunda: { valor } o { error }.
async function aLaVez(primero, segundo, { segundoEspera = true } = {}) {
  const a = await abrir();
  const b = await abrir();
  try {
    await primero(a);
    const pendiente = segundo(b).then((valor) => ({ valor }), (error) => ({ error }));
    if (segundoEspera) await quedaEsperando(b.pid);
    else await terminaSinEsperar(b.pid, pendiente);
    await a.c.unsafe('commit');
    const resultado = await pendiente;
    await b.c.unsafe('commit');
    return resultado;
  } finally {
    await soltar(a);
    await soltar(b);
  }
}

// ---------------------------------------------------------------------------
// Las puertas, como las llama el servicio
// ---------------------------------------------------------------------------
const PREGUNTA = '¿Cómo cuadro la caja cuando un cliente me paga con Yape?';
const RESPUESTA = 'Yo anoto cada pago de Yape en el cuaderno y lo cruzo al cerrar.';
const SIN_FIRMA = 'Me llegó una multa de SUNAT y no sé si la puedo fraccionar.';

const puerta = {
  registrarCuenta: async ({ c }, nombre) => {
    const cuenta = { id: uuid7(), proveedor: uuid7(), correo: `${nombre.toLowerCase()}.${uuid7()}@ejemplo.test` };
    await c.unsafe('select identidad.registrar_cuenta($1::uuid, $2::uuid, $3::text, $4::text, $5::bigint, $6::integer, $7::bytea)',
      [cuenta.id, cuenta.proveedor, cuenta.correo, nombre,
        ...firmar('identidad_registrar_cuenta', [u(cuenta.id), u(cuenta.proveedor), t(cuenta.correo), t(nombre)])]);
    return cuenta.id;
  },
  crearPerfil: async ({ c }, cuenta, nombre, { id = uuid7(), rubro = 'bodega', region = 'arequipa', tamano = '2-5' } = {}) => {
    const [r] = await c.unsafe('select comunidad.crear_perfil($1::uuid, $2::uuid, $3::text, $4::text, $5::text, $6::text, $7::text, $8::text, $9::bigint, $10::integer, $11::bytea) as id',
      [id, cuenta, nombre, 'duena', rubro, region, tamano, 'PE',
        ...firmar('comunidad_crear_perfil', [u(id), u(cuenta), t(nombre), t('duena'), t(rubro), t(region), t(tamano), t('PE')])]);
    return r.id;
  },
  cambiarPerfil: async ({ c }, perfil, cuenta, version, rubro) => {
    const [r] = await c.unsafe('select comunidad.cambiar_perfil($1::uuid, $2::uuid, $3::integer, $4::text, $5::text, $6::text, $7::text, $8::text, $9::text, $10::bigint, $11::integer, $12::bytea) as version',
      [perfil, cuenta, version, 'Rosa', 'duena', rubro, 'arequipa', '2-5', 'PE',
        ...firmar('comunidad_cambiar_perfil', [u(perfil), u(cuenta), n(version), t('Rosa'), t('duena'), t(rubro), t('arequipa'), t('2-5'), t('PE')])]);
    return r.version;
  },
  publicar: async ({ c }, cuenta, { id = uuid7(), texto = PREGUNTA } = {}) => {
    await c.unsafe('select comunidad.publicar($1::uuid, $2::uuid, $3::text, $4::text, null::text, $5::text, $6::bigint, $7::integer, $8::bytea)',
      [id, cuenta, 'pregunta', 'caja', texto,
        ...firmar('comunidad_publicar', [u(id), u(cuenta), t('pregunta'), t('caja'), t(null), t(texto)])]);
    return id;
  },
  responder: async ({ c }, cuenta, padre, { id = uuid7(), texto = RESPUESTA } = {}) => {
    await c.unsafe('select comunidad.responder($1::uuid, $2::uuid, $3::uuid, $4::text, $5::bigint, $6::integer, $7::bytea)',
      [id, cuenta, padre, texto, ...firmar('comunidad_responder', [u(id), u(cuenta), u(padre), t(texto)])]);
    return id;
  },
  marcar: async ({ c }, cuenta, aporte, marcada = true) => {
    await c.unsafe('select comunidad.marcar($1::uuid, $2::uuid, $3::boolean, $4::bigint, $5::integer, $6::bytea)',
      [cuenta, aporte, marcada, ...firmar('comunidad_marcar', [u(cuenta), u(aporte), t(marcada ? 'si' : 'no')])]);
  },
  elegir: async ({ c }, cuenta, pregunta, respuesta) => {
    await c.unsafe('select comunidad.elegir($1::uuid, $2::uuid, $3::uuid, $4::bigint, $5::integer, $6::bytea)',
      [cuenta, pregunta, respuesta, ...firmar('comunidad_elegir', [u(cuenta), u(pregunta), respuesta ? u(respuesta) : Buffer.alloc(0)])]);
  },
  retirar: async ({ c }, cuenta, aporte) => {
    await c.unsafe('select comunidad.retirar($1::uuid, $2::uuid, $3::bigint, $4::integer, $5::bytea)',
      [cuenta, aporte, ...firmar('comunidad_retirar', [u(cuenta), u(aporte)])]);
  },
  publicarSinFirma: async ({ c }, cuenta, { id = randomUUID(), llave = randomBytes(32), texto = SIN_FIRMA } = {}) => {
    const huella = huellaDe(llave);
    await c.unsafe('select comunidad.publicar_sin_firma($1::uuid, $2::uuid, $3::text, $4::text, $5::bytea, null::text, null::text, null::text, $6::text, $7::bigint, $8::integer, $9::bytea)',
      [id, cuenta, 'pregunta', 'sunat', huella, texto,
        ...firmar('comunidad_publicar_sin_firma', [u(id), u(cuenta), t('pregunta'), t('sunat'), huella, t(null), t(null), t(null), t(texto)])]);
    return { id, llave };
  },
  responderComoQuienPregunto: async ({ c }, cuenta, llave, padre, { id = randomUUID(), texto = 'Gracias, ya lo pedí en el banco y me dieron el formulario.' } = {}) => {
    await c.unsafe('select comunidad.responder_como_quien_pregunto($1::uuid, $2::uuid, $3::bytea, $4::uuid, $5::text, $6::bigint, $7::integer, $8::bytea)',
      [id, cuenta, llave, padre, texto, ...firmar('comunidad_responder_quien_pregunto', [u(id), u(cuenta), llave, u(padre), t(texto)])]);
    return id;
  },
  elegirSinFirma: async ({ c }, cuenta, llave, respuesta) => {
    await c.unsafe('select comunidad.elegir_sin_firma($1::uuid, $2::bytea, $3::uuid, $4::bigint, $5::integer, $6::bytea)',
      [cuenta, llave, respuesta, ...firmar('comunidad_elegir_sin_firma', [u(cuenta), llave, respuesta ? u(respuesta) : Buffer.alloc(0)])]);
  },
  retirarSinFirma: async ({ c }, llave, aporte) => {
    await c.unsafe('select comunidad.retirar_sin_firma($1::bytea, $2::uuid, $3::bigint, $4::integer, $5::bytea)',
      [llave, aporte, ...firmar('comunidad_retirar_sin_firma', [llave, u(aporte)])]);
  },
  misSinFirma: async ({ c }, cuenta, llave) => c.unsafe(
    'select * from comunidad.mis_sin_firma($1::uuid, array[$2::bytea], $3::bigint, $4::integer, $5::bytea)',
    [cuenta, llave, ...firmar('comunidad_mis_sin_firma', [u(cuenta), llave])]),
  // Hace una sola cosa de la tanda: devuelve 1 si hizo algo y 0 si no quedaba nada.
  sacarLaTanda: async ({ c }) => {
    const [r] = await c.unsafe('select comunidad.sacar_la_tanda($1::bigint, $2::integer, $3::bytea) as hizo', firmar('comunidad_sacar_la_tanda', []));
    return r.hizo;
  },
  olvidar: async ({ c }, perfil, cuenta) => {
    await c.unsafe('select comunidad.olvidar_perfil($1::uuid, $2::uuid, $3::bigint, $4::integer, $5::bytea)',
      [perfil, cuenta, ...firmar('comunidad_olvidar_perfil', [u(perfil), u(cuenta)])]);
  },
  // La copia de una pregunta de una guía, como la llama el servicio.
  recibirDeGuia: async ({ c }, pregunta, { tambien = 0, cambiadaMs = Date.UTC(2026, 10, 25), texto = 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con mi ayudante?' } = {}) => {
    const respuesta = 'Su ayudante conserva el régimen general, porque ya trabajaba con usted.';
    const publicadaMs = Date.UTC(2026, 10, 25);
    const largo = (ms) => { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(ms)); return b; };
    const [r] = await c.unsafe(`select comunidad.recibir_de_guia($1::uuid, $2::text, $3::text, $4::text, null::text, null::text, null::text,
                                  null::text, null::text, $5::text, $6::bigint, $7::bigint, $8::integer, $9::bigint, $10::integer, $11::bytea) as id`,
      [pregunta, 'PE', '/blog/remype/', texto, respuesta, publicadaMs, cambiadaMs, tambien,
        ...firmar('comunidad_recibir_de_guia', [u(pregunta), t('PE'), t('/blog/remype/'), t(texto), t(null), t(null), t(null), t(null), t(null),
          t(respuesta), largo(publicadaMs), largo(cambiadaMs), n(tambien)])]);
    return r.id;
  },
  quitarDeGuia: async ({ c }, pregunta) => {
    await c.unsafe('select comunidad.quitar_de_guia($1::uuid, $2::text, $3::bigint, $4::integer, $5::bytea)',
      [pregunta, 'PE', ...firmar('comunidad_quitar_de_guia', [u(pregunta), t('PE')])]);
  },
  // El cambio del sitio con esa marca no entró: lo que se ve, si es más viejo, sale hasta que entre.
  apartarDeGuia: async ({ c }, pregunta, cambiadaMs) => {
    const largo = (ms) => { const x = Buffer.alloc(8); x.writeBigInt64BE(BigInt(ms)); return x; };
    const [r] = await c.unsafe('select comunidad.apartar_de_guia($1::uuid, $2::text, $3::bigint, $4::bigint, $5::integer, $6::bytea) as hizo',
      [pregunta, 'PE', cambiadaMs, ...firmar('comunidad_apartar_de_guia', [u(pregunta), t('PE'), largo(cambiadaMs)])]);
    return r.hizo;
  },
  // Cuándo corre la copia: tomarla, y el «A mí también me pasa» de lo liviano.
  tomarLaCopia: async ({ c }) => c.unsafe('select tomada_ms from comunidad.tomar_la_copia_de_guias($1::text, $2::bigint, $3::integer, $4::bytea)',
    ['PE', ...firmar('comunidad_tomar_la_copia_de_guias', [t('PE')])]),
  tambienDeGuia: async ({ c }, pregunta, tambien, cambiadaMs = Date.UTC(2026, 10, 25)) => {
    const largo = (ms) => { const x = Buffer.alloc(8); x.writeBigInt64BE(BigInt(ms)); return x; };
    const [r] = await c.unsafe('select comunidad.tambien_de_guia($1::uuid, $2::text, $3::bigint, $4::integer, $5::bigint, $6::integer, $7::bytea) as hizo',
      [pregunta, 'PE', cambiadaMs, tambien, ...firmar('comunidad_tambien_de_guia', [u(pregunta), t('PE'), largo(cambiadaMs), n(tambien)])]);
    return r.hizo;
  },
};

// Una persona nueva para cada caso, con su cuenta y su perfil, guardada.
async function persona(nombre, datos) {
  return enSuTransaccion(async (cx) => {
    const cuenta = await puerta.registrarCuenta(cx, nombre);
    return { cuenta, perfil: await puerta.crearPerfil(cx, cuenta, nombre, datos) };
  });
}

// Lo que hace el servicio con la tanda: llamarla, cada vez en su transacción,
// hasta que no quede nada.
async function sacarTodo() {
  let hechas = 0;
  while (await enSuTransaccion((cx) => puerta.sacarLaTanda(cx)) === 1) hechas += 1;
  return hechas;
}

// La tanda llega: quien migra pone en el pasado la hora de lo que espera (solo
// lo de este caso) y de los retiros que se pidieron.
const llegaLaTanda = (ids) => sql`update comunidad.sin_firma set tanda_en = date_trunc('minute', now()) - interval '30 minutes'
                                  where id = any(${ids}::uuid[]) and publicado_en is null and anulado_en is null`;
const llegaLaEleccion = (ids) => sql`update comunidad.sin_firma set eleccion_en = now() - interval '1 minute'
                                     where id = any(${ids}::uuid[]) and eleccion_en is not null`;
const llegaElRetiro = (ids) => sql`update comunidad.sin_firma set retiro_en = now() - interval '1 minute'
                                   where id = any(${ids}::uuid[]) and retiro_en is not null and retirado_en is null`;

// Algo sin firma que ya salió en su tanda, con su id público.
async function salioSinFirma(p) {
  const sf = await enSuTransaccion((cx) => puerta.publicarSinFirma(cx, p.cuenta));
  await llegaLaTanda([sf.id]);
  await sacarTodo();
  const [fila] = await sql`select aporte_id from comunidad.sin_firma where id = ${sf.id}`;
  return { ...sf, aporte: fila.aporte_id };
}

// Lo que quedó, leído como quien migra.
const personasDe = async (aporte) => (await sql`select personas from comunidad.conteo_de_aporte where id = ${aporte}`)[0]?.personas ?? 0;
const hiloDe = async (raiz) => (await sql`select respuestas, personas, esta_en_circulacion, ultima_respuesta_en from comunidad.hilo where raiz_id = ${raiz} and es_principal`)[0];
const reservada = async (id) => (await sql`select * from comunidad.sin_firma where id = ${id}`)[0];
const aporte = async (id) => (await sql`select * from comunidad.aporte where id = ${id}`)[0];
const codigo = (resultado) => resultado.error?.code ?? null;

before(async () => {
  // La llave de prueba del servicio, la comunidad abierta y poder actuar como la
  // aplicación. La base es de prueba: lo que se agrega aquí queda.
  await sql`insert into portero.llave (numero, secreto, huella, uso)
            values (${LLAVE_DE_PRUEBA.numero}, ${LLAVE_DE_PRUEBA.secreto}, sha256(${LLAVE_DE_PRUEBA.secreto}), 'servicio')
            on conflict (numero) do nothing`;
  // La llave de prueba nace en cada corrida: si la base ya tiene otra con su
  // número, ninguna firma valdría y todo fallaría sin decir por qué.
  const [llave] = await sql`select huella = sha256(${LLAVE_DE_PRUEBA.secreto}) as es_esta from portero.llave where numero = ${LLAVE_DE_PRUEBA.numero}`;
  if (!llave.es_esta) {
    throw new Error('Esta base ya corrió el ensayo con otra llave de prueba: créela y migre de nuevo, como dice base-de-datos/ensayo/LEEME.md.');
  }
  await sql.unsafe(`grant ${ROL_DE_LA_APLICACION} to current_user with set true, inherit false`);
  // Desde now(): más nueva que la fila de cualquier migración que abra el Perú,
  // porque rige la más reciente.
  await sql`insert into comunidad.apertura (pais_codigo, vigente_desde_en, permite_leer, permite_escribir)
            values ('PE', now(), true, true)`;
});
after(async () => { await sql.end(); });

// ---------------------------------------------------------------------------
describe('«Me sirvió» con dos conexiones', () => {
  test('dos personas marcan lo mismo a la vez: suman dos', async () => {
    const [rosa, luz, ana] = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
    const raiz = await enSuTransaccion((cx) => puerta.publicar(cx, rosa.cuenta));
    const r = await aLaVez((a) => puerta.marcar(a, luz.cuenta, raiz), (b) => puerta.marcar(b, ana.cuenta, raiz));
    assert.equal(codigo(r), null);
    assert.equal(await personasDe(raiz), 2);
    assert.equal((await hiloDe(raiz)).personas, 2);
  });

  test('la misma persona marca dos respuestas del mismo hilo a la vez: el hilo suma una persona', async () => {
    const [rosa, luz, ana, eva] = [await persona('Rosa'), await persona('Luz'), await persona('Ana'), await persona('Eva')];
    const { raiz, r1, r2 } = await enSuTransaccion(async (cx) => {
      const id = await puerta.publicar(cx, rosa.cuenta);
      return { raiz: id, r1: await puerta.responder(cx, luz.cuenta, id), r2: await puerta.responder(cx, ana.cuenta, id) };
    });
    const r = await aLaVez((a) => puerta.marcar(a, eva.cuenta, r1), (b) => puerta.marcar(b, eva.cuenta, r2));
    assert.equal(codigo(r), null);
    assert.deepEqual([await personasDe(r1), await personasDe(r2)], [1, 1]);
    assert.equal((await hiloDe(raiz)).personas, 1);
  });

  test('un doble toque en «Me sirvió»: queda una marca', async () => {
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const raiz = await enSuTransaccion((cx) => puerta.publicar(cx, rosa.cuenta));
    const r = await aLaVez((a) => puerta.marcar(a, luz.cuenta, raiz), (b) => puerta.marcar(b, luz.cuenta, raiz));
    assert.equal(codigo(r), null);
    assert.equal(await personasDe(raiz), 1);
    assert.equal((await hiloDe(raiz)).personas, 1);
  });
});

// ---------------------------------------------------------------------------
describe('la tanda con dos conexiones', () => {
  test('dos llamadas a la vez sacan cosas distintas, sin esperarse, y cada cosa sale una vez', async () => {
    await sacarTodo();
    const personas = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
    const ids = [];
    for (const p of personas) ids.push((await enSuTransaccion((cx) => puerta.publicarSinFirma(cx, p.cuenta))).id);
    await llegaLaTanda(ids);
    let primera;
    const r = await aLaVez(async (a) => { primera = await puerta.sacarLaTanda(a); }, (b) => puerta.sacarLaTanda(b), { segundoEspera: false });
    // La segunda salta lo que la primera tiene trabado y saca otra cosa.
    assert.equal(codigo(r), null);
    assert.deepEqual([primera, r.valor], [1, 1]);
    assert.equal(await sacarTodo(), 1);
    const filas = await sql`select aporte_id from comunidad.sin_firma where id = any(${ids}::uuid[]) and publicado_en is not null`;
    assert.equal(new Set(filas.map((f) => f.aporte_id)).size, ids.length);
    const [{ publicas }] = await sql`select count(*)::int as publicas from comunidad.aporte where id = any(${filas.map((f) => f.aporte_id)}::uuid[])`;
    assert.equal(publicas, ids.length);
  });

  test('dos respuestas de «Quien preguntó» en el mismo hilo y la misma tanda: la segunda espera a la primera y salen las dos', async () => {
    await sacarTodo();
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await salioSinFirma(rosa);
    const r1 = await enSuTransaccion((cx) => puerta.responder(cx, luz.cuenta, sf.aporte));
    const propias = [
      await enSuTransaccion((cx) => puerta.responderComoQuienPregunto(cx, rosa.cuenta, sf.llave, sf.aporte)),
      await enSuTransaccion((cx) => puerta.responderComoQuienPregunto(cx, rosa.cuenta, sf.llave, r1)),
    ];
    await llegaLaTanda(propias);
    const r = await aLaVez((a) => puerta.sacarLaTanda(a), (b) => puerta.sacarLaTanda(b));
    assert.equal(codigo(r), null);
    assert.equal(r.valor, 1);
    for (const id of propias) assert.ok((await reservada(id)).publicado_en, 'salió');
    // Lo que responde quien preguntó no cuenta como respuesta: la de Luz sí.
    assert.equal((await hiloDe(sf.aporte)).respuestas, 1);
  });

  test('la tanda saca una respuesta mientras alguien marca en el mismo hilo: en cualquier orden, terminan los dos', async () => {
    for (const tandaPrimero of [true, false]) {
      await sacarTodo();
      const [rosa, luz, eva] = [await persona('Rosa'), await persona('Luz'), await persona('Eva')];
      const sf = await salioSinFirma(rosa);
      const r1 = await enSuTransaccion((cx) => puerta.responder(cx, luz.cuenta, sf.aporte));
      const propia = await enSuTransaccion((cx) => puerta.responderComoQuienPregunto(cx, rosa.cuenta, sf.llave, r1));
      await llegaLaTanda([propia]);
      const tanda = (cx) => puerta.sacarLaTanda(cx);
      const marca = (cx) => puerta.marcar(cx, eva.cuenta, r1);
      const r = tandaPrimero ? await aLaVez(tanda, marca) : await aLaVez(marca, tanda);
      assert.equal(codigo(r), null);
      assert.ok((await reservada(propia)).publicado_en, 'salió');
      assert.equal(await personasDe(r1), 1);
      assert.equal((await hiloDe(sf.aporte)).personas, 1);
    }
  });
});

// ---------------------------------------------------------------------------
describe('retirar lo sin firma con dos conexiones', () => {
  test('la tanda retira mientras alguien marca: nunca queda una marca nueva en lo retirado', async () => {
    await sacarTodo();
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const sf = await salioSinFirma(rosa);
    await enSuTransaccion((cx) => puerta.retirarSinFirma(cx, sf.llave, sf.aporte));
    await llegaElRetiro([sf.id]);
    const r = await aLaVez((a) => puerta.sacarLaTanda(a), (b) => puerta.marcar(b, eva.cuenta, sf.aporte));
    assert.equal(codigo(r), 'CV313');
    assert.equal(await personasDe(sf.aporte), 0);
    assert.ok((await aporte(sf.aporte)).retirado_en);
  });

  test('alguien marca mientras la tanda retira: la marca cuenta y lo retirado sale de circulación', async () => {
    await sacarTodo();
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const sf = await salioSinFirma(rosa);
    await enSuTransaccion((cx) => puerta.retirarSinFirma(cx, sf.llave, sf.aporte));
    await llegaElRetiro([sf.id]);
    const r = await aLaVez((a) => puerta.marcar(a, eva.cuenta, sf.aporte), (b) => puerta.sacarLaTanda(b));
    assert.equal(codigo(r), null);
    assert.equal(r.valor, 1);
    assert.equal(await personasDe(sf.aporte), 1);
    const retirada = await aporte(sf.aporte);
    assert.ok(retirada.retirado_en);
    assert.equal(retirada.texto, null);
    assert.equal((await hiloDe(sf.aporte)).esta_en_circulacion, false);
  });

  test('la autora retira su respuesta mientras sale en la tanda: sale y se retira en la tanda siguiente', async () => {
    await sacarTodo();
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await salioSinFirma(rosa);
    const r1 = await enSuTransaccion((cx) => puerta.responder(cx, luz.cuenta, sf.aporte));
    const propia = await enSuTransaccion((cx) => puerta.responderComoQuienPregunto(cx, rosa.cuenta, sf.llave, r1));
    await llegaLaTanda([propia]);
    const r = await aLaVez((a) => puerta.sacarLaTanda(a), (b) => puerta.retirarSinFirma(b, sf.llave, propia));
    assert.equal(codigo(r), null);
    const fila = await reservada(propia);
    assert.ok(fila.publicado_en && fila.retiro_en);
    await llegaElRetiro([propia]);
    await sacarTodo();
    const salida = await aporte(fila.aporte_id);
    assert.ok(salida.retirado_en);
    assert.equal(salida.texto, null);
  });

  test('la autora cambia su elección mientras la tanda pone la anterior: en cualquier orden, sin trabarse', async () => {
    for (const tandaPrimero of [true, false]) {
      await sacarTodo();
      const [rosa, luz, ana] = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
      const sf = await salioSinFirma(rosa);
      const r1 = await enSuTransaccion((cx) => puerta.responder(cx, luz.cuenta, sf.aporte));
      const r2 = await enSuTransaccion((cx) => puerta.responder(cx, ana.cuenta, sf.aporte));
      await enSuTransaccion((cx) => puerta.elegirSinFirma(cx, rosa.cuenta, sf.llave, r1));
      await llegaLaEleccion([sf.id]);
      const tanda = (cx) => puerta.sacarLaTanda(cx);
      const cambia = (cx) => puerta.elegirSinFirma(cx, rosa.cuenta, sf.llave, r2);
      // Si la tanda va primero, el cambio espera su fila; si el cambio va primero, la tanda la salta sin esperar.
      const r = tandaPrimero ? await aLaVez(tanda, cambia) : await aLaVez(cambia, tanda, { segundoEspera: false });
      assert.equal(codigo(r), null);
      await llegaLaEleccion([sf.id]);
      await sacarTodo();
      const [eleccion] = await sql`select respuesta_id::text as respuesta from comunidad.respuesta_elegida where id = ${sf.aporte}`;
      assert.equal(eleccion.respuesta, r2, tandaPrimero ? 'la tanda primero' : 'el cambio primero');
    }
  });

  test('la tanda pone una elección sin esperar la fila de participante de la autora: si la esperara, se cruzaría con ella', async () => {
    await sacarTodo();
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await salioSinFirma(rosa);
    const r1 = await enSuTransaccion((cx) => puerta.responder(cx, luz.cuenta, sf.aporte));
    await enSuTransaccion((cx) => puerta.elegirSinFirma(cx, rosa.cuenta, sf.llave, r1));
    await llegaLaEleccion([sf.id]);
    // Toda puerta de Rosa traba primero su fila de participante, y después, al
    // elegir, la de su pregunta. Si la tanda, con la pregunta ya trabada,
    // esperara esa fila, las dos se esperarían para siempre.
    const traba = async ({ c }) => {
      await c.unsafe('reset role');
      await c.unsafe('select 1 from comunidad.participante where cuenta_id = $1 for update', [rosa.cuenta]);
    };
    const r = await aLaVez(traba, (b) => puerta.sacarLaTanda(b), { segundoEspera: false });
    assert.equal(codigo(r), null);
    assert.equal(r.valor, 1);
    const [eleccion] = await sql`select respuesta_id::text as respuesta from comunidad.respuesta_elegida where id = ${sf.aporte}`;
    assert.equal(eleccion.respuesta, r1);
  });

  test('la autora retira su respuesta antes de que salga: la tanda la salta sin esperar, y nunca sale', async () => {
    await sacarTodo();
    const [rosa, luz] = [await persona('Rosa'), await persona('Luz')];
    const sf = await salioSinFirma(rosa);
    const r1 = await enSuTransaccion((cx) => puerta.responder(cx, luz.cuenta, sf.aporte));
    const propia = await enSuTransaccion((cx) => puerta.responderComoQuienPregunto(cx, rosa.cuenta, sf.llave, r1));
    await llegaLaTanda([propia]);
    const r = await aLaVez((a) => puerta.retirarSinFirma(a, sf.llave, propia), (b) => puerta.sacarLaTanda(b), { segundoEspera: false });
    assert.equal(codigo(r), null);
    assert.equal(r.valor, 0);
    await sacarTodo();
    const fila = await reservada(propia);
    assert.deepEqual([fila.publicado_en, fila.aporte_id, fila.texto], [null, null, null]);
    assert.ok(fila.anulado_en);
  });
});

// ---------------------------------------------------------------------------
describe('retirar con dos conexiones', () => {
  async function hilo() {
    const [rosa, luz, ana] = [await persona('Rosa'), await persona('Luz'), await persona('Ana')];
    const { raiz, r1 } = await enSuTransaccion(async (cx) => {
      const id = await puerta.publicar(cx, rosa.cuenta);
      return { raiz: id, r1: await puerta.responder(cx, luz.cuenta, id) };
    });
    return { rosa, luz, ana, raiz, r1 };
  }

  test('el autor retira mientras alguien responde: la respuesta entra antes, o no entra', async () => {
    const h = await hilo();
    const despues = await aLaVez((a) => puerta.responder(a, h.ana.cuenta, h.raiz), (b) => puerta.retirar(b, h.rosa.cuenta, h.raiz));
    assert.equal(codigo(despues), null);
    assert.equal((await hiloDe(h.raiz)).esta_en_circulacion, false);

    const g = await hilo();
    const antes = await aLaVez((a) => puerta.retirar(a, g.rosa.cuenta, g.raiz), (b) => puerta.responder(b, g.ana.cuenta, g.raiz));
    assert.equal(codigo(antes), 'CV313');
    assert.equal((await hiloDe(g.raiz)).respuestas, 1);
  });

  test('el autor retira mientras alguien marca: nunca queda una marca nueva en lo retirado', async () => {
    const h = await hilo();
    const r = await aLaVez((a) => puerta.retirar(a, h.rosa.cuenta, h.raiz), (b) => puerta.marcar(b, h.ana.cuenta, h.raiz));
    assert.equal(codigo(r), 'CV313');
    assert.equal(await personasDe(h.raiz), 0);
  });

  test('se retira la respuesta elegida mientras quien preguntó la elige: nunca queda elegida algo retirado', async () => {
    const h = await hilo();
    const antes = await aLaVez((a) => puerta.retirar(a, h.luz.cuenta, h.r1), (b) => puerta.elegir(b, h.rosa.cuenta, h.raiz, h.r1));
    assert.equal(codigo(antes), 'CV317');

    const g = await hilo();
    const despues = await aLaVez((a) => puerta.elegir(a, g.rosa.cuenta, g.raiz, g.r1), (b) => puerta.retirar(b, g.luz.cuenta, g.r1));
    assert.equal(codigo(despues), null);
    const [eleccion] = await sql`select respuesta_id from comunidad.respuesta_elegida where id = ${g.raiz}`;
    assert.equal(eleccion.respuesta_id, null);
  });

  test('se retira la raíz mientras alguien responde a una respuesta del hilo', async () => {
    const h = await hilo();
    const antes = await aLaVez((a) => puerta.retirar(a, h.rosa.cuenta, h.raiz), (b) => puerta.responder(b, h.ana.cuenta, h.r1));
    assert.equal(codigo(antes), 'CV313');

    const g = await hilo();
    const despues = await aLaVez((a) => puerta.responder(a, g.ana.cuenta, g.r1), (b) => puerta.retirar(b, g.rosa.cuenta, g.raiz));
    assert.equal(codigo(despues), null);
    assert.equal((await hiloDe(g.raiz)).esta_en_circulacion, false);
  });
});

// ---------------------------------------------------------------------------
describe('olvidar con dos conexiones', () => {
  test('la persona pide que la olviden mientras marca: la marca cuenta y nada la une a ella', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await enSuTransaccion((cx) => puerta.publicar(cx, rosa.cuenta));
    const r = await aLaVez((a) => puerta.marcar(a, eva.cuenta, raiz), (b) => puerta.olvidar(b, eva.perfil, eva.cuenta));
    assert.equal(codigo(r), null);
    assert.equal(await personasDe(raiz), 1);
    const [marca] = await sql`select marcador_id from comunidad.marca where aporte_id = ${raiz}`;
    const [participante] = await sql`select marcador_id, numero_de_olvidos from comunidad.participante where cuenta_id = ${eva.cuenta}`;
    assert.equal(participante.numero_de_olvidos, 1);
    assert.notEqual(marca.marcador_id, participante.marcador_id);

    const [otra] = [await persona('Otra')];
    const antes = await aLaVez((a) => puerta.olvidar(a, otra.perfil, otra.cuenta), (b) => puerta.marcar(b, otra.cuenta, raiz));
    assert.equal(codigo(antes), 'CV310');
    assert.equal(await personasDe(raiz), 1);
  });

  test('la persona pide que la olviden mientras publica sin firma: lo publicado no sale ni se une a ella', async () => {
    const eva = await persona('Eva');
    let llave;
    const r = await aLaVez(async (a) => { ({ llave } = await puerta.publicarSinFirma(a, eva.cuenta)); },
      (b) => puerta.olvidar(b, eva.perfil, eva.cuenta));
    assert.equal(codigo(r), null);
    const [{ id }] = await sql`select id from comunidad.sin_firma where huella_de_la_llave = ${huellaDe(llave)}`;
    await llegaLaTanda([id]);
    await sacarTodo();
    const fila = await reservada(id);
    assert.equal(fila.publicado_en, null);
    assert.ok(fila.anulado_en);
    assert.equal(fila.texto, null);

    const otra = await persona('Otra');
    const antes = await aLaVez((a) => puerta.olvidar(a, otra.perfil, otra.cuenta), (b) => puerta.publicarSinFirma(b, otra.cuenta));
    assert.equal(codigo(antes), 'CV310');
  });

  test('la persona pide que la olviden mientras sale lo suyo sin firma: si la tanda espera, no sale; si no, sale sin nada que la una', async () => {
    await sacarTodo();
    const eva = await persona('Eva');
    const espera = await enSuTransaccion((cx) => puerta.publicarSinFirma(cx, eva.cuenta));
    await llegaLaTanda([espera.id]);
    const r = await aLaVez((a) => puerta.olvidar(a, eva.perfil, eva.cuenta), (b) => puerta.sacarLaTanda(b));
    assert.equal(codigo(r), null);
    const anulada = await reservada(espera.id);
    assert.deepEqual([anulada.publicado_en, anulada.texto], [null, null]);
    assert.ok(anulada.anulado_en);

    await sacarTodo();
    const sol = await persona('Sol');
    const sale = await enSuTransaccion((cx) => puerta.publicarSinFirma(cx, sol.cuenta));
    await llegaLaTanda([sale.id]);
    const despues = await aLaVez((a) => puerta.sacarLaTanda(a), (b) => puerta.olvidar(b, sol.perfil, sol.cuenta));
    assert.equal(codigo(despues), null);
    const salio = await reservada(sale.id);
    assert.ok(salio.publicado_en);
    const publica = await aporte(salio.aporte_id);
    assert.deepEqual([publica.autoria_codigo, publica.perfil_id], ['sin_firma', null]);
  });
});

// ---------------------------------------------------------------------------
describe('lo que dejó la etapa 1, con dos conexiones', () => {
  test('dos perfiles de la misma cuenta a la vez dan uno solo', async () => {
    const cuenta = await enSuTransaccion((cx) => puerta.registrarCuenta(cx, 'Rosa'));
    let primero;
    const r = await aLaVez(async (a) => { primero = await puerta.crearPerfil(a, cuenta, 'Rosa'); }, (b) => puerta.crearPerfil(b, cuenta, 'Rosa'));
    assert.equal(codigo(r), null);
    assert.equal(r.valor, primero);
    const [{ vivos }] = await sql`select count(*)::int as vivos from comunidad.perfil_reservado where cuenta_id = ${cuenta} and archivado_en is null`;
    assert.equal(vivos, 1);
  });

  test('dos cambios del mismo perfil a la vez: el segundo vuelve a leer', async () => {
    const rosa = await persona('Rosa');
    const r = await aLaVez((a) => puerta.cambiarPerfil(a, rosa.perfil, rosa.cuenta, 1, 'minimarket'),
      (b) => puerta.cambiarPerfil(b, rosa.perfil, rosa.cuenta, 1, 'ferreteria'));
    assert.equal(codigo(r), 'CV304');
  });

  test('dos puertas que mueven la misma combinación se ponen en fila y suman las dos', async () => {
    const [{ id: combinacion }] = await sql`select comunidad.id_de_conteo('PE', 'rubro_region_tamano', 'botica', null, 'puno', '1') as id`;
    const antes = (await sql`select perfiles from comunidad.conteo_reservado where id = ${combinacion}`)[0]?.perfiles ?? 0;
    const [c1, c2] = [
      await enSuTransaccion((cx) => puerta.registrarCuenta(cx, 'Uno')),
      await enSuTransaccion((cx) => puerta.registrarCuenta(cx, 'Dos')),
    ];
    const datos = { rubro: 'botica', region: 'puno', tamano: '1' };
    const r = await aLaVez((a) => puerta.crearPerfil(a, c1, 'Uno', datos), (b) => puerta.crearPerfil(b, c2, 'Dos', datos));
    assert.equal(codigo(r), null);
    const [despues] = await sql`select perfiles from comunidad.conteo_reservado where id = ${combinacion}`;
    assert.equal(despues.perfiles, antes + 2);
  });
});

// ---------------------------------------------------------------------------
describe('lo que carga el equipo con dos conexiones', () => {
  const respuestasDe = (raiz) => sql`select id, texto from comunidad.aporte where raiz_id = ${raiz} and nivel = 1`;

  test('dos copias a la vez de la misma pregunta nueva: la segunda espera, y queda una sola con su respuesta elegida', async () => {
    const pregunta = randomUUID();
    const r = await aLaVez((a) => puerta.recibirDeGuia(a, pregunta), (b) => puerta.recibirDeGuia(b, pregunta, { tambien: 2 }));
    assert.equal(codigo(r), null);
    const [{ id: raiz }] = await sql`select comunidad.id_de_lo_cargado('guia', ${pregunta}) as id`;
    assert.equal(r.valor, raiz);
    const respuestas = await respuestasDe(raiz);
    assert.equal(respuestas.length, 1);
    const [eleccion] = await sql`select respuesta_id from comunidad.respuesta_elegida where id = ${raiz}`;
    assert.equal(eleccion.respuesta_id, respuestas[0].id);
    assert.equal((await aporte(raiz)).tambien_en_la_guia, 2, 'la segunda pone al día lo que la primera dejó');
    assert.equal((await hiloDe(raiz)).respuestas, 1);
  });

  test('el sitio deja de publicarla mientras se copia: en cualquier orden, termina fuera de circulación', async () => {
    const primero = randomUUID();
    await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, primero));
    const r1 = await aLaVez((a) => puerta.recibirDeGuia(a, primero, { tambien: 5 }), (b) => puerta.quitarDeGuia(b, primero));
    assert.equal(codigo(r1), null);
    const [{ id: raiz1 }] = await sql`select comunidad.id_de_lo_cargado('guia', ${primero}) as id`;
    assert.equal((await hiloDe(raiz1)).esta_en_circulacion, false);

    const segundo = randomUUID();
    await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, segundo));
    const r2 = await aLaVez((a) => puerta.quitarDeGuia(a, segundo), (b) => puerta.recibirDeGuia(b, segundo, { tambien: 5 }));
    assert.equal(codigo(r2), null);
    const [{ id: raiz2 }] = await sql`select comunidad.id_de_lo_cargado('guia', ${segundo}) as id`;
    assert.equal((await hiloDe(raiz2)).esta_en_circulacion, false);
    assert.equal((await aporte(raiz2)).texto, null, 'la copia no la resucita');

    // Quitada antes de que la primera copia termine: la copia espera y no la trae.
    const tercero = randomUUID();
    const r3 = await aLaVez((a) => puerta.quitarDeGuia(a, tercero), (b) => puerta.recibirDeGuia(b, tercero));
    assert.equal(codigo(r3), null);
    const [{ id: raiz3 }] = await sql`select comunidad.id_de_lo_cargado('guia', ${tercero}) as id`;
    assert.equal(await aporte(raiz3), undefined);
  });

  test('dos copias con listas de distinto momento: gana la del cambio más nuevo, termine primero cuál termine', async () => {
    const pregunta = randomUUID();
    await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, pregunta));
    const corregida = 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con quien entró antes?';
    const r = await aLaVez((a) => puerta.recibirDeGuia(a, pregunta, { texto: corregida, cambiadaMs: Date.UTC(2026, 10, 26) }),
      (b) => puerta.recibirDeGuia(b, pregunta, { tambien: 4 }));
    assert.equal(codigo(r), null);
    const [{ id: raiz }] = await sql`select comunidad.id_de_lo_cargado('guia', ${pregunta}) as id`;
    assert.deepEqual([(await aporte(raiz)).texto, (await aporte(raiz)).tambien_en_la_guia], [corregida, 4]);
  });

  test('dos copias del servicio la toman a la vez: a una sola le toca', async () => {
    // Que a la primera le toque: como si la última se hubiera tomado hace un día.
    await sql`update comunidad.copia_de_las_guias set tomada_en = tomada_en - interval '1 day', terminada_en = null, liviano_hasta_en = null
              where pais_codigo = 'PE'`;
    let primera = null;
    const r = await aLaVez(async (a) => { primera = await puerta.tomarLaCopia(a); }, (b) => puerta.tomarLaCopia(b));
    assert.equal(codigo(r), null);
    assert.deepEqual([primera.length, r.valor.length], [1, 0], 'a la primera le toca; la segunda espera y ya no');
  });

  test('el sitio la quita mientras se pone al día su «A mí también me pasa»: termina fuera de circulación', async () => {
    const pregunta = randomUUID();
    await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, pregunta, { tambien: 1 }));
    const r = await aLaVez((a) => puerta.tambienDeGuia(a, pregunta, 6), (b) => puerta.quitarDeGuia(b, pregunta));
    assert.equal(codigo(r), null);
    const [{ id: raiz }] = await sql`select comunidad.id_de_lo_cargado('guia', ${pregunta}) as id`;
    assert.equal((await hiloDe(raiz)).esta_en_circulacion, false);
  });

  test('la corrección llega mientras se aparta la versión que no entró: en cualquier orden, queda a la vista la más nueva', async () => {
    const corregida = 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con quien entró antes?';
    const [fallida, arreglada] = [Date.UTC(2026, 10, 26), Date.UTC(2026, 10, 27)];
    for (const apartaPrimero of [true, false]) {
      const pregunta = randomUUID();
      await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, pregunta));
      const apartar = (cx) => puerta.apartarDeGuia(cx, pregunta, fallida);
      const recibir = (cx) => puerta.recibirDeGuia(cx, pregunta, { texto: corregida, cambiadaMs: arreglada });
      const r = await (apartaPrimero ? aLaVez(apartar, recibir) : aLaVez(recibir, apartar));
      assert.equal(codigo(r), null);
      const [{ id: raiz }] = await sql`select comunidad.id_de_lo_cargado('guia', ${pregunta}) as id`;
      assert.equal((await aporte(raiz)).texto, corregida, apartaPrimero ? 'aparta y después entra' : 'entra y el apartado ya no tiene nada más viejo');
      const hilo = await hiloDe(raiz);
      assert.deepEqual([hilo.esta_en_circulacion, hilo.respuestas], [true, 1]);
      const [eleccion] = await sql`select respuesta_id from comunidad.respuesta_elegida where id = ${raiz}`;
      assert.notEqual(eleccion.respuesta_id, null);
    }
  });

  test('alguien responde mientras se aparta la pregunta: la respuesta entra antes, o no entra, y al volver la cuenta es la de la base', async () => {
    for (const apartaPrimero of [false, true]) {
      const pregunta = randomUUID();
      const raiz = await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, pregunta));
      const luz = await persona('Luz');
      const responder = (cx) => puerta.responder(cx, luz.cuenta, raiz);
      const apartar = (cx) => puerta.apartarDeGuia(cx, pregunta, Date.UTC(2026, 10, 26));
      const r = await (apartaPrimero ? aLaVez(apartar, responder) : aLaVez(responder, apartar));
      assert.equal(codigo(r), apartaPrimero ? 'CV313' : null, apartaPrimero ? 'fuera de circulación no se responde' : 'la respuesta entró antes');
      await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, pregunta,
        { texto: 'Mi bodega se inscribió en el REMYPE en marzo. ¿Qué pasa con quien ya trabajaba conmigo?', cambiadaMs: Date.UTC(2026, 10, 27) }));
      const hilo = await hiloDe(raiz);
      assert.deepEqual([hilo.esta_en_circulacion, hilo.respuestas], [true, apartaPrimero ? 1 : 2]);
      const [{ cuantas }] = await sql`select count(*)::int as cuantas from comunidad.aporte a
                                      where a.raiz_id = ${raiz} and a.nivel = 1 and a.texto is not null`;
      assert.equal(hilo.respuestas, cuantas, 'lo que contaría reconstruir_hilos');
    }
  });

  test('el sitio la quita mientras se aparta: en cualquier orden, termina quitada y no vuelve', async () => {
    for (const apartaPrimero of [true, false]) {
      const pregunta = randomUUID();
      await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, pregunta));
      const apartar = (cx) => puerta.apartarDeGuia(cx, pregunta, Date.UTC(2026, 10, 26));
      const quitar = (cx) => puerta.quitarDeGuia(cx, pregunta);
      const r = await (apartaPrimero ? aLaVez(apartar, quitar) : aLaVez(quitar, apartar));
      assert.equal(codigo(r), null);
      await enSuTransaccion((cx) => puerta.recibirDeGuia(cx, pregunta, { cambiadaMs: Date.UTC(2026, 10, 27) }));
      const [{ id: raiz }] = await sql`select comunidad.id_de_lo_cargado('guia', ${pregunta}) as id`;
      assert.equal((await aporte(raiz)).texto, null);
      assert.equal((await hiloDe(raiz)).esta_en_circulacion, false);
    }
  });

  test('la carga de ejemplo corre con el rol de la comunidad, como en la migración, sin superusuario', async () => {
    const codigoDeEjemplo = `ensayo-${Date.now()}`;
    await sql.begin(async (tx) => {
      await tx.unsafe('grant coddvisor_comunidad to current_user with set true, inherit false');
      await tx.unsafe('set local role coddvisor_comunidad');
      await tx.unsafe('select 1');
      await tx.unsafe(`select comunidad.cargar_del_equipo('PE', $1, 'planilla', 'bodega',
                         'Tengo una bodega con dos ayudantes. ¿Les toca gratificación en diciembre?',
                         'Depende de si su negocio está inscrito en el REMYPE. Revísela con su contador.',
                         '{gratificacion,remype}', '{2026-11-19,2026-11-19}')`, [codigoDeEjemplo]);
      await tx.unsafe('reset role');
      await tx.unsafe('revoke coddvisor_comunidad from current_user');
    });
    const [{ id: raiz }] = await sql`select comunidad.id_de_lo_cargado('contenido_inicial', ${codigoDeEjemplo}) as id`;
    assert.equal((await respuestasDe(raiz)).length, 1);
    assert.equal((await hiloDe(raiz)).respuestas, 1);
  });
});

// ---------------------------------------------------------------------------
// La etapa 3: seguir, lo visto de lo sin firma y el correo del día
// (comunidad-etapa-3.md, sección 16).
const n8 = (numero) => { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(numero)); return b; };
const siNo = (v) => t(v ? 'si' : 'no');
const etapa3 = {
  seguir: async ({ c }, cuenta, aporte, activo = true) => {
    const [r] = await c.unsafe('select comunidad.seguir($1::uuid, $2::text, $3::uuid, null::text, null::uuid, $4::boolean, $5::bigint, $6::integer, $7::bytea) as id',
      [cuenta, 'pregunta', aporte, activo,
        ...firmar('comunidad_seguir', [u(cuenta), t('pregunta'), u(aporte), Buffer.alloc(0), Buffer.alloc(0), siNo(activo)])]);
    return r.id;
  },
  yaViLoSinFirma: async ({ c }, cuenta, llave, hasta) => {
    await c.unsafe('select comunidad.ya_vi_lo_sin_firma($1::uuid, $2::bytea, $3::integer, $4::bigint, $5::integer, $6::bytea)',
      [cuenta, llave, hasta, ...firmar('comunidad_ya_vi_sin_firma', [u(cuenta), llave, n(hasta)])]);
  },
  ponerCorreo: async ({ c }, cuenta, dado) => {
    await c.unsafe('select comunidad.poner_correo($1::uuid, $2::text, $3::boolean, $4::text, $5::text, $6::bigint, $7::integer, $8::bytea)',
      [cuenta, 'lo_suyo', dado, 'comunidad.correo.pedir_lo_suyo.1', 'es-PE/2026-12-01',
        ...firmar('comunidad_poner_correo', [u(cuenta), t('lo_suyo'), siNo(dado), t('comunidad.correo.pedir_lo_suyo.1'), t('es-PE/2026-12-01')])]);
  },
  armar: async ({ c }) => {
    const [r] = await c.unsafe('select comunidad.armar_el_resumen($1::text, true, $2::bigint, $3::integer, $4::bytea) as revisadas',
      ['PE', ...firmar('comunidad_armar_el_resumen', [t('PE'), siNo(true)])]);
    return r.revisadas;
  },
  tomar: async ({ c }) => c.unsafe('select * from comunidad.tomar_correos($1::text, $2::integer, $3::text, $4::integer, $5::bigint, $6::integer, $7::bytea)',
    ['resend_ensayo', 90, 'UTC', 20, ...firmar('comunidad_tomar_correos', [t('resend_ensayo'), n(90), t('UTC'), n(20)])]),
  apagarPorEnlace: async ({ c }, correo) => {
    await c.unsafe('select comunidad.apagar_correo_por_enlace($1::uuid, $2::text, $3::text, $4::bigint, $5::integer, $6::bytea)',
      [correo, 'comunidad.correo.baja.1', 'es-PE/2026-12-01',
        ...firmar('comunidad_apagar_por_enlace', [u(correo), t('comunidad.correo.baja.1'), t('es-PE/2026-12-01')])]);
  },
};
const numerosDe = async (raiz) => (await sql`select numero_en_el_hilo as numero from comunidad.aporte where raiz_id = ${raiz} and nivel > 0 order by 1`).map((x) => x.numero);
// Un correo por mandar de una persona que lo pidió, armado a mano por quien migra.
async function correoPorMandar() {
  const p = await persona('Rosa');
  await enSuTransaccion((cx) => etapa3.ponerCorreo(cx, p.cuenta, true));
  const [{ id }] = await sql`insert into comunidad.correo_del_dia (id, marcador_de_correo_id, pais_codigo, fecha_del_resumen,
                               incluye_lo_suyo, incluye_espera_ayuda, estado_codigo, intentos)
                             select gen_random_uuid(), pa.marcador_de_correo_id, 'PE', current_date, true, false, 'por_mandar', 0
                             from comunidad.participante pa where pa.cuenta_id = ${p.cuenta}
                             returning id`;
  return { ...p, correo: id };
}

describe('seguir y el correo del día con dos conexiones', () => {
  test('un doble toque en «Seguir esta pregunta»: el segundo espera y queda una sola fila', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await enSuTransaccion((cx) => puerta.publicar(cx, eva.cuenta));
    const r = await aLaVez((a) => etapa3.seguir(a, rosa.cuenta, raiz), (b) => etapa3.seguir(b, rosa.cuenta, raiz));
    assert.equal(codigo(r), null);
    const [{ filas }] = await sql`select count(*)::int as filas from comunidad.seguimiento s join comunidad.participante pa
                                   on pa.marcador_id = s.marcador_id where pa.cuenta_id = ${rosa.cuenta}`;
    assert.equal(filas, 1);
  });

  test('responde en una pregunta suya mientras la deja de seguir: queda apagada', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const raiz = await enSuTransaccion((cx) => puerta.publicar(cx, eva.cuenta));
    await enSuTransaccion((cx) => puerta.responder(cx, rosa.cuenta, raiz));
    const r = await aLaVez((a) => etapa3.seguir(a, rosa.cuenta, raiz, false), (b) => puerta.responder(b, rosa.cuenta, raiz, { texto: 'Una respuesta más, a la vez.' }));
    assert.equal(codigo(r), null);
    const [fila] = await sql`select s.esta_activo from comunidad.seguimiento s join comunidad.participante pa
                              on pa.marcador_id = s.marcador_id where pa.cuenta_id = ${rosa.cuenta} and s.raiz_id = ${raiz}`;
    assert.equal(fila.esta_activo, false);
  });

  test('dos respuestas a la vez en el mismo hilo, una de la tanda: cada una con su número, sin repetirse', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const sf = await salioSinFirma(rosa);
    const espera = await enSuTransaccion((cx) => puerta.responderComoQuienPregunto(cx, rosa.cuenta, sf.llave, sf.aporte));
    await llegaLaTanda([espera]);
    const r = await aLaVez((a) => puerta.responder(a, eva.cuenta, sf.aporte), (b) => puerta.sacarLaTanda(b));
    assert.equal(codigo(r), null);
    await sacarTodo();
    assert.deepEqual(await numerosDe(sf.aporte), [1, 2]);
  });

  test('la autora anota lo visto de lo sin firma mientras la tanda saca una respuesta en su hilo o retira la publicación: nada se traba', async () => {
    const [rosa, eva] = [await persona('Rosa'), await persona('Eva')];
    const sf = await salioSinFirma(rosa);
    await enSuTransaccion((cx) => puerta.responder(cx, eva.cuenta, sf.aporte));
    const espera = await enSuTransaccion((cx) => puerta.responderComoQuienPregunto(cx, rosa.cuenta, sf.llave, sf.aporte));
    await llegaLaTanda([espera]);
    // En los dos órdenes, ninguna espera a la otra.
    assert.equal(codigo(await aLaVez((a) => puerta.sacarLaTanda(a), (b) => etapa3.yaViLoSinFirma(b, rosa.cuenta, sf.llave, 1), { segundoEspera: false })), null);
    assert.equal(codigo(await aLaVez((a) => etapa3.yaViLoSinFirma(a, rosa.cuenta, sf.llave, 2), (b) => puerta.sacarLaTanda(b), { segundoEspera: false })), null);
    await enSuTransaccion((cx) => puerta.retirarSinFirma(cx, sf.llave, sf.aporte));
    await llegaElRetiro([sf.id]);
    assert.equal(codigo(await aLaVez((a) => puerta.sacarLaTanda(a), (b) => etapa3.yaViLoSinFirma(b, rosa.cuenta, sf.llave, 2), { segundoEspera: false })), null);
  });

  test('dos copias arman el correo del día a la vez: arma una sola, y la otra sigue sin esperar', async () => {
    await sql`insert into comunidad.ajuste (pais_codigo, clave, vigente_desde_en, valor) values ('PE', 'correo_hora_del_resumen', clock_timestamp(), 0)`;
    await sql`delete from comunidad.corrida_del_correo where pais_codigo = 'PE'`;
    await persona('Rosa');
    const r = await aLaVez(async (a) => assert.ok(await etapa3.armar(a) > 0), (b) => etapa3.armar(b), { segundoEspera: false });
    assert.deepEqual([codigo(r), r.valor], [null, 0]);
  });

  test('dos copias toman correos a la vez: la segunda espera a la primera y no recibe ninguno que ya se tomó', async () => {
    await sql`update comunidad.correo_del_dia set estado_codigo = 'no_sale', toma_id = null, tomado_hasta_en = null where estado_codigo in ('por_mandar', 'tomado')`;
    const { correo } = await correoPorMandar();
    let primera;
    const r = await aLaVez(async (a) => { primera = await etapa3.tomar(a); }, (b) => etapa3.tomar(b));
    assert.deepEqual(primera.map((x) => x.correo_id), [correo]);
    assert.deepEqual([codigo(r), r.valor.length], [null, 0]);
  });

  test('apaga el correo por el enlace mientras se toma el suyo, en los dos órdenes: nada se traba', async () => {
    await sql`update comunidad.correo_del_dia set estado_codigo = 'no_sale', toma_id = null, tomado_hasta_en = null where estado_codigo in ('por_mandar', 'tomado')`;
    const uno = await correoPorMandar();
    // Toma primero: el enlace espera a la toma, y lo tomado puede salir. Como mucho, ese.
    assert.equal(codigo(await aLaVez((a) => etapa3.tomar(a), (b) => etapa3.apagarPorEnlace(b, uno.correo))), null);
    await sql`update comunidad.correo_del_dia set estado_codigo = 'no_sale', toma_id = null, tomado_hasta_en = null where estado_codigo in ('por_mandar', 'tomado')`;
    const dos = await correoPorMandar();
    // El enlace primero: la toma salta su correo sin esperar, y no sale.
    const r = await aLaVez((a) => etapa3.apagarPorEnlace(a, dos.correo), (b) => etapa3.tomar(b), { segundoEspera: false });
    assert.deepEqual([codigo(r), r.valor.length], [null, 0]);
    const [fila] = await sql`select estado_codigo from comunidad.correo_del_dia where id = ${dos.correo}`;
    assert.equal(fila.estado_codigo, 'no_sale');
  });

  test('toca «Sí, avíseme» y «Dejar de recibir» casi a la vez: vale el que terminó último', async () => {
    const rosa = await persona('Rosa');
    const r = await aLaVez((a) => etapa3.ponerCorreo(a, rosa.cuenta, true), (b) => etapa3.ponerCorreo(b, rosa.cuenta, false));
    assert.equal(codigo(r), null);
    const [ultima] = await sql`select c.esta_dado from comunidad.consentimiento_de_correo c join comunidad.participante pa
                                on pa.marcador_de_correo_id = c.marcador_de_correo_id where pa.cuenta_id = ${rosa.cuenta}
                                order by c.ocurrido_en desc limit 1`;
    assert.equal(ultima.esta_dado, false);
  });
});

// Después de todo lo anterior, toda publicación está en sus listas.
test('ninguna publicación quedó fuera de las listas', async () => {
  const [{ huerfanas }] = await sql`select count(*)::int as huerfanas from comunidad.aporte a
                                     where a.nivel = 0 and not exists (select 1 from comunidad.hilo h where h.raiz_id = a.id)`;
  assert.equal(huerfanas, 0);
});
