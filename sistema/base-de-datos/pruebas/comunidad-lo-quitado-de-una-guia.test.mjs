// La comunidad no guarda nada de lo copiado de una guía que sale de circulación
// (migración 20261129230000): el aviso de privacidad del sitio promete borrar a
// los dos años el texto y la firma de lo que se quita a pedido, y el original lo
// guarda el sitio. Que lo quitado salga sin texto ni firma, y que no vuelva, lo
// prueba comunidad-carga-del-equipo.test.mjs; aquí, la regla nueva de la tabla,
// que la migración se detiene si la base ya guarda un texto que no se puede
// borrar, y un barrido de toda la base que busca a la persona en cada tabla.

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { describe, test } from 'node:test';

import { crearBase } from '../verificador/base.mjs';
import { leerMigraciones } from '../verificador/migraciones.mjs';
import { firmar, instalarLlaveDePrueba, ROL_DE_ENTRADA } from './apoyo.mjs';

const ESTA_MIGRACION = '20261129230000_comunidad_lo_quitado_de_una_guia.sql';
const VIOLA_CHEQUEO = '23514';

const u = (valor) => Buffer.from(valor.replaceAll('-', ''), 'hex');
const t = (texto) => Buffer.from(texto, 'utf8');
const entero = (n) => { const b = Buffer.alloc(4); b.writeInt32BE(n); return b; };
const largo = (n) => { const b = Buffer.alloc(8); b.writeBigInt64BE(BigInt(n)); return b; };
const AYER = Date.now() - 86_400_000;

// Las puertas de la copia, como las llama el servicio: con el rol de entrada y su
// firma. Cada una vuelve a quien migra al terminar.
const DEL_SITIO = {
  pais: 'PE', ruta: '/blog/remype/', texto: 'Mi bodega se inscribió en el REMYPE. ¿Qué pasa con Juana, mi ayudante?',
  nombre: 'Rosa', rol: 'duena', rubro: 'bodega', region: 'arequipa', tamano: '2-5',
  respuesta: 'Juana conserva el régimen general, porque ya trabajaba con usted.', publicadaMs: AYER, cambiadaMs: AYER, tambien: 0,
};

async function comoElServicio(db, accion) {
  await db.exec(`set role ${ROL_DE_ENTRADA}`);
  try {
    return await accion();
  } finally {
    await db.exec('reset role');
  }
}

// Devuelve el id del aporte de la pregunta en la comunidad.
async function recibir(db, p) {
  const campos = [u(p.id), t(p.pais), t(p.ruta), t(p.texto), t(p.nombre), t(p.rol), t(p.rubro), t(p.region), t(p.tamano),
    t(p.respuesta), largo(p.publicadaMs), largo(p.cambiadaMs), entero(p.tambien)];
  return comoElServicio(db, async () => (await db.query(
    'select comunidad.recibir_de_guia($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) as id',
    [p.id, p.pais, p.ruta, p.texto, p.nombre, p.rol, p.rubro, p.region, p.tamano, p.respuesta, p.publicadaMs, p.cambiadaMs, p.tambien,
      ...firmar('comunidad_recibir_de_guia', campos)])).rows[0].id);
}

const quitar = (db, pregunta, pais = 'PE') => comoElServicio(db, () => db.query('select comunidad.quitar_de_guia($1, $2, $3, $4, $5)',
  [pregunta, pais, ...firmar('comunidad_quitar_de_guia', [u(pregunta), t(pais)])]));

const apartar = (db, pregunta, cambiadaMs, pais = 'PE') => comoElServicio(db, () => db.query(
  'select comunidad.apartar_de_guia($1, $2, $3, $4, $5, $6)',
  [pregunta, pais, cambiadaMs, ...firmar('comunidad_apartar_de_guia', [u(pregunta), t(pais), largo(cambiadaMs)])]));

// Una pregunta copiada del sitio y después quitada, por las puertas, como el servicio.
async function copiadaYQuitada(db) {
  const p = { id: randomUUID(), ...DEL_SITIO };
  const id = await recibir(db, p);
  await quitar(db, p.id, p.pais);
  return id;
}

