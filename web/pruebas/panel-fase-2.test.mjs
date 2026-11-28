// Fase 2 del panel (migración 20261128235000): visitas por hora con el día típico, días de la
// semana, partes del día y las señales de cada página (lectura completa, tiempo a la vista,
// WhatsApp, calculadora, velocidad y direcciones que no existen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseNueva, como, conColaborador, ID_SOPORTE } from './apoyo.mjs';

const r = (db, sql, params = [], usuario = ID_SOPORTE) =>
  como(db, 'authenticated', `SELECT ${sql} AS r`, params, { usuario }).then((x) => x.rows[0].r);
const senal = (db, ruta, codigo, valor, equipo = 'celular') =>
  como(db, 'anon', 'SELECT public.sitio_anotar_senal($1, $2, $3, $4)', [ruta, codigo, valor, equipo]);
const filas = (db, codigo) =>
  db.query('SELECT ruta, tramo, dispositivo, veces FROM sitio.senales_dia WHERE senal = $1 ORDER BY ruta, tramo', [codigo]).then((x) => x.rows);

test('el contador también suma por hora, en UTC y por equipo', async () => {
  const db = await baseNueva();
  await como(db, 'anon', `SELECT public.sitio_anotar_visita('/blog/cts/', 'google.com', '', 'celular', true)`);
  await como(db, 'anon', `SELECT public.sitio_anotar_visita('/', '', '', 'celular', false)`);
  await como(db, 'anon', `SELECT public.sitio_anotar_visita('/', '', '', 'computadora', true)`);
  await como(db, 'anon', `SELECT public.sitio_anotar_visita('/equipo/', '', '', 'celular', true)`);
  const { rows } = await db.query(`SELECT dispositivo, entradas, paginas, hora = date_trunc('hour', now(), 'UTC') AS esta_hora
                                     FROM sitio.visitas_hora ORDER BY dispositivo`);
  assert.deepEqual(rows, [
    { dispositivo: 'celular', entradas: 1, paginas: 2, esta_hora: true },
    { dispositivo: 'computadora', entradas: 1, paginas: 1, esta_hora: true },
  ]);
  // El contador por día sigue igual.
  assert.equal((await db.query('SELECT sum(paginas)::int AS n FROM sitio.visitas_dia')).rows[0].n, 3);
  // Una hora que no empieza en punto no entra.
  await assert.rejects(db.query(`INSERT INTO sitio.visitas_hora (hora, dispositivo, entradas, paginas) VALUES ('2026-10-01 14:30Z', 'celular', 0, 1)`));
});

test('cada señal guarda su tramo, nunca el valor, y respeta el mínimo', async () => {
  const db = await baseNueva();
  await senal(db, '/blog/cts/', 'tiempo_activo', 45);
  await senal(db, '/blog/cts/', 'tiempo_activo', 700);
  await senal(db, '/blog/cts/', 'tiempo_activo', 0); // menos que el mínimo de 1 segundo
  await senal(db, '/blog/cts/', 'tiempo_activo', null); // sin valor
  await senal(db, '/blog/cts/', 'lectura_completa', 10); // llegó al final en 10 s: no es leerla
  await senal(db, '/blog/cts/', 'lectura_completa', 95);
  await senal(db, '/blog/cts/', 'velocidad', 3100);
  await senal(db, '/blog/cts/', 'velocidad', 900, 'computadora');
  await senal(db, '/herramientas/cts/', 'calculo', null);
  await senal(db, '/blog/cts/', 'clic_whatsapp', null);
  await senal(db, '/blog/cts/', 'inventada', null);
  await senal(db, '/equipo/', 'calculo', null);
  await senal(db, 'sin barra', 'calculo', null);
  assert.deepEqual(await filas(db, 'tiempo_activo'), [
    { ruta: '/blog/cts/', tramo: 30, dispositivo: 'celular', veces: 1 },
    { ruta: '/blog/cts/', tramo: 600, dispositivo: 'celular', veces: 1 },
  ]);
  assert.deepEqual(await filas(db, 'lectura_completa'), [{ ruta: '/blog/cts/', tramo: 0, dispositivo: 'celular', veces: 1 }]);
  assert.deepEqual((await filas(db, 'velocidad')).map((f) => [f.tramo, f.dispositivo]), [[0, 'computadora'], [2500, 'celular']]);
  assert.equal((await filas(db, 'calculo')).length, 1);
  assert.equal((await filas(db, 'clic_whatsapp')).length, 1);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sitio.senales_dia')).rows[0].n, 7);
});

