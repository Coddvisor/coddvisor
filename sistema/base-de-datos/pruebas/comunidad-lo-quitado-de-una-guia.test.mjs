// La comunidad no guarda nada de lo copiado de una guía que sale de circulación
// (migración 20261129230000): el aviso de privacidad del sitio promete borrar a
// los dos años el texto y la firma de lo que se quita a pedido, y el original lo
// guarda el sitio. Que lo quitado salga sin texto ni firma, y que no vuelva, lo
// prueba comunidad-carga-del-equipo.test.mjs; aquí, la regla nueva de la tabla y
// que la migración se detiene si la base ya guarda un texto que no se puede borrar.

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

// Una pregunta copiada del sitio y después quitada, por las puertas, como el servicio.
async function copiadaYQuitada(db) {
  const p = { id: randomUUID(), ...DEL_SITIO };
  const id = await recibir(db, p);
  await quitar(db, p.id, p.pais);
  return id;
}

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
});