// En qué tablas de la base aparece cada marca: toda tabla de todo esquema que no
// sea del motor, leída entera como texto, con las que existan cuando corre. Una
// tabla que llegue después también se lee, pero solo con lo que la llenen los
// caminos que esta prueba recorre (copiar, corregir, apartar, quitar): la etapa
// que sume otro camino (ocultar, archivar) lo suma aquí. Busca cada marca en
// minúsculas y en bytes, por si una pieza la guarda como bytea. La búsqueda
// guarda las palabras recortadas («bodega» queda «bodeg»); las marcas llevan
// números para que el diccionario no las toque. No ve lo que se guarde cifrado,
// resumido o recortado a menos que una marca, ni lo que viva fuera de esta base.
// Lee como el superusuario de la base en memoria, que no frena ninguna regla de
// filas: con otro rol, una tabla con esas reglas parecería vacía.
async function dondeAparece(db, marcas) {
  const { rows: [quien] } = await db.query(
    'select rolsuper or rolbypassrls as lo_ve_todo from pg_catalog.pg_roles where rolname = current_user');
  assert.equal(quien.lo_ve_todo, true, 'el barrido tiene que ver todas las filas');
  const { rows: tablas } = await db.query(`
    select format('%I.%I', n.nspname, c.relname) as tabla
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where c.relkind in ('r', 'p', 'm') and n.nspname not in ('pg_catalog', 'information_schema') and n.nspname !~ '^pg_'
     order by 1`);
  const buscadas = marcas.flatMap((m) => [m.toLowerCase(), Buffer.from(m, 'utf8').toString('hex')]);
  const hallado = [];
  for (const { tabla } of tablas) {
    const { rows } = await db.query(
      `select x.b from unnest($1::text[]) with ordinality as x(b, orden)
        where exists (select 1 from ${tabla} f where strpos(lower(f::text), x.b) > 0) order by x.orden`, [buscadas]);
    for (const { b } of rows) hallado.push(`${tabla}: ${b}`);
  }
  return hallado;
}

// Una pregunta con marcas propias: el nombre de quien pregunta (de la firma, solo
// el nombre lleva marca: el rol, el rubro, la región y el tamaño son códigos del
// catálogo, y los cuida la regla aporte_retirado_sin_firma_de_guia), la primera
// palabra del texto, el nombre de otra persona y su DNI, y ese nombre también en
// la respuesta del equipo.
const conMarcas = (n) => ({
  id: randomUUID(), ...DEL_SITIO, nombre: `Rosa${n}qz`,
  texto: `Bodega${n}qz se inscribió en el REMYPE. Mi ayudante Juana${n}qz, con DNI 4${n}715523, ¿qué régimen tiene?`,
  respuesta: `Juana${n}qz conserva el régimen general, porque ya trabajaba con usted antes de la inscripción.`,
});
const marcasDe = (n) => [`Rosa${n}qz`, `Bodega${n}qz`, `Juana${n}qz`, `4${n}715523`];
const CV_LO_COPIADO_NO_SE_GUARDA = 'CV334';