test('los topes protegen la base: veces por día y direcciones que no existen', async () => {
  const db = await baseNueva();
  await db.exec(`UPDATE sitio.ajustes SET valor = '10' WHERE clave = 'tope_direcciones_dia';
                 UPDATE sitio.ajustes SET valor = '100' WHERE clave = 'tope_senales_dia'`);
  for (let i = 1; i <= 12; i++) await senal(db, '/no-existe-' + i + '/', 'no_encontrada', null);
  assert.equal((await filas(db, 'no_encontrada')).length, 10);
  // Una dirección ya anotada hoy sigue sumando.
  await senal(db, '/no-existe-1/', 'no_encontrada', null);
  assert.equal((await filas(db, 'no_encontrada'))[0].veces, 2);
  // Al llegar al tope del día, no suma más.
  await senal(db, '/blog/cts/', 'clic_whatsapp', null);
  await db.exec(`UPDATE sitio.senales_dia SET veces = 100 WHERE senal = 'clic_whatsapp'`);
  await senal(db, '/blog/cts/', 'clic_whatsapp', null);
  assert.equal((await filas(db, 'clic_whatsapp'))[0].veces, 100);
});

test('por hora: las 24 horas del día elegido y el día típico de los días anteriores', async () => {
  const db = await baseNueva();
  await conColaborador(db);
  // Del 1 al 9 de octubre, 2 entradas cada día a las 9:00 de Lima (14:00 UTC). El 1 es el primer
  // día con datos por hora y empezó a medias: el día típico cuenta desde el 2. El 10, 5 entradas.
  await db.exec(`INSERT INTO sitio.visitas_hora (hora, dispositivo, entradas, paginas)
                 SELECT d + interval '14 hours', 'celular', 2, 3 FROM generate_series('2026-10-01'::timestamptz AT TIME ZONE 'UTC', '2026-10-09', interval '1 day') d;
                 INSERT INTO sitio.visitas_hora (hora, dispositivo, entradas, paginas) VALUES ('2026-10-10 14:00Z', 'celular', 4, 5), ('2026-10-10 14:00Z', 'computadora', 1, 1)`);
  const d = await r(db, `public.sitio_senales('dia', '2026-10-10')`);
  assert.equal(d.desde, '2026-10-10');
  assert.equal(d.horas.length, 24);
  assert.equal(d.horas_desde, '2026-10-01');
  assert.equal(d.tipico_dias, 8);
  assert.deepEqual(d.horas[9], { hora: 9, entradas: 5, paginas: 6, tipico: 2 });
  assert.deepEqual(d.horas[10], { hora: 10, entradas: 0, paginas: 0, tipico: 0 });
  // Un día antes de que se contara por hora: sin día típico.
  const antes = await r(db, `public.sitio_senales('dia', '2026-09-20')`);
  assert.equal(antes.tipico_dias, 0);
  assert.equal(antes.horas[9].tipico, null);
  // Por semana o mes no hay horas.
  assert.equal((await r(db, `public.sitio_senales('mes', '2026-10-01')`)).horas, null);
});