describe('lo quitado de una guía', () => {
  test('lo que salió de circulación no lleva firma de guía: lo exige la tabla, también para quien migra', async () => {
    const db = await crearBase();
    try {
      await instalarLlaveDePrueba(db);
      const id = await copiadaYQuitada(db);
      const { rows: [a] } = await db.query('select retirado_en, firma_de_guia_nombre from comunidad.aporte where id = $1', [id]);
      assert.notEqual(a.retirado_en, null);
      assert.equal(a.firma_de_guia_nombre, null);
      await assert.rejects(db.query(`update comunidad.aporte set firma_de_guia_nombre = 'Rosa' where id = $1`, [id]),
        (error) => error.code === VIOLA_CHEQUEO);
    } finally {
      await db.close();
    }
  });

  test('la migración se niega a correr si la base ya guarda texto copiado de una guía, que no se puede borrar', async () => {
    const todas = await leerMigraciones();
    const esta = todas.find((m) => m.nombre === ESTA_MIGRACION);
    assert.ok(esta);
    const vieja = await crearBase(todas.filter((m) => m.nombre < ESTA_MIGRACION));
    try {
      await instalarLlaveDePrueba(vieja);
      const id = await copiadaYQuitada(vieja);
      const { rows } = await vieja.query('select texto from comunidad.texto_retirado where aporte_id = $1', [id]);
      assert.equal(rows.length, 1, 'antes de esta migración, el texto quedaba para siempre');
      await assert.rejects(vieja.exec(esta.contenido), /ya guarda texto copiado de una guía/);
    } finally {
      await vieja.close();
    }
  });

  // Lo que escribieron otras personas en el hilo no entra aquí: si citan a quien
  // preguntó, siguen a la vista después de quitar. Es una decisión abierta (etapa 4,
  // sección 13).
  test('de lo copiado de una guía que la comunidad deja de mostrar, ninguna tabla de la base guarda el nombre, el DNI ni el texto de la persona', async () => {
    const db = await crearBase();
    try {
      await instalarLlaveDePrueba(db);
      const DESPUES = AYER + 60_000;
      const CORREGIDA = (n) => `Bodega${n}qz se inscribió en el REMYPE. ¿Qué régimen tiene Juana${n}qz, que entró antes?`;

      // Lo que se copia y sigue a la vista: el barrido lo encuentra donde vive.
      // Si no lo encontrara, el barrido no serviría y las demás no probarían nada.
      const aLaVista = conMarcas(1);
      await recibir(db, aLaVista);

      // Lo que el sitio quita, por los cinco caminos que llegan a quitar_de_guia.
      const quitada = conMarcas(2);
      await recibir(db, quitada);
      await quitar(db, quitada.id);

      const apartadaYQuitada = conMarcas(3);
      await recibir(db, apartadaYQuitada);
      await apartar(db, apartadaYQuitada.id, DESPUES);
      await quitar(db, apartadaYQuitada.id);

      // El DNI se va con la corrección, aunque la pregunta siga a la vista; el
      // nombre, la firma y el texto corregido, al quitar.
      const corregidaYQuitada = conMarcas(4);
      await recibir(db, corregidaYQuitada);
      await recibir(db, { ...corregidaYQuitada, cambiadaMs: DESPUES, texto: CORREGIDA(4) });
      assert.deepEqual(await dondeAparece(db, ['44715523']), [], 'la corrección se lleva el DNI de todas partes');
      await quitar(db, corregidaYQuitada.id);

      const quitadaSinCopiar = conMarcas(5);
      await quitar(db, quitadaSinCopiar.id);
      await recibir(db, quitadaSinCopiar);

      // Apartada, vuelve con la corrección que esperaba, y después se quita.
      const apartadaQueVuelve = conMarcas(7);
      await recibir(db, apartadaQueVuelve);
      await apartar(db, apartadaQueVuelve.id, DESPUES);
      await recibir(db, { ...apartadaQueVuelve, cambiadaMs: DESPUES, texto: CORREGIDA(7) });
      assert.deepEqual(await dondeAparece(db, ['47715523']), [], 'lo de antes no vuelve con la corrección');
      await quitar(db, apartadaQueVuelve.id);

      // Y lo que espera una corrección que no entró (apartar_de_guia): fuera de la
      // vista, sin texto ni firma, hasta que entre.
      const apartada = conMarcas(6);
      await recibir(db, apartada);
      await apartar(db, apartada.id, DESPUES);

      const hallado = await dondeAparece(db, [1, 2, 3, 4, 5, 6, 7].flatMap(marcasDe));
      assert.deepEqual(hallado.filter((h) => !h.startsWith('comunidad.aporte: ')), [],
        'lo que sigue a la vista vive solo en el aporte');
      assert.deepEqual(hallado, marcasDe(1).map((m) => `comunidad.aporte: ${m.toLowerCase()}`),
        'de lo quitado y lo apartado no queda nada en ninguna tabla');
    } finally {
      await db.close();
    }
  });

  test('lo reservado no guarda el texto de lo copiado de una guía, venga de donde venga, también de quien migra (CV334)', async () => {
    const db = await crearBase();
    try {
      await instalarLlaveDePrueba(db);
      const p = { id: randomUUID(), ...DEL_SITIO };
      const pregunta = await recibir(db, p);
      const { rows: [{ id: respuesta }] } = await db.query(
        `select comunidad.id_de_lo_cargado('guia', $1) as id`, [`${p.id}/respuesta`]);
      for (const id of [pregunta, respuesta]) {
        await assert.rejects(db.query('insert into comunidad.texto_retirado (aporte_id, texto, retirado_en) values ($1, $2, now())',
          [id, 'Lo que decía']), (error) => error.code === CV_LO_COPIADO_NO_SE_GUARDA);
        // sacar_de_circulacion guarda el texto: sobre lo copiado, falla entero y la pregunta sigue a la vista.
        await assert.rejects(db.query('select comunidad.sacar_de_circulacion($1)', [id]),
          (error) => error.code === CV_LO_COPIADO_NO_SE_GUARDA);
      }
      const { rows: [a] } = await db.query('select texto, retirado_en from comunidad.aporte where id = $1', [pregunta]);
      assert.deepEqual([a.texto, a.retirado_en], [DEL_SITIO.texto, null]);

      // Un aporte que todavía no existe tampoco: el id de lo copiado se conoce antes
      // de copiarlo, y guardarlo antes se saltaría la regla.
      const porCopiar = randomUUID();
      const { rows: [{ id: futuro }] } = await db.query(`select comunidad.id_de_lo_cargado('guia', $1) as id`, [porCopiar]);
      await assert.rejects(db.query('insert into comunidad.texto_retirado (aporte_id, texto, retirado_en) values ($1, $2, now())',
        [futuro, 'Lo que decía']), (error) => error.code === CV_LO_COPIADO_NO_SE_GUARDA);

      // Lo que no es de una guía se sigue guardando al salir: una pregunta de ejemplo del equipo.
      await db.exec('begin');
      await db.exec('set local role coddvisor_comunidad');
      const { rows: [{ id: deEjemplo }] } = await db.query(
        'select comunidad.cargar_del_equipo($1, $2, $3, $4, $5, $6, $7::text[], $8::date[]) as id',
        ['PE', 'prueba-cv334-01', 'planilla', null, 'Tengo una bodega con dos ayudantes. ¿Les toca gratificación en diciembre?',
          'Depende de si su negocio está inscrito en el REMYPE, no de cuántas personas tiene. Revísela con su contador.',
          ['gratificacion'], ['2026-11-19']]);
      await db.exec('commit');
      await db.query('select comunidad.sacar_de_circulacion($1)', [deEjemplo]);
      const { rows: guardado } = await db.query('select texto from comunidad.texto_retirado where aporte_id = $1', [deEjemplo]);
      assert.equal(guardado.length, 1);
    } finally {
      await db.close();
    }
  });
});