test('días de la semana y partes del día de las últimas semanas, sin contar hoy', async () => {
  const db = await baseNueva();
  await conColaborador(db);
  // Los últimos 15 días (hora de Lima): 4 entradas los lunes y 1 los demás días, a las 20:00.
  await db.exec(`INSERT INTO sitio.visitas_dia (dia, ruta, dominio, campana, dispositivo, pais, entradas, paginas)
                 SELECT d::date, '/', '', '', 'celular', '', CASE WHEN extract(isodow FROM d) = 1 THEN 4 ELSE 1 END, 5
                   FROM generate_series((now() AT TIME ZONE 'America/Lima')::date - 15, (now() AT TIME ZONE 'America/Lima')::date, interval '1 day') d;
                 INSERT INTO sitio.visitas_hora (hora, dispositivo, entradas, paginas)
                 SELECT (d::date + time '20:00') AT TIME ZONE 'America/Lima', 'celular', 1, 1
                   FROM generate_series((now() AT TIME ZONE 'America/Lima')::date - 15, (now() AT TIME ZONE 'America/Lima')::date, interval '1 day') d`);
  const d = await r(db, `public.sitio_senales('semana')`);
  assert.equal(d.semana.length, 7);
  const lunes = d.semana.find((x) => x.dia_semana === 1);
  assert.equal(lunes.promedio, 4);
  assert.ok(d.semana.filter((x) => x.dia_semana !== 1).every((x) => x.promedio === 1));
  // 14 días completos (el primero empezó a medias y hoy no ha terminado), todos de noche.
  assert.equal(d.partes_dias, 14);
  assert.deepEqual(d.partes.map((p) => [p.nombre, p.entradas]), [['Madrugada', 0], ['Mañana', 0], ['Tarde', 0], ['Noche', 14]]);
});

test('señales del periodo: por página con sus vistas, por equipo y direcciones que no existen', async () => {
  const db = await baseNueva();
  await conColaborador(db);
  await db.exec(`INSERT INTO sitio.visitas_dia (dia, ruta, dominio, campana, dispositivo, pais, entradas, paginas) VALUES
                   ('2026-10-05', '/blog/cts/', '', '', 'celular', '', 10, 40), ('2026-10-06', '/herramientas/cts/', '', '', 'celular', '', 5, 9);
                 INSERT INTO sitio.senales_dia (dia, ruta, senal, tramo, dispositivo, veces) VALUES
                   ('2026-10-05', '/blog/cts/', 'lectura_completa', 0, 'celular', 12),
                   ('2026-10-05', '/blog/cts/', 'tiempo_activo', 60, 'celular', 20),
                   ('2026-10-05', '/blog/cts/', 'tiempo_activo', 10, 'computadora', 5),
                   ('2026-10-05', '/blog/cts/', 'velocidad', 2500, 'celular', 3),
                   ('2026-10-06', '/blog/cts/', 'velocidad', 0, 'celular', 7),
                   ('2026-10-06', '/herramientas/cts/', 'calculo', 0, 'celular', 6),
                   ('2026-10-06', '/wp-login.php', 'no_encontrada', 0, 'computadora', 9),
                   ('2026-11-06', '/blog/cts/', 'lectura_completa', 0, 'celular', 99)`);
  const d = await r(db, `public.sitio_senales('mes', '2026-10-01')`);
  assert.deepEqual(d.paginas.map((p) => p.ruta), ['/blog/cts/', '/herramientas/cts/']);
  const guia = d.paginas[0];
  assert.equal(guia.vistas, 40);
  assert.deepEqual(guia.senales, { lectura_completa: 12, tiempo_activo: 25, velocidad: 10 });
  assert.deepEqual(guia.tramos.tiempo_activo, [{ tramo: 10, veces: 5 }, { tramo: 60, veces: 20 }]);
  assert.deepEqual(d.paginas[1].senales, { calculo: 6 });
  assert.deepEqual(d.por_equipo.velocidad.celular, [{ tramo: 0, veces: 7 }, { tramo: 2500, veces: 3 }]);
  assert.deepEqual(d.direcciones, [{ senal: 'no_encontrada', ruta: '/wp-login.php', veces: 9 }]);
  const velocidad = d.senales.find((s) => s.codigo === 'velocidad');
  assert.deepEqual(velocidad.nombres_tramos, ['Rápida', 'Aceptable', 'Lenta']);
  assert.deepEqual(velocidad.tramos, [0, 2500, 4000]);
});

test('lo ve quien tiene ver_analisis; sumar señales lo puede cualquiera', async () => {
  const db = await baseNueva();
  await conColaborador(db);
  await assert.rejects(como(db, 'anon', `SELECT public.sitio_senales('dia')`));
  await assert.rejects(como(db, 'anon', `SELECT * FROM sitio.senales_dia`));
  await senal(db, '/', 'clic_whatsapp', null);
  assert.equal((await r(db, `public.sitio_senales('dia')`)).escala, 'dia');
});

test('la tabla con filtro de fechas: cualquier rango, del más nuevo al más antiguo, por páginas', async () => {
  const db = await baseNueva();
  await conColaborador(db);
  await db.exec(`INSERT INTO sitio.visitas_dia (dia, ruta, dominio, campana, dispositivo, pais, entradas, paginas) VALUES
                   ('2026-03-02', '/', '', '', 'celular', '', 4, 6), ('2026-03-03', '/', '', '', 'celular', '', 1, 2);
                 INSERT INTO sitio.pedidos_contacto (id, recibido_en, nombre, whatsapp, personas, sedes, pagina, aviso_version, atendido_en, atendido_por)
                 VALUES ('10000000-0000-4000-8000-000000000009', '2026-03-03 23:30-05', 'Rosa', '51987654321', '1 a 5', '1', '/', '2026-11-24',
                         '2026-03-04 08:00-05', 'soporte@coddvisor.com')`);
  const d = await r(db, `public.sitio_serie('dia', '2026-03-01', '2026-03-04')`);
  assert.deepEqual(d.filas.map((f) => [f.periodo, f.entradas, f.paginas, f.pedidos, f.atendidos]), [
    ['2026-03-04', 0, 0, 0, 0], ['2026-03-03', 1, 2, 1, 1], ['2026-03-02', 4, 6, 0, 0], ['2026-03-01', 0, 0, 0, 0],
  ]);
  assert.deepEqual(d.paginas, { pagina: 1, por_pagina: 15, total: 4 });
  // Por semana: la del lunes 2 de marzo junta los dos días.
  const s = await r(db, `public.sitio_serie('semana', '2026-03-01', '2026-03-08')`);
  assert.deepEqual(s.filas.map((f) => [f.desde, f.hasta, f.entradas]), [['2026-03-02', '2026-03-08', 5], ['2026-02-23', '2026-03-01', 0]]);
  // Fechas al revés no rompen nada.
  assert.equal((await r(db, `public.sitio_serie('dia', '2026-03-04', '2026-03-01')`)).filas.length, 1);
  // De 15 en 15 (ajuste tabla_por_pagina): marzo entero son 31 días, en 3 páginas.
  const p2 = await r(db, `public.sitio_serie('dia', '2026-03-01', '2026-03-31', 2)`);
  assert.deepEqual(p2.paginas, { pagina: 2, por_pagina: 15, total: 31 });
  assert.deepEqual([p2.filas.length, p2.filas[0].periodo, p2.filas[14].periodo], [15, '2026-03-16', '2026-03-02']);
  // Una página que no existe se corrige a la última; el ajuste cambia el tamaño.
  const p9 = await r(db, `public.sitio_serie('dia', '2026-03-01', '2026-03-31', 9)`);
  assert.deepEqual([p9.paginas.pagina, p9.filas.length, p9.filas[0].periodo], [3, 1, '2026-03-01']);
  await db.exec(`UPDATE sitio.ajustes SET valor = '10' WHERE clave = 'tabla_por_pagina'`);
  assert.equal((await r(db, `public.sitio_serie('dia', '2026-03-01', '2026-03-31')`)).filas.length, 10);
  await assert.rejects(como(db, 'anon', `SELECT public.sitio_serie('dia', '2026-03-01', '2026-03-04')`));
});
